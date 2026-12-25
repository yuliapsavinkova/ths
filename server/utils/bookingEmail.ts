import type { BookingRequest, PricingBreakdown } from '../../src/types.ts';
import { formatHumanDate } from '../../src/utils/calendarUtils.ts';
import { formatBookingDuration, formatPetTypeLabel } from '../../src/utils/formatUtils.ts';
import { getContactEmailAddress } from '../../src/utils/emailUtils.ts';
import { ESTIMATE_POLICY, REFERRAL_PERK, SERVICE_NAME } from '../../src/data/policies.ts';
import { escapeHtml, sanitizeTelHref, toFiniteNumber } from './htmlEscape.ts';
import {
  EMAIL_COLORS,
  renderEmailCallout,
  renderEmailCardTitle,
  renderEmailFooter,
  renderEmailHeader,
  renderEmailHiddenRef,
  renderEmailLink,
  renderEmailRow,
  renderEmailTable,
  wrapEmailCard,
  wrapEmailShell,
} from './emailLayout.ts';

export type { BookingRequest, PricingBreakdown };
export { formatHumanDate, formatBookingDuration, formatPetTypeLabel };

const CONTACT_EMAIL = getContactEmailAddress();

interface PricingRowOptions {
  color?: string;
  labelColor?: string;
  labelWeight?: number;
  valueWeight?: number;
}

function renderPricingRow(
  label: string,
  value: string,
  {
    color = EMAIL_COLORS.ink,
    labelColor = EMAIL_COLORS.muted,
    labelWeight = 400,
    valueWeight = 500,
  }: PricingRowOptions = {},
): string {
  return `
      <tr>
        <td style="padding: 4px 0; color: ${labelColor}; font-weight: ${labelWeight};">${label}</td>
        <td style="padding: 4px 0; color: ${color}; text-align: right; font-weight: ${valueWeight};">${value}</td>
      </tr>`;
}

export function formatStayDatesHtml(startDate?: string, endDate?: string): string {
  const startHuman = startDate ? escapeHtml(formatHumanDate(startDate)) : '';
  const endHuman = endDate ? escapeHtml(formatHumanDate(endDate)) : '';

  return (
    renderEmailRow('Start Date:', startDate ? startHuman : 'Not specified', {
      labelWidth: '140px',
      valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 600;`,
    }) +
    renderEmailRow('End Date:', endDate ? endHuman : 'Not specified', {
      valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 600;`,
    })
  );
}

export function formatClientDetailsHtml(booking: BookingRequest): string {
  const safeName = escapeHtml(booking.name || '');
  const safeEmail = escapeHtml((booking.email || '').trim());
  const safePhone = escapeHtml((booking.phone || '').trim());
  const safeTelHref = sanitizeTelHref(booking.phone);
  const safeLocation = escapeHtml(booking.location || '');

  const phoneHtml = safePhone
    ? safeTelHref
      ? renderEmailLink(`tel:${escapeHtml(safeTelHref)}`, safePhone, EMAIL_COLORS.ink, 400)
      : safePhone
    : '';
  const emailHtml = safeEmail ? renderEmailLink(`mailto:${safeEmail}`, safeEmail) : '';

  return wrapEmailCard(`
    ${renderEmailCardTitle('Contact Details')}
    ${renderEmailTable(`
      ${renderEmailRow('Name:', safeName, { labelWidth: '140px', valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 600;` })}
      ${emailHtml ? renderEmailRow('Email:', emailHtml) : ''}
      ${phoneHtml ? renderEmailRow('Phone:', phoneHtml) : ''}
      ${safeLocation ? renderEmailRow('Location / Area:', safeLocation, { valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 500;` }) : ''}
      ${
        booking.isRepeatClient
          ? renderEmailRow('Client Status:', 'Repeat Client (10% Discount Applied)', {
              valueStyle: `color: ${EMAIL_COLORS.success}; font-weight: 600;`,
            })
          : ''
      }
    `)}
  `);
}

