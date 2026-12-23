import { Resend } from 'resend';
import { calculateBookingPricing } from '../../src/utils/pricingUtils.ts';
import { getDatesDiff } from '../../src/utils/calendarUtils.ts';
import {
  generateBookingEmailHtml,
  generateBookingConfirmationEmailHtml,
  formatHumanDate,
  type BookingRequest,
} from '../utils/bookingEmail.ts';
import { generateFeedbackEmailHtml, type FeedbackPayload } from '../utils/feedbackEmail.ts';
import { generateNewsletterEmailHtml } from '../utils/newsletterEmail.ts';
import { sanitizeHeaderText } from '../utils/htmlEscape.ts';
import { checkRateLimitByIp, isHoneypotTriggered } from '../utils/rateLimit.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;

export interface EmailConfig {
  apiKey: string;
  recipient: string;
  sender: string;
}

export interface CoreResponse {
  status: number;
  headers?: Record<string, string>;
  body: Record<string, unknown>;
}

export interface BookingSubmissionOptions {
  rawBody: unknown;
  clientIp: string;
  emailConfig: EmailConfig;
  allowLocalSaveFallback?: boolean;
  onPersistLocal?: (bookingId: string, booking: BookingRequest) => Promise<boolean>;
}

export interface FeedbackSubmissionOptions {
  rawBody: unknown;
  clientIp: string;
  emailConfig: EmailConfig;
  allowLocalSaveFallback?: boolean;
  onPersistLocal?: (feedbackId: string, feedback: FeedbackPayload) => Promise<boolean>;
}

export interface SubscribeSubmissionOptions {
  rawBody: unknown;
  clientIp: string;
  emailConfig: EmailConfig;
  allowLocalSaveFallback?: boolean;
  onPersistLocal?: (
    email: string,
  ) => Promise<{ savedLocally: boolean; totalSubscribers?: number }>;
}

function parseJsonBody(rawBody: unknown): {
  ok: true;
  data: Record<string, unknown>;
} | {
  ok: false;
} {
  let parsed = rawBody;
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch (e) {
      console.error('Failed to parse JSON body string:', e);
      return { ok: false };
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false };
  }

  return { ok: true, data: parsed as Record<string, unknown> };
}

function clampPetCount(val: unknown): number {
  const num = Number(val);
  return Number.isFinite(num) ? Math.max(0, Math.min(4, Math.floor(num))) : 0;
}

export function readEmailConfigFromEnv(fallback?: Partial<EmailConfig>): EmailConfig {
  return {
    apiKey: process.env.RESEND_API_KEY || fallback?.apiKey || '',
    recipient: process.env.SITTER_EMAIL_TO || fallback?.recipient || '',
    sender: process.env.SITTER_EMAIL_FROM || fallback?.sender || '',
  };
}

