import type { Request, Response } from 'express';
import { CONFIG } from '../config.ts';
import { processSubscribeSubmission, readEmailConfigFromEnv } from '../core/handlers.ts';
import { appendUniqueJsonString } from '../utils/localJsonStore.ts';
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
      const { savedLocally, totalCount } = await appendUniqueJsonString(
        'subscribers.json',
        email,
        MAX_LOCAL_SUBSCRIBERS,
        'Subscribe',
      );
      return { savedLocally, totalSubscribers: totalCount };
    },
  });

  if (result.headers) {
    for (const [key, value] of Object.entries(result.headers)) {
      res.setHeader(key, value);
    }
  }

  return res.status(result.status).json(result.body);
}
