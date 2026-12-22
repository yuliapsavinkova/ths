import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Resend } from 'resend';

interface PricingBreakdown {
  baseRate: number;
  petSurcharge: number;
  petSurchargePerNight: number;
  seniorSurcharge: number;
  medsSurcharge: number;
  gardenSurcharge: number;
  durationDiscount: number;
  homeOnlyDiscount: number;
  repeatClientDiscount: number;
  total: number;
  perDay: number;
}

interface BookingRequest {
  id?: string;
  startDate?: string;
  endDate?: string;
  duration?: number;
  petType?: string;
  petCount?: number;
  dogCount?: number;
  catCount?: number;
  otherCount?: number;
  seniorCare?: boolean;
  medication?: boolean;
  gardenCare?: boolean;
  hasSeniorPets?: boolean;
  hasMedications?: boolean;
  largeGarden?: boolean;
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  isRepeatClient?: boolean;
  notes?: string;
  status?: 'pending' | 'confirmed' | 'rejected' | 'completed';
  createdAt?: string;
  pricing?: PricingBreakdown;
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

function sanitizeTelHref(phone: unknown): string {
  if (phone === null || phone === undefined) return '';
  return String(phone)
    .replace(/[^+\d().\-\s]/g, '')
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

// Keep in sync with src/utils/calendarUtils.ts (getDatesDiff) and src/utils/pricingUtils.ts (calculateBookingPricing).
const BASE_PRICE_BY_NIGHT: Record<number, number> = {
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
  30: 999,
};

const RATE_PER_NIGHT_AFTER_30 = BASE_PRICE_BY_NIGHT[30] / 30;

function getDatesDiff(startStr: string, endStr: string): number {
  if (!startStr || !endStr) return 1;
  const [sY, sM, sD] = startStr.split('-').map(Number);
  const [eY, eM, eD] = endStr.split('-').map(Number);
  if (isNaN(sY) || isNaN(eY)) return 1;
  const sUtc = Date.UTC(sY, sM - 1, sD);
  const eUtc = Date.UTC(eY, eM - 1, eD);
  const diff = Math.round((eUtc - sUtc) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
}

function clampCount(val: unknown): number {
  return Number.isFinite(Number(val)) ? Math.max(0, Math.min(4, Math.floor(Number(val)))) : 0;
}

function calculateBookingPricing(params: {
  duration: number;
  dogCount: number;
  catCount: number;
  otherCount: number;
  hasSeniorPets?: boolean;
  hasMedications?: boolean;
  largeGarden?: boolean;
  isRepeatClient?: boolean;
}): PricingBreakdown {
  const safeDuration = Math.max(1, params.duration);
  const baseRate =
    safeDuration <= 30
      ? (BASE_PRICE_BY_NIGHT[safeDuration] ?? 99)
      : BASE_PRICE_BY_NIGHT[30] + Math.round((safeDuration - 30) * RATE_PER_NIGHT_AFTER_30);

  let chargeableDogs = Math.max(0, params.dogCount);
  let chargeableCats = Math.max(0, params.catCount);
  let chargeableOthers = Math.max(0, params.otherCount);

  if (chargeableDogs > 0) {
    chargeableDogs -= 1;
  } else if (chargeableCats > 0) {
    chargeableCats -= 1;
  } else if (chargeableOthers > 0) {
    chargeableOthers -= 1;
  }

  const petDailyRate = chargeableDogs * 10 + chargeableCats * 5 + chargeableOthers * 5;
  const petSurcharge = Math.round(petDailyRate * safeDuration);

  const seniorSurcharge = params.hasSeniorPets ? Math.round(2.5 * safeDuration) : 0;
  const medsSurcharge = params.hasMedications ? Math.round(2.5 * safeDuration) : 0;
  const gardenSurcharge = params.largeGarden ? Math.round(2.5 * safeDuration) : 0;

  const subtotalItems = baseRate + petSurcharge + seniorSurcharge + medsSurcharge + gardenSurcharge;
  const durationDiscount = 0;
  const homeOnlyDiscount = 0;
  const repeatClientDiscount = params.isRepeatClient ? Math.round(subtotalItems * 0.1) : 0;
  const total = Math.max(
    0,
    subtotalItems - durationDiscount - homeOnlyDiscount - repeatClientDiscount,
  );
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
    perDay,
  };
}

function formatHumanDate(dateStr?: string): string {
  if (!dateStr) return '';
  try {
    const [yearStr, monthStr, dayStr] = dateStr.split('-');
    const year = parseInt(yearStr, 10);
    const monthIndex = parseInt(monthStr, 10) - 1;
    const day = parseInt(dayStr, 10);
    if (!Number.isFinite(year) || !Number.isFinite(monthIndex) || !Number.isFinite(day)) {
      return escapeHtml(dateStr);
    }
    const date = new Date(Date.UTC(year, monthIndex, day));
    if (Number.isNaN(date.getTime())) {
      return escapeHtml(dateStr);
    }
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return escapeHtml(dateStr);
  }
}

function formatPetTypeLabel(booking: BookingRequest): string {
  if (
    booking.dogCount !== undefined ||
    booking.catCount !== undefined ||
    booking.otherCount !== undefined
  ) {
    const dogs = Math.max(0, Math.floor(toFiniteNumber(booking.dogCount) ?? 0));
    const cats = Math.max(0, Math.floor(toFiniteNumber(booking.catCount) ?? 0));
    const others = Math.max(0, Math.floor(toFiniteNumber(booking.otherCount) ?? 0));
    const parts: string[] = [];
    if (dogs > 0) {
      parts.push(`${dogs} ${dogs === 1 ? 'Dog' : 'Dogs'}`);
    }
    if (cats > 0) {
      parts.push(`${cats} ${cats === 1 ? 'Cat' : 'Cats'}`);
    }
    if (others > 0) {
      parts.push(`${others} ${others === 1 ? 'Other' : 'Others'}`);
    }
    if (parts.length > 0) {
      return parts.join(', ');
    }
    return 'No Pets';
  }

  const petCount = Math.max(0, Math.floor(toFiniteNumber(booking.petCount) ?? 0));
  if (booking.petType === 'none' || petCount <= 0) return 'No Pets';
  if (booking.petType === 'dog') return `${petCount} ${petCount === 1 ? 'Dog' : 'Dogs'}`;
  if (booking.petType === 'cat') return `${petCount} ${petCount === 1 ? 'Cat' : 'Cats'}`;
  if (booking.petType === 'other') return `${petCount} ${petCount === 1 ? 'Other' : 'Others'}`;
  if (booking.petType === 'mixed') return `${petCount} Mixed Pets`;

  return `${petCount} Pets`;
}

function formatStayDatesHtml(startDate?: string, endDate?: string): string {
  const startHuman = startDate ? escapeHtml(formatHumanDate(startDate)) : '';
  const endHuman = endDate ? escapeHtml(formatHumanDate(endDate)) : '';

  return `
    <tr>
      <td style="padding: 6px 0; color: #666666; width: 140px; font-weight: 500;">Start Date:</td>
      <td style="padding: 6px 0; color: #1a1a1a; font-weight: 600;">
        ${startDate ? `<span style="color: #1a1a1a;">${startHuman}</span>` : 'Not specified'}
      </td>
    </tr>
    <tr>
      <td style="padding: 6px 0; color: #666666; font-weight: 500;">End Date:</td>
      <td style="padding: 6px 0; color: #1a1a1a; font-weight: 600;">
        ${endDate ? `<span style="color: #1a1a1a;">${endHuman}</span>` : 'Not specified'}
      </td>
    </tr>
  `;
}

function formatClientDetailsHtml(booking: BookingRequest): string {
  const safeName = escapeHtml(booking.name || '');
  const safeEmail = escapeHtml((booking.email || '').trim());
  const safePhone = escapeHtml((booking.phone || '').trim());
  const safeTelHref = sanitizeTelHref(booking.phone);
  const safeLocation = escapeHtml(booking.location || '');

  return `
    <div style="background-color: #ffffff; padding: 20px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #eef0f2; margin-bottom: 16px;">
      <h3 style="margin-top: 0; color: #1a1a1a; font-size: 16px; font-weight: 600; border-bottom: 1px solid #f0f2f5; padding-bottom: 10px; margin-bottom: 14px;">
        Contact Details
      </h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px; line-height: 1.5;">
        <tr>
          <td style="padding: 6px 0; color: #666666; width: 140px; font-weight: 500;">Name:</td>
          <td style="padding: 6px 0; color: #1a1a1a; font-weight: 600;">${safeName}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #666666; font-weight: 500;">Email:</td>
          <td style="padding: 6px 0; color: #1a1a1a;">
            ${safeEmail ? `<a href="mailto:${safeEmail}" style="color: #b08c40; text-decoration: none; font-weight: 500;">${safeEmail}</a>` : ''}
          </td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #666666; font-weight: 500;">Phone:</td>
          <td style="padding: 6px 0; color: #1a1a1a;">
            ${
              safePhone
                ? safeTelHref
                  ? `<a href="tel:${escapeHtml(safeTelHref)}" style="color: #1a1a1a; text-decoration: none;">${safePhone}</a>`
                  : safePhone
                : ''
            }
          </td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #666666; font-weight: 500;">Location / Area:</td>
          <td style="padding: 6px 0; color: #1a1a1a; font-weight: 500;">${safeLocation}</td>
        </tr>
        ${
          booking.isRepeatClient
            ? `
        <tr>
          <td style="padding: 6px 0; color: #666666; font-weight: 500;">Client Status:</td>
          <td style="padding: 6px 0; color: #2e7d32; font-weight: 600;">Repeat Client (10% Discount Applied)</td>
        </tr>`
            : ''
        }
      </table>
    </div>
  `;
}

function formatBookingDuration(booking: BookingRequest): string {
  const nightsNum = toFiniteNumber(booking.duration);
  if (!nightsNum || nightsNum <= 0) {
    return 'Not specified';
  }
  const nights = Math.floor(nightsNum);
  return `${nights} ${nights === 1 ? 'night' : 'nights'}`;
}

function formatStayDetailsHtml(booking: BookingRequest): string {
  const petTypeLabel = escapeHtml(formatPetTypeLabel(booking));
  const durationStr = escapeHtml(formatBookingDuration(booking));

  return `
    <div style="background-color: #ffffff; padding: 20px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #eef0f2; margin-bottom: 16px;">
      <h3 style="margin-top: 0; color: #1a1a1a; font-size: 16px; font-weight: 600; border-bottom: 1px solid #f0f2f5; padding-bottom: 10px; margin-bottom: 14px;">Stay &amp; Care Details</h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px; line-height: 1.5;">
        ${formatStayDatesHtml(booking.startDate, booking.endDate)}
        <tr>
          <td style="padding: 6px 0; color: #666666; font-weight: 500;">Duration:</td>
          <td style="padding: 6px 0; color: #1a1a1a; font-weight: 600;">${durationStr}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #666666; font-weight: 500;">Pets:</td>
          <td style="padding: 6px 0; color: #1a1a1a; font-weight: 600;">${petTypeLabel}</td>
        </tr>
      </table>
    </div>
  `;
}

function formatNotesHtml(notes?: string): string {
  if (!notes || !notes.trim()) {
    return '';
  }

  return `
    <div style="background-color: #ffffff; padding: 20px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #eef0f2; margin-bottom: 16px;">
      <h3 style="margin-top: 0; color: #1a1a1a; font-size: 16px; font-weight: 600; border-bottom: 1px solid #f0f2f5; padding-bottom: 10px; margin-bottom: 12px;">
        Notes
      </h3>
      <p style="margin: 0; font-size: 14px; color: #333333; line-height: 1.6; white-space: pre-wrap; font-style: italic; background-color: #fcfaf7; padding: 12px 14px; border-radius: 8px; border-left: 3px solid #b08c40;">
        "${escapeHtml(notes.trim())}"
      </p>
    </div>
  `;
}

function formatPricingBreakdownHtml(p?: Partial<PricingBreakdown>, booking?: BookingRequest): string {
  const total = toFiniteNumber(p?.total);
  if (!p || total === undefined) {
    return '';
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
  const repeatDiscount =
    rawRepeatDiscount > 0
      ? rawRepeatDiscount
      : isRepeat && baseRate
        ? Math.round(
            ((baseRate || 0) + petSurcharge + seniorSurcharge + medsSurcharge + gardenSurcharge) *
              0.1,
          )
        : 0;

  return `
    <div style="background-color: #ffffff; padding: 20px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #eef0f2; margin-bottom: 16px;">
      <h3 style="margin-top: 0; color: #1a1a1a; font-size: 16px; font-weight: 600; border-bottom: 1px solid #f0f2f5; padding-bottom: 10px; margin-bottom: 14px;">Estimated Pricing Breakdown</h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px; line-height: 1.6;">
        ${
          baseRate !== undefined
            ? `
        <tr>
          <td style="padding: 4px 0; color: #666666;">Base Rate:</td>
          <td style="padding: 4px 0; color: #1a1a1a; text-align: right; font-weight: 500;">$${baseRate}</td>
        </tr>`
            : ''
        }
        ${
          petSurcharge > 0
            ? `
        <tr>
          <td style="padding: 4px 0; color: #666666;">Additional Pets Surcharge:</td>
          <td style="padding: 4px 0; color: #1a1a1a; text-align: right; font-weight: 500;">+$${petSurcharge}</td>
        </tr>`
            : ''
        }
        ${
          seniorSurcharge > 0
            ? `
        <tr>
          <td style="padding: 4px 0; color: #666666;">High-Energy / Senior Care:</td>
          <td style="padding: 4px 0; color: #1a1a1a; text-align: right; font-weight: 500;">+$${seniorSurcharge}</td>
        </tr>`
            : ''
        }
        ${
          medsSurcharge > 0
            ? `
        <tr>
          <td style="padding: 4px 0; color: #666666;">Specialized Medical Care:</td>
          <td style="padding: 4px 0; color: #1a1a1a; text-align: right; font-weight: 500;">+$${medsSurcharge}</td>
        </tr>`
            : ''
        }
        ${
          gardenSurcharge > 0
            ? `
        <tr>
          <td style="padding: 4px 0; color: #666666;">Garden / Plant Care:</td>
          <td style="padding: 4px 0; color: #1a1a1a; text-align: right; font-weight: 500;">+$${gardenSurcharge}</td>
        </tr>`
            : ''
        }
        ${
          durationDiscount > 0
            ? `
        <tr>
          <td style="padding: 4px 0; color: #2e7d32;">Long-Stay Savings:</td>
          <td style="padding: 4px 0; color: #2e7d32; text-align: right; font-weight: 500;">-$${durationDiscount}</td>
        </tr>`
            : ''
        }
        ${
          isRepeat
            ? `
        <tr>
          <td style="padding: 4px 0; color: #2e7d32; font-weight: 500;">Repeat Client (10% Off):</td>
          <td style="padding: 4px 0; color: #2e7d32; text-align: right; font-weight: 600;">-${repeatDiscount > 0 ? `$${repeatDiscount}` : '10% Off'}</td>
        </tr>`
            : ''
        }
        <tr style="border-top: 1px solid #f0f2f5; font-size: 15px;">
          <td style="padding: 10px 0 4px 0; color: #1a1a1a; font-weight: 700;">Total Estimated Cost:</td>
          <td style="padding: 10px 0 4px 0; color: #b08c40; text-align: right; font-weight: 700; font-size: 18px;">$${total}</td>
        </tr>
        ${
          perDay !== undefined
            ? `
        <tr>
          <td style="padding: 4px 0 4px 0; font-size: 13px;" colspan="2">
            <span style="color: #666666;">Average daily rate:</span> <span style="color: #2e7d32; font-weight: 700;">~$${perDay.toFixed(2)} / night</span>
          </td>
        </tr>`
            : ''
        }
      </table>
      <div style="background-color: #f7f8fa; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 14px; margin-top: 14px; font-size: 12px; color: #555555; line-height: 1.5;">
        <strong style="color: #2d3748;">📌 Estimate only:</strong> Final rates and booking are confirmed during our intro call.
      </div>
    </div>
  `;
}

function formatReferralPerkHtml(): string {
  return `
    <div style="background-color: #faf7f2; border: 1px dashed #d4c5ad; border-radius: 8px; padding: 14px 18px; margin: 0 0 16px 0; text-align: left;">
      <div style="margin-bottom: 6px;">
        <span style="display: inline-block; background-color: #f2e9dc; color: #7d5b1d; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; padding: 2px 8px; border-radius: 4px;">Referral Perk</span>
      </div>
      <div style="font-weight: 700; font-size: 14px; color: #2d241e; margin-bottom: 6px; line-height: 1.35;">
        🎁 Recommend your friend or neighbor and your next sit is on me!
      </div>
      <p style="margin: 0 0 6px 0; font-size: 13px; color: #4a4439; line-height: 1.5;">
        Know someone who travels or needs a trusted house &amp; pet sitter? When you recommend a friend or neighbor and they complete a booked stay with me, your next sit is complimentary!
      </p>
      <div style="font-size: 11px; color: #8a7350; font-style: italic;">
        Subject to calendar availability.
      </div>
    </div>
  `;
}

function generateBookingEmailHtml(booking: BookingRequest): string {
  const durationStr = escapeHtml(formatBookingDuration(booking));
  const p = booking.pricing;
  const startLabel = booking.startDate ? escapeHtml(formatHumanDate(booking.startDate)) : 'selected dates';
  const endLabel = booking.endDate ? escapeHtml(formatHumanDate(booking.endDate)) : 'selected end date';

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 16px; background-color: #fafafa;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h2 style="color: #b08c40; margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -0.5px;">New Booking Request</h2>
        <p style="color: #666666; font-size: 14px; margin: 6px 0 0 0;">Yulia's House Sitting &amp; Pet Care Services</p>
      </div>

      <div style="background-color: #ffffff; padding: 18px 20px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #eef0f2; margin-bottom: 16px;">
        <p style="margin: 0; font-size: 15px; color: #1a1a1a; line-height: 1.5;">
          You received a new booking request for <strong>${startLabel}</strong> to <strong>${endLabel}</strong> (${durationStr}).
        </p>
      </div>

      ${formatReferralPerkHtml()}
      ${formatStayDetailsHtml(booking)}
      ${formatClientDetailsHtml(booking)}
      ${formatNotesHtml(booking.notes)}
      ${formatPricingBreakdownHtml(p, booking)}

      <div style="text-align: center; margin-top: 24px; font-size: 12px; color: #999999; line-height: 1.5;">
        <p style="margin: 0;">Yulia's House Sitting &amp; Pet Care Services</p>
      </div>
      <div style="display: none; max-height: 0px; overflow: hidden; font-size: 1px; line-height: 1px; color: #fafafa;">
        ${booking.id ? `Ref: ${escapeHtml(booking.id)}` : ''}
      </div>
    </div>
  `;
}

function generateBookingConfirmationEmailHtml(booking: BookingRequest): string {
  const durationStr = escapeHtml(formatBookingDuration(booking));
  const p = booking.pricing;
  const clientFirstName = escapeHtml(
    booking.name ? booking.name.trim().split(/\s+/)[0] || 'there' : 'there',
  );
  const startLabel = booking.startDate
    ? escapeHtml(formatHumanDate(booking.startDate))
    : 'your selected dates';
  const endLabel = booking.endDate
    ? escapeHtml(formatHumanDate(booking.endDate))
    : 'selected end date';

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 16px; background-color: #fafafa;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h2 style="color: #b08c40; margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -0.5px;">Thank You for Your Request!</h2>
        <p style="color: #666666; font-size: 14px; margin: 6px 0 0 0;">Yulia's House Sitting &amp; Pet Care Services</p>
      </div>

      <div style="background-color: #ffffff; padding: 24px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #eef0f2; margin-bottom: 16px;">
        <h3 style="margin-top: 0; color: #1a1a1a; font-size: 18px; font-weight: 600; margin-bottom: 12px;">Hi ${clientFirstName},</h3>
        <p style="margin: 0 0 14px 0; font-size: 15px; color: #333333; line-height: 1.6;">
          Thank you for reaching out! I've received your booking request for <strong>${startLabel}</strong> to <strong>${endLabel}</strong> (${durationStr}). I look forward to connecting with you and caring for your home and pets!
        </p>
        <div style="background-color: #fcfaf7; border-left: 3px solid #b08c40; padding: 12px 16px; border-radius: 4px; margin-top: 14px;">
          <p style="margin: 0; font-size: 14px; color: #1a1a1a; font-weight: 500; line-height: 1.5;">
            🕒 <strong>What happens next:</strong> I will review your trip details and reach out to you directly <strong>within 24 hours</strong> to connect and coordinate next steps.
          </p>
        </div>
      </div>

      ${formatReferralPerkHtml()}
      ${formatStayDetailsHtml(booking)}
      ${formatClientDetailsHtml(booking)}
      ${formatNotesHtml(booking.notes)}
      ${formatPricingBreakdownHtml(p, booking)}

      <div style="background-color: #ffffff; padding: 22px 24px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #eef0f2; margin-top: 16px; text-align: left;">
        <div style="font-size: 15px; color: #333333; line-height: 1.6; margin-bottom: 14px;">
          Warm regards,<br>
          <strong style="color: #1a1a1a; font-size: 16px; display: inline-block; margin-top: 4px;">Yulia</strong>
        </div>
        <div style="border-top: 1px solid #f0f2f5; padding-top: 14px; font-size: 13px; color: #555555; line-height: 1.5;">
          💬 <strong>Questions or updates?</strong> Reply directly to this email or contact me at <a href="mailto:sitterjourney@gmail.com" style="color: #b08c40; text-decoration: none; font-weight: 600;">sitterjourney@gmail.com</a> anytime.
        </div>
      </div>

      <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #999999; line-height: 1.5;">
        <p style="margin: 0;">Yulia's House Sitting &amp; Pet Care Services</p>
      </div>
      <div style="display: none; max-height: 0px; overflow: hidden; font-size: 1px; line-height: 1px; color: #fafafa;">
        ${booking.id ? `Ref: ${escapeHtml(booking.id)}` : ''}
      </div>
    </div>
  `;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Always handle CORS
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

  const rateLimit = checkVercelRateLimit(req, 'booking');
  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.retryAfterSeconds));
    return res.status(429).json({
      success: false,
      message: 'Too many booking requests from this network. Please wait a few minutes and try again.',
    });
  }

