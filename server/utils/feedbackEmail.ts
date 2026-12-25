import { SERVICE_NAME } from '../../src/data/policies.ts';
import { escapeHtml } from './htmlEscape.ts';
import {
  EMAIL_COLORS,
  formatSubmittedTimestamp,
  renderEmailCallout,
  renderEmailCardTitle,
  renderEmailFooter,
  renderEmailHeader,
  renderEmailLink,
  renderEmailRow,
  renderEmailTable,
  wrapEmailCard,
  wrapEmailShell,
} from './emailLayout.ts';

export interface FeedbackPayload {
  message: string;
  category?: string;
  name?: string;
  email?: string;
  rating?: string;
}

export function generateFeedbackEmailHtml(feedback: FeedbackPayload): string {
  const submittedAt = formatSubmittedTimestamp();
  const safeMessage = escapeHtml(feedback.message);
  const safeName = escapeHtml(feedback.name?.trim() || '');
  const safeEmail = escapeHtml(feedback.email?.trim() || '');
  const safeCategory = escapeHtml(feedback.category?.trim() || '');
  const emailValueHtml = safeEmail
    ? renderEmailLink(`mailto:${safeEmail}`, safeEmail)
    : 'Not provided';

  return wrapEmailShell(`
    ${renderEmailHeader({
      badge: 'Website Feedback',
      title: 'New Visitor Feedback &amp; Questions',
      subtitle: escapeHtml(SERVICE_NAME),
    })}

    ${wrapEmailCard(`
      ${renderEmailCardTitle('Message')}
      ${renderEmailCallout(
        `<p style="margin: 0; font-size: 15px; color: ${EMAIL_COLORS.ink}; line-height: 1.6; white-space: pre-wrap;">${safeMessage}</p>`,
      )}
    `)}

    ${wrapEmailCard(
      `
      ${renderEmailCardTitle('Submitted Details')}
      ${renderEmailTable(`
        ${
          safeName
            ? renderEmailRow('Name:', safeName, {
                labelWidth: '140px',
                valueStyle: `color: ${EMAIL_COLORS.ink}; font-weight: 600;`,
              })
            : ''
        }
        ${renderEmailRow('Email:', emailValueHtml, { labelWidth: '140px' })}
        ${safeCategory ? renderEmailRow('Category:', safeCategory) : ''}
        ${renderEmailRow('Submitted Time:', `${submittedAt} (PT)`, {
          valueStyle: `color: ${EMAIL_COLORS.muted}; font-size: 13px;`,
        })}
      `)}
    `,
      '',
    )}

    ${renderEmailFooter(
      safeEmail
        ? `To reply directly to this visitor, email ${renderEmailLink(`mailto:${safeEmail}`, safeEmail)}.`
        : 'Submitted through the website contact form.',
    )}
  `);
}
