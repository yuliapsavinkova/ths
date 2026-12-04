import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { getResendClient } from '../services/resend.ts';
import { CONFIG } from '../config.ts';
import { generateNewsletterEmailHtml } from '../utils/newsletterEmail.ts';
import { sanitizeHeaderText } from '../utils/htmlEscape.ts';
import { checkRateLimit, isHoneypotTriggered } from '../utils/rateLimit.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LOCAL_SUBSCRIBERS = 5000;

export async function handleSubscribe(req: Request, res: Response) {
  const rateLimit = checkRateLimit(req, {
    keyPrefix: 'subscribe',
    windowMs: 10 * 60 * 1000,
    maxRequests: 5,
  });

  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.retryAfterSeconds));
    return res.status(429).json({
      success: false,
      message: 'Too many subscription attempts right now. Please wait a few minutes and try again.',
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (e) {
      console.error('Failed to parse JSON body string:', e);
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

  if (!email || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address.',
    });
  }

  console.log('[Subscribe] Processing newsletter subscription request.');

  const recipient = process.env.SITTER_EMAIL_TO || CONFIG.SITTER_EMAIL_TO;
  const sender = process.env.SITTER_EMAIL_FROM || CONFIG.SITTER_EMAIL_FROM;
  const apiKey = process.env.RESEND_API_KEY || CONFIG.RESEND_API_KEY;
  const emailConfigured = Boolean(apiKey && recipient && sender);

  let savedLocally = false;
  let subscribers: string[] = [];

  // A. Locally persist the email to subscribers.json if filesystem is writable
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
    savedLocally = true;
  } catch (fsError) {
    console.warn(
      'Could not update subscribers.json (read-only environment or serverless runtime):',
      fsError,
    );
  }

  // B. Send notification email to Yulia via Resend
  let emailSent = false;
  let resendData = null;

  if (emailConfigured) {
    try {
      const resend = getResendClient();
      const { data, error: emailError } = await resend.emails.send({
        from: sender,
        to: recipient,
        subject: sanitizeHeaderText(`New Newsletter Subscriber: ${email}`),
        html: generateNewsletterEmailHtml(email, subscribers.length),
      });

      if (emailError) {
        console.error('[Subscribe] Resend error delivering subscription alert:', emailError);
        return res.status(502).json({
          success: false,
          message:
            'Unable to complete your subscription right now. Please try again or email sitterjourney@gmail.com directly.',
        });
      }

      resendData = data;
      emailSent = true;
      console.log('Newsletter subscription email notification sent successfully via Resend');
    } catch (emailErr: unknown) {
      const msg = emailErr instanceof Error ? emailErr.message : String(emailErr);
      console.error('[Subscribe] Resend dispatch exception:', msg);
      return res.status(502).json({
        success: false,
        message:
          'Unable to complete your subscription right now. Please try again or email sitterjourney@gmail.com directly.',
      });
    }
  } else {
    console.warn(
      '[Subscribe] RESEND_API_KEY, SITTER_EMAIL_TO, or SITTER_EMAIL_FROM not configured.',
    );

    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({
        success: false,
        message:
          'Newsletter subscription delivery is currently unavailable. Please email sitterjourney@gmail.com directly.',
      });
    }

    if (!savedLocally) {
      return res.status(500).json({
        success: false,
        message:
          'Could not save your subscription. Please try again or email sitterjourney@gmail.com directly.',
      });
    }
  }

  return res.status(200).json({
    success: true,
    message: emailSent
      ? 'Successfully subscribed to monthly updates.'
      : 'Subscription saved locally (email notifications not configured).',
    email,
    emailConfigured,
    emailSent,
    resendData,
  });
}