export async function processBookingSubmission({
  rawBody,
  clientIp,
  emailConfig,
  allowLocalSaveFallback = false,
  onPersistLocal,
}: BookingSubmissionOptions): Promise<CoreResponse> {
  const rateLimit = checkRateLimitByIp(clientIp, {
    keyPrefix: 'booking',
    windowMs: RATE_LIMIT_WINDOW_MS,
    maxRequests: RATE_LIMIT_MAX_REQUESTS,
  });

  if (!rateLimit.allowed) {
    return {
      status: 429,
      headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
      body: {
        success: false,
        message:
          'Too many booking requests from this network. Please wait a few minutes and try again.',
      },
    };
  }

  const parsed = parseJsonBody(rawBody);
  if (!parsed.ok) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'Invalid booking data received.',
      },
    };
  }

  const booking = parsed.data;

  if (isHoneypotTriggered(booking)) {
    console.warn('[Booking] Filtered automated submission via honeypot.');
    return {
      status: 200,
      body: {
        success: true,
        message: 'Booking request received.',
        spamFiltered: true,
        emailConfigured: true,
        sitterEmailSent: false,
        clientConfirmationSent: false,
      },
    };
  }

  const trimmedName = typeof booking.name === 'string' ? booking.name.slice(0, 150).trim() : '';
  const trimmedEmail = typeof booking.email === 'string' ? booking.email.slice(0, 150).trim() : '';
  if (!trimmedName) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'Please provide your name before submitting.',
      },
    };
  }

  if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'Please provide a valid email address so I can follow up with you.',
      },
    };
  }

  const startDate = typeof booking.startDate === 'string' ? booking.startDate.trim() : '';
  const endDate = typeof booking.endDate === 'string' ? booking.endDate.trim() : '';
  if (!DATE_REGEX.test(startDate) || !DATE_REGEX.test(endDate)) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'Please select valid start and end travel dates.',
      },
    };
  }

  const duration = getDatesDiff(startDate, endDate);
  const dogCount = clampPetCount(booking.dogCount);
  const catCount = clampPetCount(booking.catCount);
  const otherCount = clampPetCount(booking.otherCount);
  const hasSeniorPets = Boolean(booking.hasSeniorPets);
  const hasMedications = Boolean(booking.hasMedications);
  const largeGarden = Boolean(booking.largeGarden);
  const isRepeatClient = Boolean(booking.isRepeatClient);

  const computedPricing = calculateBookingPricing({
    duration,
    dogCount,
    catCount,
    otherCount,
    hasSeniorPets,
    hasMedications,
    largeGarden,
    isRepeatClient,
  });

  const bookingId = Math.random().toString(36).substring(2, 9);
  const { hpTrap: _hp, ...cleanBooking } = booking;
  const sanitizedBooking: BookingRequest = {
    ...(cleanBooking as Partial<BookingRequest>),
    id: bookingId,
    startDate,
    endDate,
    duration,
    name: trimmedName,
    email: trimmedEmail,
    phone: typeof booking.phone === 'string' ? booking.phone.slice(0, 50).trim() : '',
    location: typeof booking.location === 'string' ? booking.location.slice(0, 150).trim() : '',
    dogCount,
    catCount,
    otherCount,
    petCount: dogCount + catCount + otherCount,
    petType: typeof booking.petType === 'string' ? booking.petType : 'none',
    hasSeniorPets,
    hasMedications,
    largeGarden,
    isRepeatClient,
    notes: typeof booking.notes === 'string' ? booking.notes.slice(0, 3000).trim() : '',
    pricing: computedPricing,
  };

  console.log('[Booking] Processing booking request:', {
    startDate,
    endDate,
    duration,
  });

  let savedLocally = false;
  if (onPersistLocal) {
    savedLocally = await onPersistLocal(bookingId, sanitizedBooking);
  }

  const { apiKey, recipient, sender } = emailConfig;
  const emailConfigured = Boolean(apiKey && recipient && sender);

  let sitterData = null;
  let sitterEmailSent = false;
  let clientConfirmationSent = false;
  let clientDeliveryNote: string | undefined;

  if (emailConfigured) {
    try {
      const resend = new Resend(apiKey);
      const emailHtml = generateBookingEmailHtml(sanitizedBooking);
      const sitterSubject = sanitizeHeaderText(
        `New Sit Request from ${sanitizedBooking.name} (${sanitizedBooking.location || 'Location'})`,
      );

      const { data, error: sitterError } = await resend.emails.send({
        from: sender,
        to: recipient,
        subject: sitterSubject,
        html: emailHtml,
        replyTo: sanitizedBooking.email || recipient,
      });

      if (sitterError) {
        console.error('Resend error delivering sitter notification:', sitterError);
        return {
          status: 502,
          body: {
            success: false,
            message:
              'Unable to deliver your booking request right now. Please try again or email sitterjourney@gmail.com directly.',
          },
        };
      }

      sitterData = data;
      sitterEmailSent = true;
      console.log('Sitter notification email sent successfully via Resend:', sitterData);

      try {
        const clientEmailHtml = generateBookingConfirmationEmailHtml(sanitizedBooking);
        const clientFirstName = sanitizeHeaderText(
          sanitizedBooking.name.trim().split(/\s+/)[0] || '',
        );
        const clientSubject = sanitizeHeaderText(
          sanitizedBooking.startDate
            ? `Thank You for Your Request${clientFirstName ? `, ${clientFirstName}` : ''}! (${formatHumanDate(sanitizedBooking.startDate)})`
            : `Thank You for Your Request${clientFirstName ? `, ${clientFirstName}` : ''}!`,
        );

        const { data: clientData, error: clientError } = await resend.emails.send({
          from: sender,
          to: sanitizedBooking.email,
          subject: clientSubject,
          html: clientEmailHtml,
          replyTo: recipient,
        });

        if (clientError) {
          console.warn('Resend client confirmation notice:', clientError);
          clientDeliveryNote = clientError.message;
        } else {
          console.log('Client confirmation email sent successfully:', clientData);
          clientConfirmationSent = true;
        }
      } catch (clientEmailErr) {
        console.error('Failed to send confirmation email to client:', clientEmailErr);
      }
    } catch (error: unknown) {
      console.error('[Booking] Resend dispatch exception:', error);
      return {
        status: 502,
        body: {
          success: false,
          message:
            'Unable to deliver your booking request right now. Please try again or email sitterjourney@gmail.com directly.',
        },
      };
    }
  } else {
    console.warn(
      '[Booking] RESEND_API_KEY, SITTER_EMAIL_TO, or SITTER_EMAIL_FROM not configured.',
    );

    if (!allowLocalSaveFallback) {
      return {
        status: 503,
        body: {
          success: false,
          message:
            'Booking email delivery is currently unavailable. Please email sitterjourney@gmail.com directly.',
        },
      };
    }

    if (!savedLocally) {
      return {
        status: 500,
        body: {
          success: false,
          message:
            'Could not save your booking request. Please try again or email sitterjourney@gmail.com directly.',
        },
      };
    }
  }

  return {
    status: 200,
    body: {
      success: true,
      message: sitterEmailSent
        ? 'Booking request captured and notification sent.'
        : 'Booking request saved locally (email notifications not configured).',
      bookingId,
      emailConfigured,
      sitterEmailSent,
      resendData: sitterData,
      clientConfirmationSent,
      clientDeliveryNote,
    },
  };
}

