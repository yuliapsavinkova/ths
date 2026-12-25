import { SERVICE_NAME } from '../../src/data/policies.ts';
import { escapeHtml, toFiniteNumber } from './htmlEscape.ts';
import {
  EMAIL_COLORS,
  formatSubmittedTimestamp,
  renderEmailFooter,
  renderEmailHeader,
  renderEmailLink,
  renderEmailRow,
  renderEmailTable,
  wrapEmailCard,
  wrapEmailShell,
} from './emailLayout.ts';

export function generateNewsletterEmailHtml(email: string, totalSubscribers?: number): string {
  const subscribedAt = formatSubmittedTimestamp();
  const safeEmail = escapeHtml(email.trim());
  const safeTotal = toFiniteNumber(totalSubscribers);
  const safeServiceName = escapeHtml(SERVICE_NAME);

  return wrapEmailShell(`
    ${renderEmailHeader({
      badge: 'Availability Updates',
      title: 'New Newsletter Subscriber!',
      subtitle: safeServiceName,
    })}

    ${wrapEmailCard(
      `
      <p style="margin: 0 0 12px 0; font-size: 14px; color: ${EMAIL_COLORS.mutedDark}; line-height: 1.5;">
        A new subscriber signed up to receive your monthly calendar availability and updates:
      </p>
      <div style="font-size: 18px; font-weight: 600; background-color: ${EMAIL_COLORS.bgCallout}; color: ${EMAIL_COLORS.brandGold}; padding: 12px 20px; border-radius: 8px; display: inline-block; border: 1px solid ${EMAIL_COLORS.brandGoldBg}; word-break: break-all;">
        ${renderEmailLink(`mailto:${safeEmail}`, safeEmail, EMAIL_COLORS.brandGold, 600)}
      </div>
    `,
      'margin-bottom: 16px; text-align: center;',
    )}

    ${wrapEmailCard(
      renderEmailTable(`
        ${renderEmailRow('Subscribed Date:', `${subscribedAt} (PT)`, {
          labelWidth: '140px',
        })}
        ${
          safeTotal !== undefined
            ? renderEmailRow('Total Active List:', `${Math.floor(safeTotal)} subscribers`, {
                valueStyle: `color: ${EMAIL_COLORS.success}; font-weight: 600;`,
              })
            : ''
        }
      `),
      '',
    )}

    ${renderEmailFooter(`${safeServiceName} • Availability &amp; Travel Updates`)}
  `);
}
