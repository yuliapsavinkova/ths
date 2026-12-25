// server/core/handlers.ts
import { randomBytes } from "node:crypto";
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

// src/data/site.ts
var CURRENT_YEAR = (/* @__PURE__ */ new Date()).getFullYear();
var CONTACT_EMAIL_PARTS = ["sitterjourney", "gmail", "com"];

// src/utils/emailUtils.ts
var EMAIL_REGEX = /^[^\s@<>()[\]\\,;:"\u0000-\u001F\u007F]+@[^\s@<>()[\]\\,;:"\u0000-\u001F\u007F]+\.[^\s@<>()[\]\\,;:"\u0000-\u001F\u007F]{2,}$/;
function getContactEmailAddress() {
  const [user, domain, tld] = CONTACT_EMAIL_PARTS;
  return `${user}@${domain}.${tld}`;
}

// src/data/policies.ts
var SERVICE_NAME = "Yulia's House Sitting & Pet Care Services";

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

// server/utils/emailLayout.ts
var EMAIL_COLORS = {
  brandGold: "#b08c40",
  brandGoldBg: "#f3ebd8",
  brandGoldDark: "#7d5b1d",
  brandGoldMuted: "#8a7350",
  brandGoldBorder: "#d4c5ad",
  ink: "#1a1a1a",
  inkWarm: "#2d241e",
  body: "#333333",
  bodyWarm: "#4a4439",
  mutedDark: "#555555",
  muted: "#666666",
  mutedLight: "#999999",
  success: "#2e7d32",
  bgShell: "#fafafa",
  bgCard: "#ffffff",
  bgCallout: "#fcfaf7",
  bgPerk: "#faf7f2",
  bgPerkBadge: "#f2e9dc",
  bgNotice: "#f7f8fa",
  borderShell: "#eaeaea",
  borderCard: "#eef0f2",
  borderDivider: "#f0f2f5",
  borderNotice: "#e2e8f0",
  noticeText: "#2d3748"
};
var EMAIL_FONT_FAMILY = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
function renderEmailHeader({
  title,
  subtitle,
  badge,
  titleColor = EMAIL_COLORS.brandGold,
  titleSize = "24px",
  subtitleSize = "14px",
  titleWeight = 600
}) {
  const badgeHtml = badge ? `<span style="display: inline-block; padding: 4px 12px; background-color: ${EMAIL_COLORS.brandGoldBg}; color: ${EMAIL_COLORS.brandGold}; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; border-radius: 9999px; margin-bottom: 8px;">${badge}</span>` : "";
  return `
    <div style="text-align: center; margin-bottom: 24px;">
      ${badgeHtml}
      <h2 style="color: ${titleColor}; margin: 0; font-size: ${titleSize}; font-weight: ${titleWeight}; letter-spacing: -0.5px;">${title}</h2>
      <p style="color: ${EMAIL_COLORS.muted}; font-size: ${subtitleSize}; margin: 6px 0 0 0;">${subtitle}</p>
    </div>
  `;
}
function renderEmailCardTitle(title, marginBottom = "14px") {
  return `<h3 style="margin: 0 0 ${marginBottom} 0; color: ${EMAIL_COLORS.ink}; font-size: 16px; font-weight: 600; border-bottom: 1px solid ${EMAIL_COLORS.borderDivider}; padding-bottom: 10px;">${title}</h3>`;
}
function renderEmailTable(rowsHtml, lineHeight = "1.5") {
  return `<table style="width: 100%; border-collapse: collapse; font-size: 14px; line-height: ${lineHeight};">${rowsHtml}</table>`;
}
function renderEmailRow(label, valueHtml, options = {}) {
  const {
    labelWidth,
    padding = "6px 0",
    labelStyle = `color: ${EMAIL_COLORS.muted}; font-weight: 500;`,
    valueStyle = `color: ${EMAIL_COLORS.ink};`
  } = options;
  const widthStyle = labelWidth ? ` width: ${labelWidth};` : "";
  return `
    <tr>
      <td style="padding: ${padding};${widthStyle} vertical-align: top; ${labelStyle}">${label}</td>
      <td style="padding: ${padding}; vertical-align: top; ${valueStyle}">${valueHtml}</td>
    </tr>
  `;
}
function renderEmailLink(href, label, color = EMAIL_COLORS.brandGold, fontWeight = 500) {
  return `<a href="${href}" style="color: ${color}; text-decoration: none; font-weight: ${fontWeight};">${label}</a>`;
}
function renderEmailCallout(contentHtml, extraStyle = "") {
  return `
    <div style="background-color: ${EMAIL_COLORS.bgCallout}; border-left: 3px solid ${EMAIL_COLORS.brandGold}; border-radius: 8px; padding: 12px 14px; ${extraStyle}">
      ${contentHtml}
    </div>
  `;
}
function renderEmailFooter(contentHtml, marginTop = "24px", color = EMAIL_COLORS.mutedLight) {
  return `
    <div style="text-align: center; margin-top: ${marginTop}; font-size: 12px; color: ${color}; line-height: 1.5;">
      ${contentHtml}
    </div>
  `;
}
function wrapEmailShell(innerHtml) {
  return `
    <div style="font-family: ${EMAIL_FONT_FAMILY}; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid ${EMAIL_COLORS.borderShell}; border-radius: 16px; background-color: ${EMAIL_COLORS.bgShell};">
      ${innerHtml}
    </div>
  `;
}
function wrapEmailCard(innerHtml, extraStyle = "margin-bottom: 16px;", padding = "20px") {
  const hasCustomPadding = /(?:^|;)\s*padding\s*:/i.test(extraStyle);
  const paddingStyle = hasCustomPadding ? "" : `padding: ${padding}; `;
  return `
    <div style="background-color: ${EMAIL_COLORS.bgCard}; ${paddingStyle}border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid ${EMAIL_COLORS.borderCard}; ${extraStyle}">
      ${innerHtml}
    </div>
  `;
}
function formatSubmittedTimestamp() {
  return (/* @__PURE__ */ new Date()).toLocaleString("en-US", {
    timeZone: "America/Los_Angeles",
    dateStyle: "full",
    timeStyle: "short"
  });
}

// server/utils/bookingEmail.ts
var CONTACT_EMAIL = getContactEmailAddress();

// server/utils/feedbackEmail.ts
function generateFeedbackEmailHtml(feedback) {
  const submittedAt = formatSubmittedTimestamp();
  const safeMessage = escapeHtml(feedback.message);
  const safeName = escapeHtml(feedback.name?.trim() || "");
  const safeEmail = escapeHtml(feedback.email?.trim() || "");
  const safeCategory = escapeHtml(feedback.category?.trim() || "");
  const emailValueHtml = safeEmail ? renderEmailLink(`mailto:${safeEmail}`, safeEmail) : "Not provided";
  return wrapEmailShell(`
    ${renderEmailHeader({
    badge: "Website Feedback",
    title: "New Visitor Feedback &amp; Questions",
    subtitle: escapeHtml(SERVICE_NAME)
  })}

    ${wrapEmailCard(`
      ${renderEmailCardTitle("Message")}
      ${renderEmailCallout(
    `<p style="margin: 0; font-size: 15px; color: ${EMAIL_COLORS.ink}; line-height: 1.6; white-space: pre-wrap;">${safeMessage}</p>`
  )}
    `)}

    ${wrapEmailCard(
    `
      ${renderEmailCardTitle("Submitted Details")}
      ${renderEmailTable(`
        ${safeName ? renderEmailRow("Name:", safeName, {
      labelWidth: "140px",
      valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 600;`
    }) : ""}
        ${renderEmailRow("Email:", emailValueHtml, { labelWidth: "140px" })}
        ${safeCategory ? renderEmailRow("Category:", safeCategory) : ""}
        ${renderEmailRow("Submitted Time:", `${submittedAt} (PT)`, {
      valueStyle: `color: ${EMAIL_COLORS.muted}; font-size: 13px;`
    })}
      `)}
    `,
    ""
  )}

    ${renderEmailFooter(
    safeEmail ? `To reply directly to this visitor, email ${renderEmailLink(`mailto:${safeEmail}`, safeEmail)}.` : "Submitted through the website contact form."
  )}
  `);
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
var RATE_LIMIT_WINDOW_MS = 10 * 60 * 1e3;
var RATE_LIMIT_MAX_REQUESTS = 5;
var CONTACT_EMAIL2 = getContactEmailAddress();
function errorResponse(status, message, headers) {
  return {
    status,
    ...headers ? { headers } : {},
    body: { success: false, message }
  };
}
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
function prepareSubmission(params) {
  const rateLimit = checkRateLimitByIp(params.clientIp, {
    keyPrefix: params.keyPrefix,
    windowMs: RATE_LIMIT_WINDOW_MS,
    maxRequests: RATE_LIMIT_MAX_REQUESTS
  });
  if (!rateLimit.allowed) {
    return {
      ok: false,
      response: errorResponse(429, params.rateLimitMessage, {
        "Retry-After": String(rateLimit.retryAfterSeconds)
      })
    };
  }
  const parsed = parseJsonBody(params.rawBody);
  if (!parsed.ok) {
    return { ok: false, response: errorResponse(400, params.invalidPayloadMessage) };
  }
  if (isHoneypotTriggered(parsed.data)) {
    console.warn(`[${params.logLabel}] Filtered automated submission via honeypot.`);
    return {
      ok: false,
      response: {
        status: 200,
        body: { ...params.honeypotBody, success: true, spamFiltered: true, emailConfigured: true }
      }
    };
  }
  return { ok: true, data: parsed.data };
}
function checkMissingEmailConfig(params) {
  console.warn(
    `[${params.logLabel}] RESEND_API_KEY, SITTER_EMAIL_TO, or SITTER_EMAIL_FROM not configured.`
  );
  if (!params.allowLocalSaveFallback) {
    return errorResponse(503, params.unavailableMessage);
  }
  if (!params.savedLocally) {
    return errorResponse(500, params.saveFailedMessage);
  }
  return null;
}
function readEmailConfigFromEnv(fallback) {
  return {
    apiKey: process.env.RESEND_API_KEY || fallback?.apiKey || "",
    recipient: process.env.SITTER_EMAIL_TO || fallback?.recipient || "",
    sender: process.env.SITTER_EMAIL_FROM || fallback?.sender || ""
  };
}
async function sendSingleSitterAlert(params) {
  const { apiKey, recipient, sender } = params.emailConfig;
  const emailConfigured = Boolean(apiKey && recipient && sender);
  if (!emailConfigured) {
    const missingResp = checkMissingEmailConfig({
      logLabel: params.logLabel,
      allowLocalSaveFallback: params.allowLocalSaveFallback,
      savedLocally: params.savedLocally,
      unavailableMessage: params.unavailableMessage,
      saveFailedMessage: params.saveFailedMessage
    });
    if (missingResp) return { ok: false, response: missingResp };
    return { ok: true, emailConfigured: false, emailSent: false, resendData: null };
  }
  try {
    const resend = new Resend(apiKey);
    const { data, error: emailError } = await resend.emails.send({
      from: sender,
      to: recipient,
      subject: sanitizeHeaderText(params.subject),
      html: params.html,
      ...params.replyTo ? { replyTo: sanitizeHeaderText(params.replyTo) } : {}
    });
    if (emailError) {
      console.error(`[${params.logLabel}] Resend error delivering email:`, emailError);
      return { ok: false, response: errorResponse(502, params.deliveryErrorMessage) };
    }
    console.log(`[${params.logLabel}] Email sent successfully via Resend:`, data);
    return { ok: true, emailConfigured: true, emailSent: true, resendData: data };
  } catch (emailErr) {
    const errorMsg = emailErr instanceof Error ? emailErr.message : String(emailErr);
    console.error(`[${params.logLabel}] Resend dispatch exception:`, errorMsg);
    return { ok: false, response: errorResponse(502, params.deliveryErrorMessage) };
  }
}
async function processFeedbackSubmission({
  rawBody,
  clientIp,
  emailConfig,
  allowLocalSaveFallback = false,
  onPersistLocal
}) {
  const prep = prepareSubmission({
    rawBody,
    clientIp,
    keyPrefix: "feedback",
    logLabel: "Feedback",
    rateLimitMessage: "Too many submissions right now. Please wait a few minutes before trying again.",
    invalidPayloadMessage: "Invalid feedback payload received.",
    honeypotBody: {
      message: "Thank you for sharing your thoughts! Your feedback has been received.",
      emailSent: false
    }
  });
  if ("response" in prep) return prep.response;
  const body = prep.data;
  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  if (!rawMessage) {
    return errorResponse(400, "Please provide a feedback message before submitting.");
  }
  const email = typeof body.email === "string" ? body.email.slice(0, 150).trim() : "";
  if (!email || !EMAIL_REGEX.test(email)) {
    return errorResponse(400, "Please provide a valid email address.");
  }
  const feedbackData = {
    message: rawMessage.slice(0, 3e3),
    category: typeof body.category === "string" ? body.category.slice(0, 100).trim() : "General Feedback",
    name: typeof body.name === "string" ? body.name.slice(0, 150).trim() : "",
    email,
    rating: typeof body.rating === "string" ? body.rating.slice(0, 50).trim() : ""
  };
  console.log("[Feedback] Received feedback submission:", {
    category: feedbackData.category,
    hasEmail: Boolean(feedbackData.email),
    messageLength: feedbackData.message.length
  });
  const feedbackId = randomBytes(4).toString("hex");
  const savedLocally = onPersistLocal ? await onPersistLocal(feedbackId, feedbackData) : false;
  const senderInfo = email ? `from ${email}` : "from Website Visitor";
  const sendResult = await sendSingleSitterAlert({
    logLabel: "Feedback",
    emailConfig,
    allowLocalSaveFallback,
    savedLocally,
    subject: `\u{1F4A1} New Website Feedback ${senderInfo}`,
    html: generateFeedbackEmailHtml(feedbackData),
    replyTo: email || emailConfig.recipient,
    deliveryErrorMessage: `Unable to deliver your feedback right now. Please try again or email ${CONTACT_EMAIL2} directly.`,
    unavailableMessage: `Feedback email delivery is currently unavailable. Please email ${CONTACT_EMAIL2} directly.`,
    saveFailedMessage: `Could not save your feedback. Please try again or email ${CONTACT_EMAIL2} directly.`
  });
  if ("response" in sendResult) return sendResult.response;
  return {
    status: 200,
    body: {
      success: true,
      message: sendResult.emailSent ? "Thank you for sharing your thoughts! Your feedback has been received." : "Feedback saved locally (email notifications not configured).",
      feedbackId,
      emailConfigured: sendResult.emailConfigured,
      emailSent: sendResult.emailSent,
      resendData: sendResult.resendData
    }
  };
}

// server/utils/vercelAdapter.ts
var CONTACT_EMAIL3 = getContactEmailAddress();
function createVercelSubmissionHandler({
  routePath,
  errorMessage,
  process: process2
}) {
  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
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
      const result = await process2({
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
      console.error(`Unhandled serverless exception in ${routePath}:`, error);
      return res.status(500).json({
        success: false,
        message: `${errorMessage} Please try again or email ${CONTACT_EMAIL3} directly.`
      });
    }
  };
}

// api-src/submit-feedback.ts
var submit_feedback_default = createVercelSubmissionHandler({
  routePath: "/api/submit-feedback",
  errorMessage: "Unable to deliver your feedback right now.",
  process: processFeedbackSubmission
});
export {
  submit_feedback_default as default
};