export function formatStayDetailsHtml(booking: BookingRequest): string {
  const petTypeLabel = escapeHtml(formatPetTypeLabel(booking));
  const durationStr = escapeHtml(formatBookingDuration(booking));

  return wrapEmailCard(`
    ${renderEmailCardTitle('Stay &amp; Care Details')}
    ${renderEmailTable(`
      ${formatStayDatesHtml(booking.startDate, booking.endDate)}
      ${renderEmailRow('Duration:', durationStr, { valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 600;` })}
      ${renderEmailRow('Pets:', petTypeLabel, { valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 600;` })}
    `)}
  `);
}

export function formatNotesHtml(notes?: string): string {
  if (!notes || !notes.trim()) {
    return '';
  }

  return wrapEmailCard(`
    ${renderEmailCardTitle('Notes')}
    ${renderEmailCallout(
      `<p style="margin: 0; font-size: 14px; color: ${EMAIL_COLORS.body}; line-height: 1.6; white-space: pre-wrap; font-style: italic;">"${escapeHtml(notes.trim())}"</p>`,
    )}
  `);
}

export function formatPricingBreakdownHtml(
  p?: Partial<PricingBreakdown>,
  booking?: BookingRequest,
  extraStyle = 'margin-bottom: 16px;',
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

  return wrapEmailCard(`
    ${renderEmailCardTitle('Estimated Pricing Breakdown')}
    ${renderEmailTable(
      `
      ${baseRate !== undefined ? renderPricingRow('Base Rate:', `$${baseRate}`) : ''}
      ${petSurcharge > 0 ? renderPricingRow('Additional Pets Surcharge:', `+$${petSurcharge}`) : ''}
      ${seniorSurcharge > 0 ? renderPricingRow('High-Energy / Senior Care:', `+$${seniorSurcharge}`) : ''}
      ${medsSurcharge > 0 ? renderPricingRow('Specialized Medical Care:', `+$${medsSurcharge}`) : ''}
      ${gardenSurcharge > 0 ? renderPricingRow('Garden / Plant Care:', `+$${gardenSurcharge}`) : ''}
      ${
        durationDiscount > 0
          ? renderPricingRow('Long-Stay Savings:', `-$${durationDiscount}`, {
              color: EMAIL_COLORS.success,
              labelColor: EMAIL_COLORS.success,
            })
          : ''
      }
      ${
        isRepeat
          ? renderPricingRow(
              'Repeat Client (10% Off):',
              `-${repeatDiscount > 0 ? `$${repeatDiscount}` : '10% Off'}`,
              {
                color: EMAIL_COLORS.success,
                labelColor: EMAIL_COLORS.success,
                labelWeight: 500,
                valueWeight: 600,
              },
            )
          : ''
      }
      <tr style="font-size: 15px;">
        <td style="padding: 10px 0 4px 0; border-top: 1px solid ${EMAIL_COLORS.borderDivider}; color: ${EMAIL_COLORS.ink}; font-weight: 700;">Total Estimated Cost:</td>
        <td style="padding: 10px 0 4px 0; border-top: 1px solid ${EMAIL_COLORS.borderDivider}; color: ${EMAIL_COLORS.brandGold}; text-align: right; font-weight: 700; font-size: 18px;">$${total}</td>
      </tr>
      ${
        perDay !== undefined
          ? `
      <tr>
        <td style="padding: 4px 0 4px 0; font-size: 13px;" colspan="2">
          <span style="color: ${EMAIL_COLORS.muted};">Average daily rate:</span> <span style="color: ${EMAIL_COLORS.success}; font-weight: 700;">~$${perDay.toFixed(2)} / night</span>
        </td>
      </tr>`
          : ''
      }
    `,
      '1.6',
    )}
    <div style="background-color: ${EMAIL_COLORS.bgNotice}; border: 1px solid ${EMAIL_COLORS.borderNotice}; border-radius: 6px; padding: 10px 14px; margin-top: 14px; font-size: 12px; color: ${EMAIL_COLORS.mutedDark}; line-height: 1.5;">
      <strong style="color: ${EMAIL_COLORS.noticeText};">📌 ${escapeHtml(ESTIMATE_POLICY.label)}</strong> ${escapeHtml(ESTIMATE_POLICY.confirmationText)}
    </div>
  `, extraStyle);
}