export async function processFeedbackSubmission({
  rawBody,
  clientIp,
  emailConfig,
  allowLocalSaveFallback = false,
  onPersistLocal,
}: FeedbackSubmissionOptions): Promise<CoreResponse> {
  const rateLimit = checkRateLimitByIp(clientIp, {
    keyPrefix: 'feedback',
    windowMs: RATE_LIMIT_WINDOW_MS,
    maxRequests: RATE_LIMIT_MAX_REQUESTS,
  });

  if (!rateLimit.allowed) {
    return {
      status: 429,
      headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
      body: {
        success: false,
        message: 'Too many submissions right now. Please wait a few minutes before trying again.',
      },
    };
  }

  const parsed = parseJsonBody(rawBody);
  if (!parsed.ok) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'Invalid feedback payload received.',
      },
    };
  }

  const body = parsed.data;

  if (isHoneypotTriggered(body)) {
    console.warn('[Feedback] Filtered automated submission via honeypot.');
    return {
      status: 200,
      body: {
        success: true,
        message: 'Thank you for sharing your thoughts! Your feedback has been received.',
        spamFiltered: true,
        emailConfigured: true,
        emailSent: false,
      },
    };
  }

  const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
  if (!rawMessage) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'Please provide a feedback message before submitting.',
      },
    };
  }

  const message = rawMessage.slice(0, 3000);
  const email = typeof body.email === 'string' ? body.email.slice(0, 150).trim() : '';
  if (email && !EMAIL_REGEX.test(email)) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'Please provide a valid email address or leave the field blank.',
      },
    };
  }

  const feedbackData: FeedbackPayload = {
    message,
    category:
      typeof body.category === 'string' ? body.category.slice(0, 100).trim() : 'General Feedback',
    name: typeof body.name === 'string' ? body.name.slice(0, 150).trim() : '',
    email,
    rating: typeof body.rating === 'string' ? body.rating.slice(0, 50).trim() : '',
  };

  console.log('[Feedback] Received feedback submission:', {
    category: feedbackData.category,
    hasEmail: Boolean(feedbackData.email),
    messageLength: message.length,
  });

  const feedbackId = Math.random().toString(36).substring(2, 9);
  let savedLocally = false;
  if (onPersistLocal) {
    savedLocally = await onPersistLocal(feedbackId, feedbackData);
  }

  const { apiKey, recipient, sender } = emailConfig;
  const emailConfigured = Boolean(apiKey && recipient && sender);

  let emailSent = false;
  let resendData = null;

  if (emailConfigured) {
    try {
      const resend = new Resend(apiKey);
      const emailHtml = generateFeedbackEmailHtml(feedbackData);
      const senderInfo = feedbackData.email?.trim()
        ? `from ${feedbackData.email.trim()}`
        : 'from Website Visitor';

      const { data, error: emailError } = await resend.emails.send({
        from: sender,
        to: recipient,
        subject: sanitizeHeaderText(`💡 New Website Feedback ${senderInfo}`),
        html: emailHtml,
        replyTo: feedbackData.email?.trim() || recipient,
      });

      if (emailError) {
        console.error('[Feedback] Resend error delivering feedback email:', emailError);
        return {
          status: 502,
          body: {
            success: false,
            message:
              'Unable to deliver your feedback right now. Please try again or email sitterjourney@gmail.com directly.',
          },
        };
      }

      resendData = data;
      emailSent = true;
      console.log('[Feedback] Email sent successfully via Resend:', resendData);
    } catch (emailErr: unknown) {
      const errorMsg = emailErr instanceof Error ? emailErr.message : String(emailErr);
      console.error('[Feedback] Resend dispatch exception:', errorMsg);
      return {
        status: 502,
        body: {
          success: false,
          message:
            'Unable to deliver your feedback right now. Please try again or email sitterjourney@gmail.com directly.',
        },
      };
    }
  } else {
    console.warn(
      '[Feedback] RESEND_API_KEY, SITTER_EMAIL_TO, or SITTER_EMAIL_FROM not configured.',
    );

    if (!allowLocalSaveFallback) {
      return {
        status: 503,
        body: {
          success: false,
          message:
            'Feedback email delivery is currently unavailable. Please email sitterjourney@gmail.com directly.',
        },
      };
    }

    if (!savedLocally) {
      return {
        status: 500,
        body: {
          success: false,
          message:
            'Could not save your feedback. Please try again or email sitterjourney@gmail.com directly.',
        },
      };
    }
  }

  return {
    status: 200,
    body: {
      success: true,
      message: emailSent
        ? 'Thank you for sharing your thoughts! Your feedback has been received.'
        : 'Feedback saved locally (email notifications not configured).',
      feedbackId,
      emailConfigured,
      emailSent,
      resendData,
    },
  };
}

