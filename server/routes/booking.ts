import type { Request, Response } from 'express';
import { CONFIG } from '../config.ts';
import { processBookingSubmission, readEmailConfigFromEnv } from '../core/handlers.ts';
import { appendJsonRecord } from '../utils/localJsonStore.ts';
import { getClientIp } from '../utils/rateLimit.ts';

const MAX_LOCAL_RECORDS = 1000;

export async function handleBookingSubmit(req: Request, res: Response) {
  const result = await processBookingSubmission({
    rawBody: req.body,
    clientIp: getClientIp(req),
    emailConfig: readEmailConfigFromEnv({
      apiKey: CONFIG.RESEND_API_KEY,
      recipient: CONFIG.SITTER_EMAIL_TO,
      sender: CONFIG.SITTER_EMAIL_FROM,
    }),
    allowLocalSaveFallback: process.env.NODE_ENV !== 'production',
    onPersistLocal: (bookingId, sanitizedBooking) =>
      appendJsonRecord(
        'bookings.json',
        { ...sanitizedBooking, id: bookingId, timestamp: new Date().toISOString() },
        MAX_LOCAL_RECORDS,
        'Booking',
      ),
  });

  if (result.headers) {
    for (const [key, value] of Object.entries(result.headers)) {
      res.setHeader(key, value);
    }
  }

  return res.status(result.status).json(result.body);
}
