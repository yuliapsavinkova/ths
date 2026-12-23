// server/core/handlers.ts
import { Resend } from "resend";

// src/utils/pricingUtils.ts
var BASE_PRICE_BY_NIGHT = {
  1: 99,
  2: 160,
  3: 200,
  4: 240,
  5: 260,
  6: 280,
  7: 299,
  8: 342,
  9: 384,
  10: 427,
  11: 470,
  12: 513,
  13: 555,
  14: 598,
  15: 641,
  16: 683,
  17: 726,
  18: 769,
  19: 812,
  20: 854,
  21: 897,
  22: 908,
  23: 920,
  24: 931,
  25: 942,
  26: 954,
  27: 965,
  28: 976,
  29: 988,
  30: 999
};
var RATE_PER_NIGHT_AFTER_30 = BASE_PRICE_BY_NIGHT[30] / 30;

// server/utils/htmlEscape.ts
var HTML_ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
};
function escapeHtml(value) {
  if (value === null || value === void 0) return "";
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}
function sanitizeHeaderText(value) {
  if (value === null || value === void 0) return "";
  return String(value).replace(/[\r\n\t]+/g, " ").trim();
}

// server/utils/feedbackEmail.ts
function generateFeedbackEmailHtml(feedback) {
  const submittedAt = (/* @__PURE__ */ new Date()).toLocaleString("en-US", {
    timeZone: "America/Los_Angeles",
    dateStyle: "full",
    timeStyle: "short"
  });
  const safeMessage = escapeHtml(feedback.message);
  const safeName = escapeHtml(feedback.name?.trim() || "");
  const safeEmail = escapeHtml(feedback.email?.trim() || "");
  const safeCategory = escapeHtml(feedback.category?.trim() || "");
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
          ${safeName ? `
          <tr>
            <td style="padding: 5px 0; color: #666666; width: 130px; font-weight: 500;">Name:</td>
            <td style="padding: 5px 0; color: #1a1a1a; font-weight: 600;">${safeName}</td>
          </tr>` : ""}
          <tr>
            <td style="padding: 5px 0; color: #666666; width: 130px; font-weight: 500;">Email:</td>
            <td style="padding: 5px 0; color: #1a1a1a;">
              ${safeEmail ? `<a href="mailto:${safeEmail}" style="color: #b08c40; text-decoration: none; font-weight: 500;">${safeEmail}</a>` : "Not provided (Anonymous)"}
            </td>
          </tr>
          ${safeCategory ? `
          <tr>
            <td style="padding: 5px 0; color: #666666; font-weight: 500;">Category:</td>
            <td style="padding: 5px 0; color: #1a1a1a;">${safeCategory}</td>
          </tr>` : ""}
          <tr>
            <td style="padding: 5px 0; color: #666666; font-weight: 500;">Submitted Time:</td>
            <td style="padding: 5px 0; color: #666666; font-size: 13px;">${submittedAt} (PT)</td>
          </tr>
        </table>
      </div>

      <!-- Quick Action Footer -->
      <div style="text-align: center; margin-top: 24px; font-size: 12px; color: #999999;">
        ${safeEmail ? `To reply directly to this visitor, email <a href="mailto:${safeEmail}" style="color: #b08c40; text-decoration: none; font-weight: 500;">${safeEmail}</a>.` : "Submitted anonymously through the website feedback form."}
      </div>
    </div>
  `;
}

// server/utils/rateLimit.ts
var DEFAULT_WINDOW_MS = 10 * 60 * 1e3;
var DEFAULT_MAX_REQUESTS = 5;
var MAX_BUCKETS = 5e3;
var buckets = /* @__PURE__ */ new Map();
function getHeaderString(value) {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value) && typeof value[0] === "string") return value[0].trim();
  return "";
}
function getClientIp(req) {
  if (typeof req.ip === "string" && req.ip.trim()) {
    return req.ip.trim().slice(0, 100);
  }
  const realIp = getHeaderString(req.headers?.["x-real-ip"]);
  if (realIp) {
    return realIp.slice(0, 100);
  }
  const forwarded = getHeaderString(req.headers?.["x-forwarded-for"]);
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 100);
  }
  const remoteAddr = req.socket?.remoteAddress;
  if (typeof remoteAddr === "string" && remoteAddr.trim()) {
    return remoteAddr.trim().slice(0, 100);
  }
  return "unknown";
}
function pruneExpiredBuckets(now) {
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
  while (buckets.size >= MAX_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (!oldestKey) break;
    buckets.delete(oldestKey);
  }
}
function checkRateLimitByIp(clientIp, options) {
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const maxRequests = options.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const now = Date.now();
  const safeIp = clientIp.trim().slice(0, 100) || "unknown";
  const bucketKey = `${options.keyPrefix}:${safeIp}`;
  const existing = buckets.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) {
      pruneExpiredBuckets(now);
    }
    buckets.set(bucketKey, {
      count: 1,
      resetAt: now + windowMs
    });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1e3)
    };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1e3))
    };
  }
  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1e3))
  };
}
function isHoneypotTriggered(body) {
  return typeof body.hpTrap === "string" && body.hpTrap.trim().length > 0;
}

// server/core/handlers.ts
var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var RATE_LIMIT_WINDOW_MS = 10 * 60 * 1e3;
var RATE_LIMIT_MAX_REQUESTS = 5;
function parseJsonBody(rawBody) {
  let parsed = rawBody;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch (e) {
      console.error("Failed to parse JSON body string:", e);
      return { ok: false };
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false };
  }
  return { ok: true, data: parsed };
}
function readEmailConfigFromEnv(fallback) {
  return {
    apiKey: process.env.RESEND_API_KEY || fallback?.apiKey || "",
    recipient: process.env.SITTER_EMAIL_TO || fallback?.recipient || "",
    sender: process.env.SITTER_EMAIL_FROM || fallback?.sender || ""
  };
}
async function processFeedbackSubmission({
  rawBody,
  clientIp,
  emailConfig,
  allowLocalSaveFallback = false,
  onPersistLocal
}) {
  const rateLimit = checkRateLimitByIp(clientIp, {
    keyPrefix: "feedback",
    windowMs: RATE_LIMIT_WINDOW_MS,
    maxRequests: RATE_LIMIT_MAX_REQUESTS
  });
  if (!rateLimit.allowed) {
    return {
      status: 429,
      headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      body: {
        success: false,
        message: "Too many submissions right now. Please wait a few minutes before trying again."
      }
    };
  }
  const parsed = parseJsonBody(rawBody);
  if (!parsed.ok) {
    return {
      status: 400,
      body: {
        success: false,
        message: "Invalid feedback payload received."
      }
    };
  }
  const body = parsed.data;
  if (isHoneypotTriggered(body)) {
    console.warn("[Feedback] Filtered automated submission via honeypot.");
    return {
      status: 200,
      body: {
        success: true,
        message: "Thank you for sharing your thoughts! Your feedback has been received.",
        spamFiltered: true,
        emailConfigured: true,
        emailSent: false
      }
    };
  }
  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  if (!rawMessage) {
    return {
      status: 400,
      body: {
        success: false,
        message: "Please provide a feedback message before submitting."
      }
    };
  }
  const message = rawMessage.slice(0, 3e3);
  const email = typeof body.email === "string" ? body.email.slice(0, 150).trim() : "";
  if (email && !EMAIL_REGEX.test(email)) {
    return {
      status: 400,
      body: {
        success: false,
        message: "Please provide a valid email address or leave the field blank."
      }
    };
  }
  const feedbackData = {
    message,
    category: typeof body.category === "string" ? body.category.slice(0, 100).trim() : "General Feedback",
    name: typeof body.name === "string" ? body.name.slice(0, 150).trim() : "",
    email,
    rating: typeof body.rating === "string" ? body.rating.slice(0, 50).trim() : ""
  };
  console.log("[Feedback] Received feedback submission:", {
    category: feedbackData.category,
    hasEmail: Boolean(feedbackData.email),
    messageLength: message.length
  });
  const feedbackId = Math.random().toString(36).substring(2, 9);
  let savedLocally = false;
  if (onPersistLocal) {
    savedLocally = await onPersistLocal(feedbackId, feedbackData);
  }
  const { apiKey, recipient, sender } = emailConfig;
  const emailConfigured = Boolean(apiKey && recipient && sender);
  let emailSent = false;
  let resendData = null;
  if (emailConfigured) {
    try {
      const resend = new Resend(apiKey);
      const emailHtml = generateFeedbackEmailHtml(feedbackData);
      const senderInfo = feedbackData.email?.trim() ? `from ${feedbackData.email.trim()}` : "from Website Visitor";
      const { data, error: emailError } = await resend.emails.send({
        from: sender,
        to: recipient,
        subject: sanitizeHeaderText(`\u{1F4A1} New Website Feedback ${senderInfo}`),
        html: emailHtml,
        replyTo: feedbackData.email?.trim() || recipient
      });
      if (emailError) {
        console.error("[Feedback] Resend error delivering feedback email:", emailError);
        return {
          status: 502,
          body: {
            success: false,
            message: "Unable to deliver your feedback right now. Please try again or email sitterjourney@gmail.com directly."
          }
        };
      }
      resendData = data;
      emailSent = true;
      console.log("[Feedback] Email sent successfully via Resend:", resendData);
    } catch (emailErr) {
      const errorMsg = emailErr instanceof Error ? emailErr.message : String(emailErr);
      console.error("[Feedback] Resend dispatch exception:", errorMsg);
      return {
        status: 502,
        body: {
          success: false,
          message: "Unable to deliver your feedback right now. Please try again or email sitterjourney@gmail.com directly."
        }
      };
    }
  } else {
    console.warn(
      "[Feedback] RESEND_API_KEY, SITTER_EMAIL_TO, or SITTER_EMAIL_FROM not configured."
    );
    if (!allowLocalSaveFallback) {
      return {
        status: 503,
        body: {
          success: false,
          message: "Feedback email delivery is currently unavailable. Please email sitterjourney@gmail.com directly."
        }
      };
    }
    if (!savedLocally) {
      return {
        status: 500,
        body: {
          success: false,
          message: "Could not save your feedback. Please try again or email sitterjourney@gmail.com directly."
        }
      };
    }
  }
  return {
    status: 200,
    body: {
      success: true,
      message: emailSent ? "Thank you for sharing your thoughts! Your feedback has been received." : "Feedback saved locally (email notifications not configured).",
      feedbackId,
      emailConfigured,
      emailSent,
      resendData
    }
  };
}

// api-src/submit-feedback.ts
async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed"
    });
  }
  try {
    const result = await processFeedbackSubmission({
      rawBody: req.body,
      clientIp: getClientIp(req),
      emailConfig: readEmailConfigFromEnv(),
      allowLocalSaveFallback: false
    });
    if (result.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.setHeader(key, value);
      }
    }
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Unhandled serverless exception in /api/submit-feedback:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to deliver your feedback right now. Please try again or email sitterjourney@gmail.com directly."
    });
  }
}
export {
  handler as default
};
