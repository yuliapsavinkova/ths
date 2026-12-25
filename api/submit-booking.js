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
function calculateBookingPricing({
  duration,
  dogCount = 0,
  catCount = 0,
  otherCount = 0,
  hasSeniorPets = false,
  hasMedications = false,
  largeGarden = false,
  isRepeatClient = false
}) {
  const safeDuration = Math.max(1, duration);
  const baseRate = safeDuration <= 30 ? BASE_PRICE_BY_NIGHT[safeDuration] ?? 99 : BASE_PRICE_BY_NIGHT[30] + Math.round((safeDuration - 30) * RATE_PER_NIGHT_AFTER_30);
  let chargeableDogs = Math.max(0, dogCount);
  let chargeableCats = Math.max(0, catCount);
  let chargeableOthers = Math.max(0, otherCount);
  if (chargeableDogs > 0) {
    chargeableDogs -= 1;
  } else if (chargeableCats > 0) {
    chargeableCats -= 1;
  } else if (chargeableOthers > 0) {
    chargeableOthers -= 1;
  }
  const petDailyRate = chargeableDogs * 10 + chargeableCats * 5 + chargeableOthers * 5;
  const petSurcharge = Math.round(petDailyRate * safeDuration);
  const totalPets = Math.max(0, dogCount + catCount + otherCount);
  const seniorSurcharge = hasSeniorPets ? Math.round(2.5 * safeDuration) : 0;
  const medsSurcharge = hasMedications ? Math.round(2.5 * safeDuration) : 0;
  const gardenSurcharge = largeGarden ? Math.round(2.5 * safeDuration) : 0;
  const subtotalItems = baseRate + petSurcharge + seniorSurcharge + medsSurcharge + gardenSurcharge;
  const durationDiscount = 0;
  const homeOnlyDiscount = 0;
  const repeatClientDiscount = isRepeatClient ? Math.round(subtotalItems * 0.1) : 0;
  const total = Math.max(0, subtotalItems - durationDiscount - homeOnlyDiscount - repeatClientDiscount);
  const perDay = Number((total / safeDuration).toFixed(2));
  return {
    baseRate,
    petSurcharge,
    petSurchargePerNight: petDailyRate,
    seniorSurcharge,
    medsSurcharge,
    gardenSurcharge,
    durationDiscount,
    homeOnlyDiscount,
    repeatClientDiscount,
    total,
    perDay
  };
}

// src/utils/calendarUtils.ts
var isValidDateStr = (dateStr) => {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monthStr, 10) - 1;
  const day = parseInt(dayStr, 10);
  const date = new Date(Date.UTC(year, monthIndex, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === monthIndex && date.getUTCDate() === day;
};
var formatHumanDate = (dateStr) => {
  if (!dateStr) return "";
  if (!isValidDateStr(dateStr)) {
    return dateStr;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const date = new Date(
    Date.UTC(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, parseInt(dayStr, 10))
  );
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC"
  });
};
var getDatesDiff = (startStr, endStr) => {
  if (!startStr || !endStr) return 1;
  const [sY, sM, sD] = startStr.split("-").map(Number);
  const [eY, eM, eD] = endStr.split("-").map(Number);
  if (isNaN(sY) || isNaN(eY)) return 1;
  const sUtc = Date.UTC(sY, sM - 1, sD);
  const eUtc = Date.UTC(eY, eM - 1, eD);
  const diff = Math.round((eUtc - sUtc) / (1e3 * 60 * 60 * 24));
  return Math.max(1, diff);
};

// src/data/site.ts
var CURRENT_YEAR = (/* @__PURE__ */ new Date()).getFullYear();
var CONTACT_EMAIL_PARTS = ["sitterjourney", "gmail", "com"];