  try {
    let booking: BookingRequest = req.body;
    if (typeof booking === 'string') {
      try {
        booking = JSON.parse(booking);
      } catch (e) {
        console.error('Failed to parse string body:', e);
        return res.status(400).json({
          success: false,
          message: 'Invalid or missing JSON payload.',
        });
      }
    }

    if (!booking || typeof booking !== 'object' || Array.isArray(booking)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or missing JSON payload.',
      });
    }

    if (isHoneypotTriggered(booking as Record<string, unknown>)) {
      console.warn('[Booking] Filtered automated submission via honeypot.');
      return res.status(200).json({
        success: true,
        message: 'Booking request received.',
        spamFiltered: true,
        emailConfigured: true,
        sitterEmailSent: false,
        clientConfirmationSent: false,
      });
    }

    const trimmedName = typeof booking.name === 'string' ? booking.name.slice(0, 150).trim() : '';
    const trimmedEmail = typeof booking.email === 'string' ? booking.email.slice(0, 150).trim() : '';
    if (!trimmedName) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your name before submitting.',
      });
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address so I can follow up with you.',
      });
    }
    const startDate = typeof booking.startDate === 'string' ? booking.startDate.trim() : '';
    const endDate = typeof booking.endDate === 'string' ? booking.endDate.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      return res.status(400).json({
        success: false,
        message: 'Please select valid start and end travel dates.',
      });
    }

    booking.startDate = startDate;
    booking.endDate = endDate;
    booking.name = trimmedName;
    booking.email = trimmedEmail;
    booking.phone = typeof booking.phone === 'string' ? booking.phone.slice(0, 50).trim() : '';
    booking.location =
      typeof booking.location === 'string' ? booking.location.slice(0, 150).trim() : '';
    booking.notes = typeof booking.notes === 'string' ? booking.notes.slice(0, 3000).trim() : '';

    // Recalculate duration and pricing identically to server/routes/booking.ts
    const duration = getDatesDiff(startDate, endDate);
    const dogCount = clampCount(booking.dogCount);
    const catCount = clampCount(booking.catCount);
    const otherCount = clampCount(booking.otherCount);
    const hasSeniorPets = Boolean(booking.hasSeniorPets);
    const hasMedications = Boolean(booking.hasMedications);
    const largeGarden = Boolean(booking.largeGarden);
    const isRepeatClient = Boolean(booking.isRepeatClient);

    booking.duration = duration;
    booking.dogCount = dogCount;
    booking.catCount = catCount;
    booking.otherCount = otherCount;
    booking.petCount = dogCount + catCount + otherCount;
    booking.hasSeniorPets = hasSeniorPets;
    booking.hasMedications = hasMedications;
    booking.largeGarden = largeGarden;
    booking.isRepeatClient = isRepeatClient;
    booking.pricing = calculateBookingPricing({
      duration,
      dogCount,
      catCount,
      otherCount,
      hasSeniorPets,
      hasMedications,
      largeGarden,
      isRepeatClient,
    });

    const apiKey = process.env.RESEND_API_KEY;
    const recipient = process.env.SITTER_EMAIL_TO;
    const sender = process.env.SITTER_EMAIL_FROM;

    if (!apiKey || !recipient || !sender) {
      console.error(
        '[Booking] RESEND_API_KEY, SITTER_EMAIL_TO, or SITTER_EMAIL_FROM not configured.',
      );
      return res.status(503).json({
        success: false,
        message:
          'Booking email delivery is currently unavailable. Please email sitterjourney@gmail.com directly.',
      });
    }

    const resend = new Resend(apiKey);
    const emailHtml = generateBookingEmailHtml(booking);
    const sitterSubject = sanitizeHeaderText(
      `New Sit Request from ${booking.name} (${booking.location || 'Location'})`,
    );

    // 1. Send detailed notification alert to the sitter
    const { data, error } = await resend.emails.send({
      from: sender,
      to: recipient,
      subject: sitterSubject,
      html: emailHtml,
      replyTo: booking.email || recipient,
    });

    if (error) {
      console.error('Resend delivery error:', error);
      return res.status(502).json({
        success: false,
        message:
          'Unable to deliver your booking request right now. Please try again or email sitterjourney@gmail.com directly.',
      });
    }

    // 2. Send instant confirmation / thank you email to the client if email is provided
    let clientConfirmationSent = false;
    if (booking.email && typeof booking.email === 'string' && booking.email.includes('@')) {
      try {
        const clientEmailHtml = generateBookingConfirmationEmailHtml(booking);
        const clientFirstName = sanitizeHeaderText(
          booking.name ? booking.name.trim().split(/\s+/)[0] : '',
        );
        const clientSubject = sanitizeHeaderText(
          booking.startDate
            ? `Thank You for Your Request${clientFirstName ? `, ${clientFirstName}` : ''}! (${formatHumanDate(booking.startDate)})`
            : `Thank You for Your Request${clientFirstName ? `, ${clientFirstName}` : ''}!`,
        );

        const { error: clientError } = await resend.emails.send({
          from: sender,
          to: booking.email.trim(),
          subject: clientSubject,
          html: clientEmailHtml,
          replyTo: recipient,
        });
        if (!clientError) {
          clientConfirmationSent = true;
        } else {
          console.warn('Client confirmation email warning:', clientError);
        }
      } catch (clientEmailErr) {
        console.error('Failed to send confirmation email to client:', clientEmailErr);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Booking request captured and email alert sent successfully.',
      bookingId: Math.random().toString(36).substring(2, 9),
      emailConfigured: true,
      sitterEmailSent: true,
      resendData: data,
      clientConfirmationSent,
    });
  } catch (error: unknown) {
    console.error('Serverless function exception in /api/submit-booking:', error);
    return res.status(500).json({
      success: false,
      message:
        'Unable to deliver your booking request right now. Please try again or email sitterjourney@gmail.com directly.',
    });
  }
}
