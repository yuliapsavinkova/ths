import type { VercelRequest, VercelResponse } from '@vercel/node';
import { processBookingSubmission, readEmailConfigFromEnv } from '../server/core/handlers.ts';
import { getClientIp } from '../server/utils/rateLimit.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method Not Allowed',
    });
  }

  try {
    const result = await processBookingSubmission({
      rawBody: req.body,
      clientIp: getClientIp(req),
      emailConfig: readEmailConfigFromEnv(),
      allowLocalSaveFallback: false,
    });

    if (result.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.setHeader(key, value);
      }
    }

    return res.status(result.status).json(result.body);
  } catch (error: unknown) {
    console.error('Serverless function exception in /api/submit-booking:', error);
    return res.status(500).json({
      success: false,
      message:
        'Unable to deliver your booking request right now. Please try again or email sitterjourney@gmail.com directly.',
    });
  }
}