export function formatReferralPerkHtml(): string {
  return `
    <div style="background-color: ${EMAIL_COLORS.bgPerk}; border: 1px dashed ${EMAIL_COLORS.brandGoldBorder}; border-radius: 8px; padding: 14px 18px; margin: 0 0 16px 0; text-align: left;">
      <div style="margin-bottom: 6px;">
        <span style="display: inline-block; background-color: ${EMAIL_COLORS.bgPerkBadge}; color: ${EMAIL_COLORS.brandGoldDark}; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; padding: 2px 8px; border-radius: 4px;">${escapeHtml(REFERRAL_PERK.badge)}</span>
      </div>
      <div style="font-weight: 700; font-size: 14px; color: ${EMAIL_COLORS.inkWarm}; margin-bottom: 6px; line-height: 1.35;">
        🎁 ${escapeHtml(REFERRAL_PERK.title)}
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

export function generateBookingEmailHtml(booking: BookingRequest): string {
  const durationStr = escapeHtml(formatBookingDuration(booking));
  const startLabel = booking.startDate
    ? escapeHtml(formatHumanDate(booking.startDate))
    : 'selected dates';
  const endLabel = booking.endDate
    ? escapeHtml(formatHumanDate(booking.endDate))
    : 'selected end date';
  const safeServiceName = escapeHtml(SERVICE_NAME);

  return wrapEmailShell(`
    ${renderEmailHeader({
      title: 'New Booking Request',
      subtitle: safeServiceName,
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
    ${formatPricingBreakdownHtml(booking.pricing, booking, '')}

    ${renderEmailFooter(`<p style="margin: 0;">${safeServiceName}</p>`)}
    ${renderEmailHiddenRef(booking.id ? escapeHtml(booking.id) : undefined)}
  `);
}

export function generateBookingConfirmationEmailHtml(booking: BookingRequest): string {
  const durationStr = escapeHtml(formatBookingDuration(booking));
  const clientFirstName = escapeHtml(
    booking.name ? booking.name.trim().split(/\s+/)[0] || 'there' : 'there',
  );
  const startLabel = booking.startDate
    ? escapeHtml(formatHumanDate(booking.startDate))
    : 'your selected dates';
  const endLabel = booking.endDate
    ? escapeHtml(formatHumanDate(booking.endDate))
    : 'selected end date';

  const safeServiceName = escapeHtml(SERVICE_NAME);

  return wrapEmailShell(`
    ${renderEmailHeader({
      title: 'Thank You for Your Request!',
      subtitle: safeServiceName,
    })}

    ${wrapEmailCard(
      `
      <h3 style="margin: 0 0 12px 0; color: ${EMAIL_COLORS.ink}; font-size: 18px; font-weight: 600;">Hi ${clientFirstName},</h3>
      <p style="margin: 0 0 14px 0; font-size: 15px; color: ${EMAIL_COLORS.body}; line-height: 1.6;">
        Thank you for reaching out! I've received your booking request for <strong>${startLabel}</strong> to <strong>${endLabel}</strong> (${durationStr}). I look forward to connecting with you and caring for your home and pets!
      </p>
      ${renderEmailCallout(
        `<p style="margin: 0; font-size: 14px; color: ${EMAIL_COLORS.ink}; font-weight: 500; line-height: 1.5;">
          🕒 <strong>What happens next:</strong> I will review your trip details and reach out to you directly <strong>within 24 hours</strong> to connect and coordinate next steps.
        </p>`,
        'margin-top: 14px;',
      )}
    `,
      'padding: 24px; margin-bottom: 16px;',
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
        💬 <strong>Questions or updates?</strong> Reply directly to this email or contact me at ${renderEmailLink(`mailto:${CONTACT_EMAIL}`, CONTACT_EMAIL, EMAIL_COLORS.brandGold, 600)} anytime.
      </div>
    `,
      'padding: 22px 24px; text-align: left;',
    )}

    ${renderEmailFooter(`<p style="margin: 0;">${safeServiceName}</p>`)}
    ${renderEmailHiddenRef(booking.id ? escapeHtml(booking.id) : undefined)}
  `);
}
