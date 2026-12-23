import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { CONFIG } from '../config.ts';
import { processFeedbackSubmission, readEmailConfigFromEnv } from '../core/handlers.ts';
import { generateFeedbackEmailHtml, type FeedbackPayload } from '../utils/feedbackEmail.ts';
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
    onPersistLocal: async (feedbackId, feedbackData) => {
      try {
        const filePath = path.join(process.cwd(), 'feedback.json');
        let feedbackList: Array<FeedbackPayload & { id: string; timestamp: string }> = [];

        if (fs.existsSync(filePath)) {
          try {
            const fileData = await fs.promises.readFile(filePath, 'utf-8');
            const parsed = JSON.parse(fileData);
            feedbackList = Array.isArray(parsed) ? parsed : [];
          } catch (parseErr) {
            console.warn('Error reading existing feedback.json, creating fresh list:', parseErr);
            feedbackList = [];
          }
        }

        const newRecord = {
          id: feedbackId,
          timestamp: new Date().toISOString(),
          ...feedbackData,
        };

        feedbackList.push(newRecord);
        if (feedbackList.length > MAX_LOCAL_RECORDS) {
          feedbackList = feedbackList.slice(-MAX_LOCAL_RECORDS);
        }
        await fs.promises.writeFile(filePath, JSON.stringify(feedbackList, null, 2));
        console.log(`[Feedback] Saved feedback locally. Total stored: ${feedbackList.length}`);
        return true;
      } catch (fsError) {
        console.warn('[Feedback] Could not write to feedback.json (read-only runtime):', fsError);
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