export async function processSubscribeSubmission({
  rawBody,
  clientIp,
  emailConfig,
  allowLocalSaveFallback = false,
  onPersistLocal,
}: SubscribeSubmissionOptions): Promise<CoreResponse> {
  const rateLimit = checkRateLimitByIp(clientIp, {
    keyPrefix: 'subscribe',
    windowMs: RATE_LIMIT_WINDOW_MS,
    maxRequests: RATE_LIMIT_MAX_REQUESTS,
  });

  if (!rateLimit.allowed) {
    return {
      status: 429,
      headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
      body: {
        success: false,
        message:
          'Too many subscription attempts right now. Please wait a few minutes and try again.',
      },
    };
  }

  const parsed = parseJsonBody(rawBody);
  if (!parsed.ok) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'Invalid subscription payload received.',
      },
    };
  }

  const body = parsed.data;

  if (isHoneypotTriggered(body)) {
    console.warn('[Subscribe] Filtered automated submission via honeypot.');
    return {
      status: 200,
      body: {
        success: true,
        message: 'Successfully subscribed to monthly updates.',
        spamFiltered: true,
        emailConfigured: true,
        emailSent: false,
      },
    };
  }

  const email = typeof body.email === 'string' ? body.email.slice(0, 150).trim() : '';
  if (!email || !EMAIL_REGEX.test(email)) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'Please provide a valid email address.',
      },
    };
  }

  console.log('[Subscribe] Processing newsletter subscription request.');

  let savedLocally = false;
  let totalSubscribers: number | undefined;
  if (onPersistLocal) {
    const result = await onPersistLocal(email);
    savedLocally = result.savedLocally;
    totalSubscribers = result.totalSubscribers;
  }

  const { apiKey, recipient, sender } = emailConfig;
  const emailConfigured = Boolean(apiKey && recipient && sender);

  let emailSent = false;
  let resendData = null;

  if (emailConfigured) {
    try {
      const resend = new Resend(apiKey);
      const { data, error: emailError } = await resend.emails.send({
        from: sender,
        to: recipient,
        subject: sanitizeHeaderText(`New Newsletter Subscriber: ${email}`),
        html: generateNewsletterEmailHtml(email, totalSubscribers),
      });

      if (emailError) {
        console.error('[Subscribe] Resend error delivering subscription alert:', emailError);
        return {
          status: 502,
          body: {
            success: false,
            message:
              'Unable to complete your subscription right now. Please try again or email sitterjourney@gmail.com directly.',
          },
        };
      }

      resendData = data;
      emailSent = true;
      console.log('Newsletter subscription email notification sent successfully via Resend');
    } catch (emailErr: unknown) {
      const msg = emailErr instanceof Error ? emailErr.message : String(emailErr);
      console.error('[Subscribe] Resend dispatch exception:', msg);
      return {
        status: 502,
        body: {
          success: false,
          message:
            'Unable to complete your subscription right now. Please try again or email sitterjourney@gmail.com directly.',
        },
      };
    }
  } else {
    console.warn(
      '[Subscribe] RESEND_API_KEY, SITTER_EMAIL_TO, or SITTER_EMAIL_FROM not configured.',
    );

    if (!allowLocalSaveFallback) {
      return {
        status: 503,
        body: {
          success: false,
          message:
            'Newsletter subscription delivery is currently unavailable. Please email sitterjourney@gmail.com directly.',
        },
      };
    }

    if (!savedLocally) {
      return {
        status: 500,
        body: {
          success: false,
          message:
            'Could not save your subscription. Please try again or email sitterjourney@gmail.com directly.',
        },
      };
    }
  }

  return {
    status: 200,
    body: {
      success: true,
      message: emailSent
        ? 'Successfully subscribed to monthly updates.'
        : 'Subscription saved locally (email notifications not configured).',
      email,
      emailConfigured,
      emailSent,
      resendData,
    },
  };
}
