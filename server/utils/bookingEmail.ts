import type { BookingRequest, PricingBreakdown } from '../../src/types.ts';
import { escapeHtml, sanitizeTelHref, toFiniteNumber } from './htmlEscape.ts';

export type { BookingRequest, PricingBreakdown };

export function formatHumanDate(dateStr?: string): string {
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

export function formatPetTypeLabel(booking: BookingRequest): string {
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

export function formatStayDatesHtml(startDate?: string, endDate?: string): string {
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

export function formatClientDetailsHtml(booking: BookingRequest): string {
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

export function formatBookingDuration(booking: BookingRequest): string {
  const nightsNum = toFiniteNumber(booking.duration);
  if (!nightsNum || nightsNum <= 0) {
    return 'Not specified';
  }
  const nights = Math.floor(nightsNum);
  return `${nights} ${nights === 1 ? 'night' : 'nights'}`;
}

export function formatStayDetailsHtml(booking: BookingRequest): string {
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

export function formatNotesHtml(notes?: string): string {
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

export function formatPricingBreakdownHtml(
  p?: Partial<PricingBreakdown>,
  booking?: BookingRequest,
): string {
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

export function formatReferralPerkHtml(): string {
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

export function generateBookingEmailHtml(booking: BookingRequest): string {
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

export function generateBookingConfirmationEmailHtml(booking: BookingRequest): string {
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
