import type { Request, Response } from 'express';
import { CONFIG } from '../config.ts';
import { processFeedbackSubmission, readEmailConfigFromEnv } from '../core/handlers.ts';
import { generateFeedbackEmailHtml, type FeedbackPayload } from '../utils/feedbackEmail.ts';
import { appendJsonRecord } from '../utils/localJsonStore.ts';
import { getClientIp } from '../utils/rateLimit.ts';

export type { FeedbackPayload };
export { generateFeedbackEmailHtml };

const MAX_LOCAL_RECORDS = 1000;

export async function handleFeedbackSubmit(req: Request, res: Response) {
  const result = await processFeedbackSubmission({
    rawBody: req.body,
    clientIp: getClientIp(req),
    emailConfig: readEmailConfigFromEnv({
      apiKey: CONFIG.RESEND_API_KEY,
      recipient: CONFIG.SITTER_EMAIL_TO,
      sender: CONFIG.SITTER_EMAIL_FROM,
    }),
    allowLocalSaveFallback: process.env.NODE_ENV !== 'production',
    onPersistLocal: (feedbackId, feedbackData) =>
      appendJsonRecord(
        'feedback.json',
        { id: feedbackId, timestamp: new Date().toISOString(), ...feedbackData },
        MAX_LOCAL_RECORDS,
        'Feedback',
      ),
  });

  if (result.headers) {
    for (const [key, value] of Object.entries(result.headers)) {
      res.setHeader(key, value);
    }
  }

  return res.status(result.status).json(result.body);
}
