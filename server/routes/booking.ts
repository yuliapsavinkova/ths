import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { CONFIG } from '../config.ts';
import { processBookingSubmission, readEmailConfigFromEnv } from '../core/handlers.ts';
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
    onPersistLocal: async (bookingId, sanitizedBooking) => {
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
          ...sanitizedBooking,
          id: bookingId,
          timestamp: new Date().toISOString(),
        };

        bookingsList.push(newRecord);
        if (bookingsList.length > MAX_LOCAL_RECORDS) {
          bookingsList = bookingsList.slice(-MAX_LOCAL_RECORDS);
        }
        await fs.promises.writeFile(filePath, JSON.stringify(bookingsList, null, 2));
        console.log(`[Booking] Saved booking locally. Total stored: ${bookingsList.length}`);
        return true;
      } catch (fsError) {
        console.warn('[Booking] Could not write to bookings.json (read-only runtime):', fsError);
        return false;
      }
    },
  });

  if (result.headers) {
    for (const [key, value] of Object.entries(result.headers)) {
      res.setHeader(key, value);
    }
  }

  return res.status(result.status).json(result.body);
}