// src/utils/emailUtils.ts
var EMAIL_REGEX = /^[^\s@<>()[\]\\,;:"\u0000-\u001F\u007F]+@[^\s@<>()[\]\\,;:"\u0000-\u001F\u007F]+\.[^\s@<>()[\]\\,;:"\u0000-\u001F\u007F]{2,}$/;
function getContactEmailAddress() {
  const [user, domain, tld] = CONTACT_EMAIL_PARTS;
  return `${user}@${domain}.${tld}`;
}

// src/utils/formatUtils.ts
function toSafeCount(value) {
  const num = Number(value);
  return Number.isFinite(num) ? Math.max(0, Math.floor(num)) : 0;
}
function formatPetTypeLabel(booking) {
  if (booking.dogCount !== void 0 || booking.catCount !== void 0 || booking.otherCount !== void 0) {
    const dogs = toSafeCount(booking.dogCount);
    const cats = toSafeCount(booking.catCount);
    const others = toSafeCount(booking.otherCount);
    const parts = [];
    if (dogs > 0) {
      parts.push(`${dogs} ${dogs === 1 ? "Dog" : "Dogs"}`);
    }
    if (cats > 0) {
      parts.push(`${cats} ${cats === 1 ? "Cat" : "Cats"}`);
    }
    if (others > 0) {
      parts.push(`${others} ${others === 1 ? "Other" : "Others"}`);
    }
    if (parts.length > 0) {
      return parts.join(", ");
    }
    return "No Pets";
  }
  const petCount = toSafeCount(booking.petCount);
  if (booking.petType === "none" || petCount <= 0) return "No Pets";
  if (booking.petType === "dog") return `${petCount} ${petCount === 1 ? "Dog" : "Dogs"}`;
  if (booking.petType === "cat") return `${petCount} ${petCount === 1 ? "Cat" : "Cats"}`;
  if (booking.petType === "other") return `${petCount} ${petCount === 1 ? "Other" : "Others"}`;
  if (booking.petType === "mixed") return `${petCount} Mixed Pets`;
  return `${petCount} Pets`;
}
function formatBookingDuration(booking) {
  const nights = toSafeCount(booking.duration);
  if (nights <= 0) {
    return "Not specified";
  }
  return `${nights} ${nights === 1 ? "night" : "nights"}`;
}

// src/data/policies.ts
var SERVICE_NAME = "Yulia's House Sitting & Pet Care Services";
var ESTIMATE_POLICY = {
  label: "Estimate only:",
  text: "Final rates and travel expenses for out-of-area stays are confirmed during our intro call.",
  confirmationText: "Final rates, booking, and travel expenses for out-of-area stays are confirmed during our intro call."
};
var REFERRAL_PERK = {
  badge: "Referral Perk",
  title: "Recommend your friend or neighbor and your next sit is on me!",
  description: "Know someone who travels or needs a trusted house & pet sitter? When you recommend a friend or neighbor and they complete a booked stay with me, your next sit is complimentary!",
  disclaimer: "Subject to calendar availability."
};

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
function sanitizeTelHref(phone) {
  if (phone === null || phone === void 0) return "";
  return String(phone).replace(/[^+\d().\-\s]/g, "").trim();
}
function toFiniteNumber(value) {
  if (value === null || value === void 0 || value === "") return void 0;
  const num = Number(value);
  return Number.isFinite(num) ? num : void 0;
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
function renderEmailHiddenRef(refId) {
  if (!refId) return "";
  return `
    <div style="display: none; max-height: 0px; overflow: hidden; font-size: 1px; line-height: 1px; color: ${EMAIL_COLORS.bgShell};">
      Ref: ${refId}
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

// server/utils/bookingEmail.ts
var CONTACT_EMAIL = getContactEmailAddress();
function renderPricingRow(label, value, {
  color = EMAIL_COLORS.ink,
  labelColor = EMAIL_COLORS.muted,
  labelWeight = 400,
  valueWeight = 500
} = {}) {
  return `
      <tr>
        <td style="padding: 4px 0; color: ${labelColor}; font-weight: ${labelWeight};">${label}</td>
        <td style="padding: 4px 0; color: ${color}; text-align: right; font-weight: ${valueWeight};">${value}</td>
      </tr>`;
}
function formatStayDatesHtml(startDate, endDate) {
  const startHuman = startDate ? escapeHtml(formatHumanDate(startDate)) : "";
  const endHuman = endDate ? escapeHtml(formatHumanDate(endDate)) : "";
  return renderEmailRow("Start Date:", startDate ? startHuman : "Not specified", {
    labelWidth: "140px",
    valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 600;`
  }) + renderEmailRow("End Date:", endDate ? endHuman : "Not specified", {
    valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 600;`
  });
}
function formatClientDetailsHtml(booking) {
  const safeName = escapeHtml(booking.name || "");
  const safeEmail = escapeHtml((booking.email || "").trim());
  const safePhone = escapeHtml((booking.phone || "").trim());
  const safeTelHref = sanitizeTelHref(booking.phone);
  const safeLocation = escapeHtml(booking.location || "");
  const phoneHtml = safePhone ? safeTelHref ? renderEmailLink(`tel:${escapeHtml(safeTelHref)}`, safePhone, EMAIL_COLORS.ink, 400) : safePhone : "";
  const emailHtml = safeEmail ? renderEmailLink(`mailto:${safeEmail}`, safeEmail) : "";
  return wrapEmailCard(`
    ${renderEmailCardTitle("Contact Details")}
    ${renderEmailTable(`
      ${renderEmailRow("Name:", safeName, { labelWidth: "140px", valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 600;` })}
      ${emailHtml ? renderEmailRow("Email:", emailHtml) : ""}
      ${phoneHtml ? renderEmailRow("Phone:", phoneHtml) : ""}
      ${safeLocation ? renderEmailRow("Location / Area:", safeLocation, { valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 500;` }) : ""}
      ${booking.isRepeatClient ? renderEmailRow("Client Status:", "Repeat Client (10% Discount Applied)", {
    valueStyle: `color: ${EMAIL_COLORS.success}; font-weight: 600;`
  }) : ""}
    `)}
  `);
}
function formatStayDetailsHtml(booking) {
  const petTypeLabel = escapeHtml(formatPetTypeLabel(booking));
  const durationStr = escapeHtml(formatBookingDuration(booking));
  return wrapEmailCard(`
    ${renderEmailCardTitle("Stay &amp; Care Details")}
    ${renderEmailTable(`
      ${formatStayDatesHtml(booking.startDate, booking.endDate)}
      ${renderEmailRow("Duration:", durationStr, { valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 600;` })}
      ${renderEmailRow("Pets:", petTypeLabel, { valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 600;` })}
    `)}
  `);
}
function formatNotesHtml(notes) {
  if (!notes || !notes.trim()) {
    return "";
  }
  return wrapEmailCard(`
    ${renderEmailCardTitle("Notes")}
    ${renderEmailCallout(
    `<p style="margin: 0; font-size: 14px; color: ${EMAIL_COLORS.body}; line-height: 1.6; white-space: pre-wrap; font-style: italic;">"${escapeHtml(notes.trim())}"</p>`
  )}
  `);
}
function formatPricingBreakdownHtml(p, booking, extraStyle = "margin-bottom: 16px;") {
  const total = toFiniteNumber(p?.total);
  if (!p || total === void 0) {
    return "";
  }
  const baseRate = toFiniteNumber(p.baseRate);
  const petSurcharge = toFiniteNumber(p.petSurcharge) ?? 0;
  const seniorSurcharge = toFiniteNumber(p.seniorSurcharge) ?? 0;
  const medsSurcharge = toFiniteNumber(p.medsSurcharge) ?? 0;
  const gardenSurcharge = toFiniteNumber(p.gardenSurcharge) ?? 0;
  const durationDiscount = toFiniteNumber(p.durationDiscount) ?? 0;
  const rawRepeatDiscount = toFiniteNumber(p.repeatClientDiscount) ?? 0;
  const perDay = toFiniteNumber(p.perDay);
  const isRepeat = Boolean(booking?.isRepeatClient || rawRepeatDiscount > 0);
  const repeatDiscount = rawRepeatDiscount > 0 ? rawRepeatDiscount : isRepeat && baseRate ? Math.round(
    ((baseRate || 0) + petSurcharge + seniorSurcharge + medsSurcharge + gardenSurcharge) * 0.1
  ) : 0;
  return wrapEmailCard(`
    ${renderEmailCardTitle("Estimated Pricing Breakdown")}
    ${renderEmailTable(
    `
      ${baseRate !== void 0 ? renderPricingRow("Base Rate:", `$${baseRate}`) : ""}
      ${petSurcharge > 0 ? renderPricingRow("Additional Pets Surcharge:", `+$${petSurcharge}`) : ""}
      ${seniorSurcharge > 0 ? renderPricingRow("High-Energy / Senior Care:", `+$${seniorSurcharge}`) : ""}
      ${medsSurcharge > 0 ? renderPricingRow("Specialized Medical Care:", `+$${medsSurcharge}`) : ""}
      ${gardenSurcharge > 0 ? renderPricingRow("Garden / Plant Care:", `+$${gardenSurcharge}`) : ""}
      ${durationDiscount > 0 ? renderPricingRow("Long-Stay Savings:", `-$${durationDiscount}`, {
      color: EMAIL_COLORS.success,
      labelColor: EMAIL_COLORS.success
    }) : ""}
      ${isRepeat ? renderPricingRow(
      "Repeat Client (10% Off):",
      `-${repeatDiscount > 0 ? `$${repeatDiscount}` : "10% Off"}`,
      {
        color: EMAIL_COLORS.success,
        labelColor: EMAIL_COLORS.success,
        labelWeight: 500,
        valueWeight: 600
      }
    ) : ""}
      <tr style="font-size: 15px;">
        <td style="padding: 10px 0 4px 0; border-top: 1px solid ${EMAIL_COLORS.borderDivider}; color: ${EMAIL_COLORS.ink}; font-weight: 700;">Total Estimated Cost:</td>
        <td style="padding: 10px 0 4px 0; border-top: 1px solid ${EMAIL_COLORS.borderDivider}; color: ${EMAIL_COLORS.brandGold}; text-align: right; font-weight: 700; font-size: 18px;">$${total}</td>
      </tr>
      ${perDay !== void 0 ? `
      <tr>
        <td style="padding: 4px 0 4px 0; font-size: 13px;" colspan="2">
          <span style="color: ${EMAIL_COLORS.muted};">Average daily rate:</span> <span style="color: ${EMAIL_COLORS.success}; font-weight: 700;">~$${perDay.toFixed(2)} / night</span>
        </td>
      </tr>` : ""}
    `,
    "1.6"
  )}
    <div style="background-color: ${EMAIL_COLORS.bgNotice}; border: 1px solid ${EMAIL_COLORS.borderNotice}; border-radius: 6px; padding: 10px 14px; margin-top: 14px; font-size: 12px; color: ${EMAIL_COLORS.mutedDark}; line-height: 1.5;">
      <strong style="color: ${EMAIL_COLORS.noticeText};">\u{1F4CC} ${escapeHtml(ESTIMATE_POLICY.label)}</strong> ${escapeHtml(ESTIMATE_POLICY.confirmationText)}
    </div>
  `, extraStyle);
}
function formatReferralPerkHtml() {
  return `
    <div style="background-color: ${EMAIL_COLORS.bgPerk}; border: 1px dashed ${EMAIL_COLORS.brandGoldBorder}; border-radius: 8px; padding: 14px 18px; margin: 0 0 16px 0; text-align: left;">
      <div style="margin-bottom: 6px;">
        <span style="display: inline-block; background-color: ${EMAIL_COLORS.bgPerkBadge}; color: ${EMAIL_COLORS.brandGoldDark}; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; padding: 2px 8px; border-radius: 4px;">${escapeHtml(REFERRAL_PERK.badge)}</span>
      </div>
      <div style="font-weight: 700; font-size: 14px; color: ${EMAIL_COLORS.inkWarm}; margin-bottom: 6px; line-height: 1.35;">
        \u{1F381} ${escapeHtml(REFERRAL_PERK.title)}
      </div>
      <p style="margin: 0 0 6px 0; font-size: 13px; color: ${EMAIL_COLORS.bodyWarm}; line-height: 1.5;">
        ${escapeHtml(REFERRAL_PERK.description)}
      </p>
      <div style="font-size: 11px; color: ${EMAIL_COLORS.brandGoldMuted}; font-style: italic;">
        ${escapeHtml(REFERRAL_PERK.disclaimer)}
      </div>
    </div>
  `;
}
function generateBookingEmailHtml(booking) {
  const durationStr = escapeHtml(formatBookingDuration(booking));
  const startLabel = booking.startDate ? escapeHtml(formatHumanDate(booking.startDate)) : "selected dates";
  const endLabel = booking.endDate ? escapeHtml(formatHumanDate(booking.endDate)) : "selected end date";
  const safeServiceName = escapeHtml(SERVICE_NAME);
  return wrapEmailShell(`
    ${renderEmailHeader({
    title: "New Booking Request",
    subtitle: safeServiceName
  })}

    ${wrapEmailCard(`
      <p style="margin: 0; font-size: 15px; color: ${EMAIL_COLORS.ink}; line-height: 1.5;">
        You received a new booking request for <strong>${startLabel}</strong> to <strong>${endLabel}</strong> (${durationStr}).
      </p>
    `)}

    ${formatReferralPerkHtml()}
    ${formatStayDetailsHtml(booking)}
    ${formatClientDetailsHtml(booking)}
    ${formatNotesHtml(booking.notes)}
    ${formatPricingBreakdownHtml(booking.pricing, booking, "")}

    ${renderEmailFooter(`<p style="margin: 0;">${safeServiceName}</p>`)}
    ${renderEmailHiddenRef(booking.id ? escapeHtml(booking.id) : void 0)}
  `);
}
function generateBookingConfirmationEmailHtml(booking) {
  const durationStr = escapeHtml(formatBookingDuration(booking));
  const clientFirstName = escapeHtml(
    booking.name ? booking.name.trim().split(/\s+/)[0] || "there" : "there"
  );
  const startLabel = booking.startDate ? escapeHtml(formatHumanDate(booking.startDate)) : "your selected dates";
  const endLabel = booking.endDate ? escapeHtml(formatHumanDate(booking.endDate)) : "selected end date";
  const safeServiceName = escapeHtml(SERVICE_NAME);
  return wrapEmailShell(`
    ${renderEmailHeader({
    title: "Thank You for Your Request!",
    subtitle: safeServiceName
  })}

    ${wrapEmailCard(
    `
      <h3 style="margin: 0 0 12px 0; color: ${EMAIL_COLORS.ink}; font-size: 18px; font-weight: 600;">Hi ${clientFirstName},</h3>
      <p style="margin: 0 0 14px 0; font-size: 15px; color: ${EMAIL_COLORS.body}; line-height: 1.6;">
        Thank you for reaching out! I've received your booking request for <strong>${startLabel}</strong> to <strong>${endLabel}</strong> (${durationStr}). I look forward to connecting with you and caring for your home and pets!
      </p>
      ${renderEmailCallout(
      `<p style="margin: 0; font-size: 14px; color: ${EMAIL_COLORS.ink}; font-weight: 500; line-height: 1.5;">
          \u{1F552} <strong>What happens next:</strong> I will review your trip details and reach out to you directly <strong>within 24 hours</strong> to connect and coordinate next steps.
        </p>`,
      "margin-top: 14px;"
    )}
    `,
    "padding: 24px; margin-bottom: 16px;"
  )}

    ${formatReferralPerkHtml()}
    ${formatStayDetailsHtml(booking)}
    ${formatClientDetailsHtml(booking)}
    ${formatNotesHtml(booking.notes)}
    ${formatPricingBreakdownHtml(booking.pricing, booking)}

    ${wrapEmailCard(
    `
      <div style="font-size: 15px; color: ${EMAIL_COLORS.body}; line-height: 1.6; margin-bottom: 14px;">
        Warm regards,<br>
        <strong style="color: ${EMAIL_COLORS.ink}; font-size: 16px; display: inline-block; margin-top: 4px;">Yulia</strong>
      </div>
      <div style="border-top: 1px solid ${EMAIL_COLORS.borderDivider}; padding-top: 14px; font-size: 13px; color: ${EMAIL_COLORS.mutedDark}; line-height: 1.5;">
        \u{1F4AC} <strong>Questions or updates?</strong> Reply directly to this email or contact me at ${renderEmailLink(`mailto:${CONTACT_EMAIL}`, CONTACT_EMAIL, EMAIL_COLORS.brandGold, 600)} anytime.
      </div>
    `,
    "padding: 22px 24px; text-align: left;"
  )}

    ${renderEmailFooter(`<p style="margin: 0;">${safeServiceName}</p>`)}
    ${renderEmailHiddenRef(booking.id ? escapeHtml(booking.id) : void 0)}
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
function clampPetCount(val) {
  const num = Number(val);
  return Number.isFinite(num) ? Math.max(0, Math.min(4, Math.floor(num))) : 0;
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
async function processBookingSubmission({
  rawBody,
  clientIp,
  emailConfig,
  allowLocalSaveFallback = false,
  onPersistLocal
}) {
  const prep = prepareSubmission({
    rawBody,
    clientIp,
    keyPrefix: "booking",
    logLabel: "Booking",
    rateLimitMessage: "Too many booking requests from this network. Please wait a few minutes and try again.",
    invalidPayloadMessage: "Invalid booking data received.",
    honeypotBody: {
      message: "Booking request received.",
      sitterEmailSent: false,
      clientConfirmationSent: false
    }
  });
  if ("response" in prep) return prep.response;
  const booking = prep.data;
  const trimmedName = typeof booking.name === "string" ? booking.name.slice(0, 150).trim() : "";
  const trimmedEmail = typeof booking.email === "string" ? booking.email.slice(0, 150).trim() : "";
  if (!trimmedName) {
    return errorResponse(400, "Please provide your name before submitting.");
  }
  if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
    return errorResponse(400, "Please provide a valid email address so I can follow up with you.");
  }
  const startDate = typeof booking.startDate === "string" ? booking.startDate.trim() : "";
  const endDate = typeof booking.endDate === "string" ? booking.endDate.trim() : "";
  if (!isValidDateStr(startDate) || !isValidDateStr(endDate)) {
    return errorResponse(400, "Please select valid start and end travel dates.");
  }
  if (endDate <= startDate) {
    return errorResponse(400, "Please select an end date after your start date.");
  }
  const duration = getDatesDiff(startDate, endDate);
  const dogCount = clampPetCount(booking.dogCount);
  const catCount = clampPetCount(booking.catCount);
  const otherCount = clampPetCount(booking.otherCount);
  const totalPets = dogCount + catCount + otherCount;
  if (totalPets > 4) {
    return errorResponse(400, "Please select up to 4 pets total.");
  }
  const derivedPetType = dogCount > 0 && catCount > 0 || dogCount > 0 && otherCount > 0 || catCount > 0 && otherCount > 0 ? "mixed" : dogCount > 0 ? "dog" : catCount > 0 ? "cat" : otherCount > 0 ? "other" : "none";
  const hasSeniorPets = Boolean(booking.hasSeniorPets);
  const hasMedications = Boolean(booking.hasMedications);
  const largeGarden = Boolean(booking.largeGarden);
  const isRepeatClient = Boolean(booking.isRepeatClient);
  const bookingId = randomBytes(4).toString("hex");
  const sanitizedBooking = {
    id: bookingId,
    startDate,
    endDate,
    duration,
    name: trimmedName,
    email: trimmedEmail,
    phone: typeof booking.phone === "string" ? booking.phone.slice(0, 50).trim() : "",
    location: typeof booking.location === "string" ? booking.location.slice(0, 150).trim() : "",
    dogCount,
    catCount,
    otherCount,
    petCount: totalPets,
    petType: derivedPetType,
    hasSeniorPets,
    hasMedications,
    largeGarden,
    isRepeatClient,
    notes: typeof booking.notes === "string" ? booking.notes.slice(0, 3e3).trim() : "",
    pricing: calculateBookingPricing({
      duration,
      dogCount,
      catCount,
      otherCount,
      hasSeniorPets,
      hasMedications,
      largeGarden,
      isRepeatClient
    })
  };
  console.log("[Booking] Processing booking request:", { startDate, endDate, duration });
  const savedLocally = onPersistLocal ? await onPersistLocal(bookingId, sanitizedBooking) : false;
  const { apiKey, recipient, sender } = emailConfig;
  const emailConfigured = Boolean(apiKey && recipient && sender);
  const deliveryErrorMessage = `Unable to deliver your booking request right now. Please try again or email ${CONTACT_EMAIL2} directly.`;
  let sitterData = null;
  let sitterEmailSent = false;
  let clientConfirmationSent = false;
  let clientDeliveryNote;
  if (emailConfigured) {
    try {
      const resend = new Resend(apiKey);
      const { data, error: sitterError } = await resend.emails.send({
        from: sender,
        to: recipient,
        subject: sanitizeHeaderText(
          `New Sit Request from ${sanitizedBooking.name}${sanitizedBooking.location ? ` (${sanitizedBooking.location})` : ""}`
        ),
        html: generateBookingEmailHtml(sanitizedBooking),
        replyTo: sanitizeHeaderText(sanitizedBooking.email || recipient)
      });
      if (sitterError) {
        console.error("Resend error delivering sitter notification:", sitterError);
        return errorResponse(502, deliveryErrorMessage);
      }
      sitterData = data;
      sitterEmailSent = true;
      console.log("Sitter notification email sent successfully via Resend:", sitterData);
      try {
        const clientFirstName = sanitizeHeaderText(
          sanitizedBooking.name.trim().split(/\s+/)[0] || ""
        );
        const clientSubject = sanitizeHeaderText(
          sanitizedBooking.startDate ? `Thank You for Your Request${clientFirstName ? `, ${clientFirstName}` : ""}! (${formatHumanDate(sanitizedBooking.startDate)})` : `Thank You for Your Request${clientFirstName ? `, ${clientFirstName}` : ""}!`
        );
        const { data: clientData, error: clientError } = await resend.emails.send({
          from: sender,
          to: sanitizedBooking.email,
          subject: clientSubject,
          html: generateBookingConfirmationEmailHtml(sanitizedBooking),
          replyTo: sanitizeHeaderText(recipient)
        });
        if (clientError) {
          console.warn("Resend client confirmation notice:", clientError);
          clientDeliveryNote = clientError.message;
        } else {
          console.log("Client confirmation email sent successfully:", clientData);
          clientConfirmationSent = true;
        }
      } catch (clientEmailErr) {
        console.error("Failed to send confirmation email to client:", clientEmailErr);
      }
    } catch (error) {
      console.error("[Booking] Resend dispatch exception:", error);
      return errorResponse(502, deliveryErrorMessage);
    }
  } else {
    const missingResp = checkMissingEmailConfig({
      logLabel: "Booking",
      allowLocalSaveFallback,
      savedLocally,
      unavailableMessage: `Booking email delivery is currently unavailable. Please email ${CONTACT_EMAIL2} directly.`,
      saveFailedMessage: `Could not save your booking request. Please try again or email ${CONTACT_EMAIL2} directly.`
    });
    if (missingResp) return missingResp;
  }
  return {
    status: 200,
    body: {
      success: true,
      message: sitterEmailSent ? "Booking request captured and notification sent." : "Booking request saved locally (email notifications not configured).",
      bookingId,
      emailConfigured,
      sitterEmailSent,
      resendData: sitterData,
      clientConfirmationSent,
      clientDeliveryNote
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

// api-src/submit-booking.ts
var submit_booking_default = createVercelSubmissionHandler({
  routePath: "/api/submit-booking",
  errorMessage: "Unable to deliver your booking request right now.",
  process: processBookingSubmission
});
export {
  submit_booking_default as default
};
