import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Resend } from 'resend';

interface FeedbackPayload {
  message: string;
  category?: string;
  name?: string;
  email?: string;
  rating?: string;
}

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

function generateFeedbackEmailHtml(feedback: FeedbackPayload): string {
  const submittedAt = new Date().toLocaleString('en-US', {
    timeZone: 'America/Los_Angeles',
    dateStyle: 'full',
    timeStyle: 'short',
  });

  const safeMessage = escapeHtml(feedback.message);
  const safeName = escapeHtml(feedback.name?.trim() || '');
  const safeEmail = escapeHtml(feedback.email?.trim() || '');
  const safeCategory = escapeHtml(feedback.category?.trim() || '');

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 16px; background-color: #fafafa;">
      <div style="text-align: center; margin-bottom: 24px;">
        <span style="display: inline-block; padding: 4px 12px; background-color: #f3ebd8; color: #b08c40; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; border-radius: 9999px; margin-bottom: 8px;">
          Website Feedback
        </span>
        <h2 style="color: #1a1a1a; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px;">New Visitor Feedback &amp; Questions</h2>
        <p style="color: #666666; font-size: 13px; margin: 6px 0 0 0;">Yulia's House Sitting &amp; Pet Care Website</p>
      </div>

      <!-- Feedback Content Box -->
      <div style="background-color: #ffffff; padding: 20px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #eef0f2; margin-bottom: 16px;">
        <h3 style="margin-top: 0; color: #b08c40; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px;">Message</h3>
        <p style="margin: 0; font-size: 15px; color: #1a1a1a; line-height: 1.6; white-space: pre-wrap; font-style: normal; background-color: #fcfaf7; padding: 14px 16px; border-radius: 8px; border-left: 3px solid #b08c40;">
          ${safeMessage}
        </p>
      </div>

      <!-- Sender Details Card -->
      <div style="background-color: #ffffff; padding: 18px 20px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #eef0f2;">
        <h3 style="margin-top: 0; color: #1a1a1a; font-size: 15px; font-weight: 600; border-bottom: 1px solid #f0f2f5; padding-bottom: 8px; margin-bottom: 12px;">Submitted Details</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; line-height: 1.5;">
          ${
            safeName
              ? `
          <tr>
            <td style="padding: 5px 0; color: #666666; width: 130px; font-weight: 500;">Name:</td>
            <td style="padding: 5px 0; color: #1a1a1a; font-weight: 600;">${safeName}</td>
          </tr>`
              : ''
          }
          <tr>
            <td style="padding: 5px 0; color: #666666; width: 130px; font-weight: 500;">Email:</td>
            <td style="padding: 5px 0; color: #1a1a1a;">
              ${safeEmail ? `<a href="mailto:${safeEmail}" style="color: #b08c40; text-decoration: none; font-weight: 500;">${safeEmail}</a>` : 'Not provided (Anonymous)'}
            </td>
          </tr>
          ${
            safeCategory
              ? `
          <tr>
            <td style="padding: 5px 0; color: #666666; font-weight: 500;">Category:</td>
            <td style="padding: 5px 0; color: #1a1a1a;">${safeCategory}</td>
          </tr>`
              : ''
          }
          <tr>
            <td style="padding: 5px 0; color: #666666; font-weight: 500;">Submitted Time:</td>
            <td style="padding: 5px 0; color: #666666; font-size: 13px;">${submittedAt} (PT)</td>
          </tr>
        </table>
      </div>

      <!-- Quick Action Footer -->
      <div style="text-align: center; margin-top: 24px; font-size: 12px; color: #999999;">
        ${
          safeEmail
            ? `To reply directly to this visitor, email <a href="mailto:${safeEmail}" style="color: #b08c40; text-decoration: none; font-weight: 500;">${safeEmail}</a>.`
            : 'Submitted anonymously through the website feedback form.'
        }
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

  const rateLimit = checkVercelRateLimit(req, 'feedback');
  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.retryAfterSeconds));
    return res.status(429).json({
      success: false,
      message: 'Too many submissions right now. Please wait a few minutes before trying again.',
    });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch (e) {
        console.error('Failed to parse string body in feedback handler:', e);
        return res.status(400).json({
          success: false,
          message: 'Invalid feedback payload received.',
        });
      }
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid feedback payload received.',
      });
    }

    if (isHoneypotTriggered(body as Record<string, unknown>)) {
      console.warn('[Feedback] Filtered automated submission via honeypot.');
      return res.status(200).json({
        success: true,
        message: 'Thank you for sharing your thoughts! Your feedback has been received.',
        spamFiltered: true,
        emailConfigured: true,
        emailSent: false,
      });
    }

    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!rawMessage) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a feedback message before submitting.',
      });
    }

    const message = rawMessage.slice(0, 3000);
    const email = typeof body.email === 'string' ? body.email.slice(0, 150).trim() : '';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address or leave the field blank.',
      });
    }

    const feedbackData: FeedbackPayload = {
      message,
      category:
        typeof body.category === 'string'
          ? body.category.slice(0, 100).trim()
          : 'General Feedback',
      name: typeof body.name === 'string' ? body.name.slice(0, 150).trim() : '',
      email,
      rating: typeof body.rating === 'string' ? body.rating.slice(0, 50).trim() : '',
    };

    const apiKey = process.env.RESEND_API_KEY;
    const recipient = process.env.SITTER_EMAIL_TO;
    const sender = process.env.SITTER_EMAIL_FROM;

    if (!apiKey || !recipient || !sender) {
      return res.status(503).json({
        success: false,
        message:
          'Feedback email delivery is currently unavailable. Please email sitterjourney@gmail.com directly.',
      });
    }

    const resend = new Resend(apiKey);
    const emailHtml = generateFeedbackEmailHtml(feedbackData);
    const senderInfo = feedbackData.email?.trim()
      ? `from ${feedbackData.email.trim()}`
      : 'from Website Visitor';

    const { data, error } = await resend.emails.send({
      from: sender,
      to: recipient,
      subject: sanitizeHeaderText(`💡 New Website Feedback ${senderInfo}`),
      html: emailHtml,
      replyTo: feedbackData.email?.trim() || recipient,
    });

    if (error) {
      console.error('Resend feedback delivery error:', error);
      return res.status(502).json({
        success: false,
        message:
          'Unable to deliver your feedback right now. Please try again or email sitterjourney@gmail.com directly.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Thank you for sharing your thoughts! Your feedback has been received.',
      emailConfigured: true,
      emailSent: true,
      resendData: data,
    });
  } catch (error: unknown) {
    console.error('Unhandled serverless exception in /api/submit-feedback:', error);
    return res.status(500).json({
      success: false,
      message:
        'Unable to deliver your feedback right now. Please try again or email sitterjourney@gmail.com directly.',
    });
  }
}
