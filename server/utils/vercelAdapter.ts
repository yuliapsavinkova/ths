import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getContactEmailAddress } from '../../src/utils/emailUtils.ts';
import { readEmailConfigFromEnv, type CoreResponse, type EmailConfig } from '../core/handlers.ts';
import { getClientIp } from './rateLimit.ts';

interface VercelSubmissionParams {
  rawBody: unknown;
  clientIp: string;
  emailConfig: EmailConfig;
  allowLocalSaveFallback: boolean;
}

interface VercelSubmissionHandlerOptions {
  routePath: string;
  errorMessage: string;
  process: (params: VercelSubmissionParams) => Promise<CoreResponse>;
}

const CONTACT_EMAIL = getContactEmailAddress();

export function createVercelSubmissionHandler({
  routePath,
  errorMessage,
  process,
}: VercelSubmissionHandlerOptions) {
  return async function handler(req: VercelRequest, res: VercelResponse) {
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
      const result = await process({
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
      console.error(`Unhandled serverless exception in ${routePath}:`, error);
      return res.status(500).json({
        success: false,
        message: `${errorMessage} Please try again or email ${CONTACT_EMAIL} directly.`,
      });
    }
  };
}
