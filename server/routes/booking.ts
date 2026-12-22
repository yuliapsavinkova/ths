import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { getResendClient } from '../services/resend.ts';
import {
  generateBookingEmailHtml,
  generateBookingConfirmationEmailHtml,
  formatHumanDate,
  type BookingRequest,
} from '../utils/bookingEmail.ts';
import { sanitizeHeaderText } from '../utils/htmlEscape.ts';
import { checkRateLimit, isHoneypotTriggered } from '../utils/rateLimit.ts';
import { CONFIG } from '../config.ts';
import { calculateBookingPricing } from '../../src/utils/pricingUtils.ts';
import { getDatesDiff } from '../../src/utils/calendarUtils.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MAX_LOCAL_RECORDS = 1000;

export async function handleBookingSubmit(req: Request, res: Response) {
  const rateLimit = checkRateLimit(req, {
    keyPrefix: 'booking',
    windowMs: 10 * 60 * 1000,
    maxRequests: 5,
  });

  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.retryAfterSeconds));
    return res.status(429).json({
      success: false,
      message: 'Too many booking requests from this network. Please wait a few minutes and try again.',
    });
  }

  let booking = req.body;
  if (typeof booking === 'string') {
    try {
      booking = JSON.parse(booking);
    } catch (e) {
      console.error('Failed to parse JSON body string:', e);
      return res.status(400).json({
        success: false,
        message: 'Invalid booking data received.',
      });
    }
  }

  if (!booking || typeof booking !== 'object' || Array.isArray(booking)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid booking data received.',
    });
  }

  if (isHoneypotTriggered(booking as Record<string, unknown>)) {
    console.warn('[Booking] Filtered automated submission via honeypot.');
    return res.status(200).json({
      success: true,
      message: 'Booking request received.',
      spamFiltered: true,
      emailConfigured: true,
      sitterEmailSent: false,
      clientConfirmationSent: false,
    });
  }

  // Validate required fields before processing
  const trimmedName = typeof booking.name === 'string' ? booking.name.slice(0, 150).trim() : '';
  const trimmedEmail = typeof booking.email === 'string' ? booking.email.slice(0, 150).trim() : '';
  const emailValid = EMAIL_REGEX.test(trimmedEmail);

  if (!trimmedName) {
    return res.status(400).json({
      success: false,
      message: 'Please provide your name before submitting.',
    });
  }

  if (!trimmedEmail || !emailValid) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address so I can follow up with you.',
    });
  }

  const startDate = typeof booking.startDate === 'string' ? booking.startDate.trim() : '';
  const endDate = typeof booking.endDate === 'string' ? booking.endDate.trim() : '';
  if (!DATE_REGEX.test(startDate) || !DATE_REGEX.test(endDate)) {
    return res.status(400).json({
      success: false,
      message: 'Please select valid start and end travel dates.',
    });
  }

  const duration = getDatesDiff(startDate, endDate);
  console.log('[Booking] Processing booking request:', {
    startDate,
    endDate,
    duration,
  });

  // Sanitize and limit field lengths to prevent abuse
  const clampCount = (val: unknown) =>
    Number.isFinite(Number(val)) ? Math.max(0, Math.min(4, Math.floor(Number(val)))) : 0;
  const dogCount = clampCount(booking.dogCount);
  const catCount = clampCount(booking.catCount);
  const otherCount = clampCount(booking.otherCount);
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

  const { hpTrap: _hp, ...cleanBooking } = booking as Record<string, unknown>;
  const sanitizedBooking: BookingRequest = {
    ...(cleanBooking as Partial<BookingRequest>),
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

  const bookingId = Math.random().toString(36).substring(2, 9);
  let savedLocally = false;

  // 1. Locally persist booking to bookings.json if filesystem is available
  try {
    const filePath = path.join(process.cwd(), 'bookings.json');
    let bookingsList: Array<Record<string, unknown>> = [];

    if (fs.existsSync(filePath)) {
      try {
        const fileData = await fs.promises.readFile(filePath, 'utf-8');
        const parsed = JSON.parse(fileData);
        bookingsList = Array.isArray(parsed) ? parsed : [];
      } catch (parseErr) {
        console.warn('Error reading existing bookings.json, resetting list:', parseErr);
        bookingsList = [];
      }
    }

    const newRecord = {
      id: bookingId,
      timestamp: new Date().toISOString(),
      ...sanitizedBooking,
    };

    bookingsList.push(newRecord);
    if (bookingsList.length > MAX_LOCAL_RECORDS) {
      bookingsList = bookingsList.slice(-MAX_LOCAL_RECORDS);
    }
    await fs.promises.writeFile(filePath, JSON.stringify(bookingsList, null, 2));
    savedLocally = true;
    console.log(`[Booking] Saved booking locally. Total stored: ${bookingsList.length}`);
  } catch (fsError) {
    console.warn('[Booking] Could not write to bookings.json (read-only runtime):', fsError);
  }

  const apiKey = process.env.RESEND_API_KEY || CONFIG.RESEND_API_KEY;
  const recipient = process.env.SITTER_EMAIL_TO || CONFIG.SITTER_EMAIL_TO;
  const sender = process.env.SITTER_EMAIL_FROM || CONFIG.SITTER_EMAIL_FROM;
  const emailConfigured = Boolean(apiKey && recipient && sender);

  let sitterData = null;
  let sitterEmailSent = false;
  let clientConfirmationSent = false;
  let clientDeliveryNote: string | undefined;

  // 2. Dispatch email notification via Resend if credentials are present
  if (emailConfigured) {
    try {
      const resend = getResendClient();
      const emailHtml = generateBookingEmailHtml(sanitizedBooking);

      // Send detailed notification alert to the sitter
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
        return res.status(502).json({
          success: false,
          message:
            'Unable to deliver your booking request right now. Please try again or email sitterjourney@gmail.com directly.',
        });
      }

      sitterData = data;
      sitterEmailSent = true;
      console.log('Sitter notification email sent successfully via Resend:', sitterData);

      // Send instant confirmation / thank you email to the client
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
      return res.status(502).json({
        success: false,
        message:
          'Unable to deliver your booking request right now. Please try again or email sitterjourney@gmail.com directly.',
      });
    }
  } else {
    console.warn(
      '[Booking] RESEND_API_KEY, SITTER_EMAIL_TO, or SITTER_EMAIL_FROM not configured.',
    );

    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({
        success: false,
        message:
          'Booking email delivery is currently unavailable. Please email sitterjourney@gmail.com directly.',
      });
    }

    if (!savedLocally) {
      return res.status(500).json({
        success: false,
        message:
          'Could not save your booking request. Please try again or email sitterjourney@gmail.com directly.',
      });
    }
  }

  return res.status(200).json({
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
  });
}
