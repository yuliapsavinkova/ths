import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Resend } from 'resend';

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

function sanitizeHeaderText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\r\n\t]+/g, ' ')
    .trim();
}

function toFiniteNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const MAX_RATE_LIMIT_BUCKETS = 5000;
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

function checkVercelRateLimit(req: VercelRequest, keyPrefix: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const realIp = req.headers['x-real-ip'];
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    (typeof realIp === 'string' && realIp.trim()) ||
    (typeof forwarded === 'string' && forwarded.split(',')[0]?.trim()) ||
    req.socket?.remoteAddress ||
    'unknown';
  const bucketKey = `${keyPrefix}:${rawIp.slice(0, 100)}`;
  const now = Date.now();
  const existing = rateLimitBuckets.get(bucketKey);

  if (!existing || existing.resetAt <= now) {
    if (rateLimitBuckets.size >= MAX_RATE_LIMIT_BUCKETS) {
      for (const [k, b] of rateLimitBuckets.entries()) {
        if (b.resetAt <= now) rateLimitBuckets.delete(k);
      }
      while (rateLimitBuckets.size >= MAX_RATE_LIMIT_BUCKETS) {
        const oldest = rateLimitBuckets.keys().next().value;
        if (!oldest) break;
        rateLimitBuckets.delete(oldest);
      }
    }
    rateLimitBuckets.set(bucketKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSeconds: Math.ceil(RATE_LIMIT_WINDOW_MS / 1000) };
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

function isHoneypotTriggered(body: Record<string, unknown>): boolean {
  return typeof body.hpTrap === 'string' && body.hpTrap.trim().length > 0;
}

function generateNewsletterEmailHtml(email: string, totalSubscribers?: number): string {
  const subscribedAt = new Date().toLocaleString('en-US', {
    timeZone: 'America/Los_Angeles',
    dateStyle: 'full',
    timeStyle: 'short',
  });
  const safeEmail = escapeHtml(email.trim());
  const safeTotal = toFiniteNumber(totalSubscribers);

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 16px; background-color: #fafafa;">
      <div style="text-align: center; margin-bottom: 24px;">
        <span style="display: inline-block; padding: 4px 12px; background-color: #f3ebd8; color: #b08c40; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; border-radius: 9999px; margin-bottom: 8px;">
          Availability Updates
        </span>
        <h2 style="color: #1a1a1a; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px;">New Newsletter Subscriber!</h2>
        <p style="color: #666666; font-size: 13px; margin: 6px 0 0 0;">Yulia's House Sitting &amp; Pet Care Services</p>
      </div>

      <div style="background-color: #ffffff; padding: 20px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #eef0f2; margin-bottom: 16px; text-align: center;">
        <p style="margin: 0 0 12px 0; font-size: 14px; color: #555555; line-height: 1.5;">
          A new subscriber signed up to receive your monthly calendar availability and updates:
        </p>
        <div style="font-size: 18px; font-weight: 600; background-color: #fcfaf7; color: #b08c40; padding: 12px 20px; border-radius: 8px; display: inline-block; border: 1px solid #f3ebd8; word-break: break-all;">
          <a href="mailto:${safeEmail}" style="color: #b08c40; text-decoration: none;">${safeEmail}</a>
        </div>
      </div>

      <div style="background-color: #ffffff; padding: 18px 20px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #eef0f2;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; line-height: 1.5;">
          <tr>
            <td style="padding: 5px 0; color: #666666; width: 140px; font-weight: 500;">Subscribed Date:</td>
            <td style="padding: 5px 0; color: #1a1a1a;">${subscribedAt} (PT)</td>
          </tr>
          ${
            safeTotal !== undefined
              ? `
          <tr>
            <td style="padding: 5px 0; color: #666666; font-weight: 500;">Total Active List:</td>
            <td style="padding: 5px 0; color: #2e7d32; font-weight: 600;">${Math.floor(safeTotal)} subscribers</td>
          </tr>`
              : ''
          }
        </table>
      </div>

      <div style="text-align: center; margin-top: 24px; font-size: 12px; color: #888888; line-height: 1.6;">
        Yulia House &amp; Pet Sitting • Availability &amp; Travel Updates
      </div>
    </div>
  `;
}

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
      message: 'Method Not Allowed'
    });
  }

  const rateLimit = checkVercelRateLimit(req, 'subscribe');
  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.retryAfterSeconds));
    return res.status(429).json({
      success: false,
      message: 'Too many subscription attempts right now. Please wait a few minutes and try again.',
    });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch (e) {
        console.error('Failed to parse string body:', e);
        return res.status(400).json({
          success: false,
          message: 'Invalid subscription payload received.',
        });
      }
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subscription payload received.',
      });
    }

    if (isHoneypotTriggered(body as Record<string, unknown>)) {
      console.warn('[Subscribe] Filtered automated submission via honeypot.');
      return res.status(200).json({
        success: true,
        message: 'Successfully subscribed to monthly updates.',
        spamFiltered: true,
        emailConfigured: true,
        emailSent: false,
      });
    }

    const email = typeof body.email === 'string' ? body.email.slice(0, 150).trim() : '';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const apiKey = process.env.RESEND_API_KEY;
    const recipient = process.env.SITTER_EMAIL_TO;
    const sender = process.env.SITTER_EMAIL_FROM;

    if (!apiKey || !recipient || !sender) {
      return res.status(503).json({
        success: false,
        message:
          'Newsletter subscription delivery is currently unavailable. Please email sitterjourney@gmail.com directly.',
      });
    }

    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: sender,
      to: recipient,
      subject: sanitizeHeaderText(`New Newsletter Subscriber: ${email}`),
      html: generateNewsletterEmailHtml(email),
    });

    if (error) {
      console.error('Resend error for newsletter subscription alert:', error);
      return res.status(502).json({
        success: false,
        message:
          'Unable to complete your subscription right now. Please try again or email sitterjourney@gmail.com directly.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Successfully subscribed to monthly updates.',
      email,
      emailConfigured: true,
      emailSent: true,
      resendData: data,
    });
  } catch (error: unknown) {
    console.error('Unhandled serverless exception in /api/subscribe:', error);
    return res.status(500).json({
      success: false,
      message:
        'Unable to complete your subscription right now. Please try again or email sitterjourney@gmail.com directly.',
    });
  }
}
