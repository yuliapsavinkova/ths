import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { CONFIG } from '../config.ts';
import { processSubscribeSubmission, readEmailConfigFromEnv } from '../core/handlers.ts';
import { getClientIp } from '../utils/rateLimit.ts';

const MAX_LOCAL_SUBSCRIBERS = 5000;

export async function handleSubscribe(req: Request, res: Response) {
  const result = await processSubscribeSubmission({
    rawBody: req.body,
    clientIp: getClientIp(req),
    emailConfig: readEmailConfigFromEnv({
      apiKey: CONFIG.RESEND_API_KEY,
      recipient: CONFIG.SITTER_EMAIL_TO,
      sender: CONFIG.SITTER_EMAIL_FROM,
    }),
    allowLocalSaveFallback: process.env.NODE_ENV !== 'production',
    onPersistLocal: async (email) => {
      let subscribers: string[] = [];
      try {
        const filePath = path.join(process.cwd(), 'subscribers.json');

        if (fs.existsSync(filePath)) {
          try {
            const fileData = await fs.promises.readFile(filePath, 'utf-8');
            const parsed = JSON.parse(fileData);
            subscribers = Array.isArray(parsed) ? parsed : [];
          } catch (parseError) {
            console.error('Error parsing subscribers.json, resetting list:', parseError);
            subscribers = [];
          }
        }

        if (!subscribers.includes(email)) {
          subscribers.push(email);
          if (subscribers.length > MAX_LOCAL_SUBSCRIBERS) {
            subscribers = subscribers.slice(-MAX_LOCAL_SUBSCRIBERS);
          }
          await fs.promises.writeFile(filePath, JSON.stringify(subscribers, null, 2));
          console.log(`[Subscribe] Added subscriber locally. Total count: ${subscribers.length}`);
        }
        return { savedLocally: true, totalSubscribers: subscribers.length };
      } catch (fsError) {
        console.warn(
          'Could not update subscribers.json (read-only environment or serverless runtime):',
          fsError,
        );
        return { savedLocally: false, totalSubscribers: subscribers.length };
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
