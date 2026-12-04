import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { getResendClient } from '../services/resend.ts';
import { CONFIG } from '../config.ts';
import { generateFeedbackEmailHtml, type FeedbackPayload } from '../utils/feedbackEmail.ts';
import { sanitizeHeaderText } from '../utils/htmlEscape.ts';
import { checkRateLimit, isHoneypotTriggered } from '../utils/rateLimit.ts';

export type { FeedbackPayload };
export { generateFeedbackEmailHtml };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LOCAL_RECORDS = 1000;

export async function handleFeedbackSubmit(req: Request, res: Response) {
  const rateLimit = checkRateLimit(req, {
    keyPrefix: 'feedback',
    windowMs: 10 * 60 * 1000,
    maxRequests: 5,
  });

  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.retryAfterSeconds));
    return res.status(429).json({
      success: false,
      message: 'Too many submissions right now. Please wait a few minutes before trying again.',
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (e) {
      console.error('Failed to parse JSON body string in feedback handler:', e);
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
  if (email && !EMAIL_REGEX.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address or leave the field blank.',
    });
  }

  const name = typeof body.name === 'string' ? body.name.slice(0, 150).trim() : '';
  const category =
    typeof body.category === 'string' ? body.category.slice(0, 100).trim() : 'General Feedback';
  const rating = typeof body.rating === 'string' ? body.rating.slice(0, 50).trim() : '';

  const feedbackData: FeedbackPayload = {
    message,
    category,
    name,
    email,
    rating,
  };

  console.log('[Feedback] Received feedback submission:', {
    category: feedbackData.category,
    hasEmail: Boolean(feedbackData.email),
    messageLength: message.length,
  });

  const feedbackId = Math.random().toString(36).substring(2, 9);
  let savedLocally = false;

  // 1. Locally persist feedback to feedback.json if filesystem is available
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
    savedLocally = true;
    console.log(`[Feedback] Saved feedback locally. Total stored: ${feedbackList.length}`);
  } catch (fsError) {
    console.warn('[Feedback] Could not write to feedback.json (read-only runtime):', fsError);
  }

  const recipient = process.env.SITTER_EMAIL_TO || CONFIG.SITTER_EMAIL_TO;
  const sender = process.env.SITTER_EMAIL_FROM || CONFIG.SITTER_EMAIL_FROM;
  const apiKey = process.env.RESEND_API_KEY || CONFIG.RESEND_API_KEY;
  const emailConfigured = Boolean(apiKey && recipient && sender);

  // 2. Dispatch email notification via Resend
  let emailSent = false;
  let resendData = null;

  if (emailConfigured) {
    try {
      const resend = getResendClient();
      const emailHtml = generateFeedbackEmailHtml(feedbackData);
      const senderInfo = feedbackData.email?.trim()
        ? `from ${feedbackData.email.trim()}`
        : 'from Website Visitor';

      const { data, error: emailError } = await resend.emails.send({
        from: sender,
        to: recipient,
        subject: sanitizeHeaderText(`💡 New Website Feedback ${senderInfo}`),
        html: emailHtml,
        replyTo: feedbackData.email?.trim() || recipient,
      });

      if (emailError) {
        console.error('[Feedback] Resend error delivering feedback email:', emailError);
        return res.status(502).json({
          success: false,
          message:
            'Unable to deliver your feedback right now. Please try again or email sitterjourney@gmail.com directly.',
        });
      }

      resendData = data;
      emailSent = true;
      console.log('[Feedback] Email sent successfully via Resend:', resendData);
    } catch (emailErr: unknown) {
      const errorMsg = emailErr instanceof Error ? emailErr.message : String(emailErr);
      console.error('[Feedback] Resend dispatch exception:', errorMsg);
      return res.status(502).json({
        success: false,
        message:
          'Unable to deliver your feedback right now. Please try again or email sitterjourney@gmail.com directly.',
      });
    }
  } else {
    console.warn(
      '[Feedback] RESEND_API_KEY, SITTER_EMAIL_TO, or SITTER_EMAIL_FROM not configured.',
    );

    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({
        success: false,
        message:
          'Feedback email delivery is currently unavailable. Please email sitterjourney@gmail.com directly.',
      });
    }

    if (!savedLocally) {
      return res.status(500).json({
        success: false,
        message:
          'Could not save your feedback. Please try again or email sitterjourney@gmail.com directly.',
      });
    }
  }

  return res.status(200).json({
    success: true,
    message: emailSent
      ? 'Thank you for sharing your thoughts! Your feedback has been received.'
      : 'Feedback saved locally (email notifications not configured).',
    feedbackId,
    emailConfigured,
    emailSent,
    resendData,
  });
}
