import { randomBytes } from 'node:crypto';
import { Resend } from 'resend';
import { calculateBookingPricing } from '../../src/utils/pricingUtils.ts';
import { getDatesDiff, formatHumanDate, isValidDateStr } from '../../src/utils/calendarUtils.ts';
import { EMAIL_REGEX, getContactEmailAddress } from '../../src/utils/emailUtils.ts';
import {
  generateBookingEmailHtml,
  generateBookingConfirmationEmailHtml,
  type BookingRequest,
} from '../utils/bookingEmail.ts';
import { generateFeedbackEmailHtml, type FeedbackPayload } from '../utils/feedbackEmail.ts';
import { generateNewsletterEmailHtml } from '../utils/newsletterEmail.ts';
import { sanitizeHeaderText } from '../utils/htmlEscape.ts';
import { checkRateLimitByIp, isHoneypotTriggered } from '../utils/rateLimit.ts';

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const CONTACT_EMAIL = getContactEmailAddress();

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

function errorResponse(
  status: number,
  message: string,
  headers?: Record<string, string>,
): CoreResponse {
  return {
    status,
    ...(headers ? { headers } : {}),
    body: { success: false, message },
  };
}

function parseJsonBody(
  rawBody: unknown,
): { ok: true; data: Record<string, unknown> } | { ok: false } {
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

function prepareSubmission(params: {
  rawBody: unknown;
  clientIp: string;
  keyPrefix: string;
  logLabel: string;
  rateLimitMessage: string;
  invalidPayloadMessage: string;
  honeypotBody: Record<string, unknown>;
}): { ok: true; data: Record<string, unknown> } | { ok: false; response: CoreResponse } {
  const rateLimit = checkRateLimitByIp(params.clientIp, {
    keyPrefix: params.keyPrefix,
    windowMs: RATE_LIMIT_WINDOW_MS,
    maxRequests: RATE_LIMIT_MAX_REQUESTS,
  });

  if (!rateLimit.allowed) {
    return {
      ok: false,
      response: errorResponse(429, params.rateLimitMessage, {
        'Retry-After': String(rateLimit.retryAfterSeconds),
      }),
    };
  }

  const parsed = parseJsonBody(params.rawBody);
  if (!parsed.ok) {
    return { ok: false, response: errorResponse(400, params.invalidPayloadMessage) };
  }

  if (isHoneypotTriggered(parsed.data)) {
    console.warn(`[${params.logLabel}] Filtered automated submission via honeypot.`);
    return {
      ok: false,
      response: {
        status: 200,
        body: { ...params.honeypotBody, success: true, spamFiltered: true, emailConfigured: true },
      },
    };
  }

  return { ok: true, data: parsed.data };
}

function checkMissingEmailConfig(params: {
  logLabel: string;
  allowLocalSaveFallback: boolean;
  savedLocally: boolean;
  unavailableMessage: string;
  saveFailedMessage: string;
}): CoreResponse | null {
  console.warn(
    `[${params.logLabel}] RESEND_API_KEY, SITTER_EMAIL_TO, or SITTER_EMAIL_FROM not configured.`,
  );

  if (!params.allowLocalSaveFallback) {
    return errorResponse(503, params.unavailableMessage);
  }
  if (!params.savedLocally) {
    return errorResponse(500, params.saveFailedMessage);
  }
  return null;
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
  const prep = prepareSubmission({
    rawBody,
    clientIp,
    keyPrefix: 'booking',
    logLabel: 'Booking',
    rateLimitMessage:
      'Too many booking requests from this network. Please wait a few minutes and try again.',
    invalidPayloadMessage: 'Invalid booking data received.',
    honeypotBody: {
      message: 'Booking request received.',
      sitterEmailSent: false,
      clientConfirmationSent: false,
    },
  });
  if ('response' in prep) return prep.response;

  const booking = prep.data;
  const trimmedName = typeof booking.name === 'string' ? booking.name.slice(0, 150).trim() : '';
  const trimmedEmail = typeof booking.email === 'string' ? booking.email.slice(0, 150).trim() : '';
  if (!trimmedName) {
    return errorResponse(400, 'Please provide your name before submitting.');
  }
  if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
    return errorResponse(400, 'Please provide a valid email address so I can follow up with you.');
  }

  const startDate = typeof booking.startDate === 'string' ? booking.startDate.trim() : '';
  const endDate = typeof booking.endDate === 'string' ? booking.endDate.trim() : '';
  if (!isValidDateStr(startDate) || !isValidDateStr(endDate)) {
    return errorResponse(400, 'Please select valid start and end travel dates.');
  }
  if (endDate <= startDate) {
    return errorResponse(400, 'Please select an end date after your start date.');
  }

  const duration = getDatesDiff(startDate, endDate);
  const dogCount = clampPetCount(booking.dogCount);
  const catCount = clampPetCount(booking.catCount);
  const otherCount = clampPetCount(booking.otherCount);
  const totalPets = dogCount + catCount + otherCount;
  if (totalPets > 4) {
    return errorResponse(400, 'Please select up to 4 pets total.');
  }

  const derivedPetType: BookingRequest['petType'] =
    (dogCount > 0 && catCount > 0) ||
    (dogCount > 0 && otherCount > 0) ||
    (catCount > 0 && otherCount > 0)
      ? 'mixed'
      : dogCount > 0
        ? 'dog'
        : catCount > 0
          ? 'cat'
          : otherCount > 0
            ? 'other'
            : 'none';

  const hasSeniorPets = Boolean(booking.hasSeniorPets);
  const hasMedications = Boolean(booking.hasMedications);
  const largeGarden = Boolean(booking.largeGarden);
  const isRepeatClient = Boolean(booking.isRepeatClient);

  const bookingId = randomBytes(4).toString('hex');
  const sanitizedBooking: BookingRequest = {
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
    petCount: totalPets,
    petType: derivedPetType,
    hasSeniorPets,
    hasMedications,
    largeGarden,
    isRepeatClient,
    notes: typeof booking.notes === 'string' ? booking.notes.slice(0, 3000).trim() : '',
    pricing: calculateBookingPricing({
      duration,
      dogCount,
      catCount,
      otherCount,
      hasSeniorPets,
      hasMedications,
      largeGarden,
      isRepeatClient,
    }),
  };

  console.log('[Booking] Processing booking request:', { startDate, endDate, duration });
  const savedLocally = onPersistLocal ? await onPersistLocal(bookingId, sanitizedBooking) : false;

  const { apiKey, recipient, sender } = emailConfig;
  const emailConfigured = Boolean(apiKey && recipient && sender);
  const deliveryErrorMessage = `Unable to deliver your booking request right now. Please try again or email ${CONTACT_EMAIL} directly.`;

  let sitterData = null;
  let sitterEmailSent = false;
  let clientConfirmationSent = false;
  let clientDeliveryNote: string | undefined;

  if (emailConfigured) {
    try {
      const resend = new Resend(apiKey);
      const { data, error: sitterError } = await resend.emails.send({
        from: sender,
        to: recipient,
        subject: sanitizeHeaderText(
          `New Sit Request from ${sanitizedBooking.name}${sanitizedBooking.location ? ` (${sanitizedBooking.location})` : ''}`,
        ),
        html: generateBookingEmailHtml(sanitizedBooking),
        replyTo: sanitizeHeaderText(sanitizedBooking.email || recipient),
      });

      if (sitterError) {
        console.error('Resend error delivering sitter notification:', sitterError);
        return errorResponse(502, deliveryErrorMessage);
      }

      sitterData = data;
      sitterEmailSent = true;
      console.log('Sitter notification email sent successfully via Resend:', sitterData);

      try {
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
          html: generateBookingConfirmationEmailHtml(sanitizedBooking),
          replyTo: sanitizeHeaderText(recipient),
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
      return errorResponse(502, deliveryErrorMessage);
    }
  } else {
    const missingResp = checkMissingEmailConfig({
      logLabel: 'Booking',
      allowLocalSaveFallback,
      savedLocally,
      unavailableMessage: `Booking email delivery is currently unavailable. Please email ${CONTACT_EMAIL} directly.`,
      saveFailedMessage: `Could not save your booking request. Please try again or email ${CONTACT_EMAIL} directly.`,
    });
    if (missingResp) return missingResp;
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

async function sendSingleSitterAlert(params: {
  logLabel: string;
  emailConfig: EmailConfig;
  allowLocalSaveFallback: boolean;
  savedLocally: boolean;
  subject: string;
  html: string;
  replyTo?: string;
  deliveryErrorMessage: string;
  unavailableMessage: string;
  saveFailedMessage: string;
}): Promise<
  | { ok: true; emailConfigured: boolean; emailSent: boolean; resendData: unknown }
  | { ok: false; response: CoreResponse }
> {
  const { apiKey, recipient, sender } = params.emailConfig;
  const emailConfigured = Boolean(apiKey && recipient && sender);

  if (!emailConfigured) {
    const missingResp = checkMissingEmailConfig({
      logLabel: params.logLabel,
      allowLocalSaveFallback: params.allowLocalSaveFallback,
      savedLocally: params.savedLocally,
      unavailableMessage: params.unavailableMessage,
      saveFailedMessage: params.saveFailedMessage,
    });
    if (missingResp) return { ok: false, response: missingResp };
    return { ok: true, emailConfigured: false, emailSent: false, resendData: null };
  }

  try {
    const resend = new Resend(apiKey);
    const { data, error: emailError } = await resend.emails.send({
      from: sender,
      to: recipient,
      subject: sanitizeHeaderText(params.subject),
      html: params.html,
      ...(params.replyTo ? { replyTo: sanitizeHeaderText(params.replyTo) } : {}),
    });

    if (emailError) {
      console.error(`[${params.logLabel}] Resend error delivering email:`, emailError);
      return { ok: false, response: errorResponse(502, params.deliveryErrorMessage) };
    }

    console.log(`[${params.logLabel}] Email sent successfully via Resend:`, data);
    return { ok: true, emailConfigured: true, emailSent: true, resendData: data };
  } catch (emailErr: unknown) {
    const errorMsg = emailErr instanceof Error ? emailErr.message : String(emailErr);
    console.error(`[${params.logLabel}] Resend dispatch exception:`, errorMsg);
    return { ok: false, response: errorResponse(502, params.deliveryErrorMessage) };
  }
}

export async function processFeedbackSubmission({
  rawBody,
  clientIp,
  emailConfig,
  allowLocalSaveFallback = false,
  onPersistLocal,
}: FeedbackSubmissionOptions): Promise<CoreResponse> {
  const prep = prepareSubmission({
    rawBody,
    clientIp,
    keyPrefix: 'feedback',
    logLabel: 'Feedback',
    rateLimitMessage: 'Too many submissions right now. Please wait a few minutes before trying again.',
    invalidPayloadMessage: 'Invalid feedback payload received.',
    honeypotBody: {
      message: 'Thank you for sharing your thoughts! Your feedback has been received.',
      emailSent: false,
    },
  });
  if ('response' in prep) return prep.response;

  const body = prep.data;
  const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
  if (!rawMessage) {
    return errorResponse(400, 'Please provide a feedback message before submitting.');
  }

  const email = typeof body.email === 'string' ? body.email.slice(0, 150).trim() : '';
  if (!email || !EMAIL_REGEX.test(email)) {
    return errorResponse(400, 'Please provide a valid email address.');
  }

  const feedbackData: FeedbackPayload = {
    message: rawMessage.slice(0, 3000),
    category:
      typeof body.category === 'string' ? body.category.slice(0, 100).trim() : 'General Feedback',
    name: typeof body.name === 'string' ? body.name.slice(0, 150).trim() : '',
    email,
    rating: typeof body.rating === 'string' ? body.rating.slice(0, 50).trim() : '',
  };

  console.log('[Feedback] Received feedback submission:', {
    category: feedbackData.category,
    hasEmail: Boolean(feedbackData.email),
    messageLength: feedbackData.message.length,
  });

  const feedbackId = randomBytes(4).toString('hex');
  const savedLocally = onPersistLocal ? await onPersistLocal(feedbackId, feedbackData) : false;
  const senderInfo = email ? `from ${email}` : 'from Website Visitor';

  const sendResult = await sendSingleSitterAlert({
    logLabel: 'Feedback',
    emailConfig,
    allowLocalSaveFallback,
    savedLocally,
    subject: `💡 New Website Feedback ${senderInfo}`,
    html: generateFeedbackEmailHtml(feedbackData),
    replyTo: email || emailConfig.recipient,
    deliveryErrorMessage: `Unable to deliver your feedback right now. Please try again or email ${CONTACT_EMAIL} directly.`,
    unavailableMessage: `Feedback email delivery is currently unavailable. Please email ${CONTACT_EMAIL} directly.`,
    saveFailedMessage: `Could not save your feedback. Please try again or email ${CONTACT_EMAIL} directly.`,
  });
  if ('response' in sendResult) return sendResult.response;

  return {
    status: 200,
    body: {
      success: true,
      message: sendResult.emailSent
        ? 'Thank you for sharing your thoughts! Your feedback has been received.'
        : 'Feedback saved locally (email notifications not configured).',
      feedbackId,
      emailConfigured: sendResult.emailConfigured,
      emailSent: sendResult.emailSent,
      resendData: sendResult.resendData,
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
  const prep = prepareSubmission({
    rawBody,
    clientIp,
    keyPrefix: 'subscribe',
    logLabel: 'Subscribe',
    rateLimitMessage:
      'Too many subscription attempts right now. Please wait a few minutes and try again.',
    invalidPayloadMessage: 'Invalid subscription payload received.',
    honeypotBody: {
      message: 'Successfully subscribed to monthly updates.',
      emailSent: false,
    },
  });
  if ('response' in prep) return prep.response;

  const email = typeof prep.data.email === 'string' ? prep.data.email.slice(0, 150).trim() : '';
  if (!email || !EMAIL_REGEX.test(email)) {
    return errorResponse(400, 'Please provide a valid email address.');
  }

  console.log('[Subscribe] Processing newsletter subscription request.');
  const persisted = onPersistLocal
    ? await onPersistLocal(email)
    : { savedLocally: false, totalSubscribers: undefined };

  const sendResult = await sendSingleSitterAlert({
    logLabel: 'Subscribe',
    emailConfig,
    allowLocalSaveFallback,
    savedLocally: persisted.savedLocally,
    subject: `New Newsletter Subscriber: ${email}`,
    html: generateNewsletterEmailHtml(email, persisted.totalSubscribers),
    deliveryErrorMessage: `Unable to complete your subscription right now. Please try again or email ${CONTACT_EMAIL} directly.`,
    unavailableMessage: `Newsletter subscription delivery is currently unavailable. Please email ${CONTACT_EMAIL} directly.`,
    saveFailedMessage: `Could not save your subscription. Please try again or email ${CONTACT_EMAIL} directly.`,
  });
  if ('response' in sendResult) return sendResult.response;

  return {
    status: 200,
    body: {
      success: true,
      message: sendResult.emailSent
        ? 'Successfully subscribed to monthly updates.'
        : 'Subscription saved locally (email notifications not configured).',
      email,
      emailConfigured: sendResult.emailConfigured,
      emailSent: sendResult.emailSent,
      resendData: sendResult.resendData,
    },
  };
}
