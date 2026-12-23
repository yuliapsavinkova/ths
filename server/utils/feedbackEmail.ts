import { escapeHtml } from './htmlEscape.ts';
import { formatSubmittedTimestamp, wrapEmailCard, wrapEmailShell } from './emailLayout.ts';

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

  return wrapEmailShell(`
    <div style="text-align: center; margin-bottom: 24px;">
      <span style="display: inline-block; padding: 4px 12px; background-color: #f3ebd8; color: #b08c40; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; border-radius: 9999px; margin-bottom: 8px;">
        Website Feedback
      </span>
      <h2 style="color: #1a1a1a; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px;">New Visitor Feedback &amp; Questions</h2>
      <p style="color: #666666; font-size: 13px; margin: 6px 0 0 0;">Yulia's House Sitting &amp; Pet Care Website</p>
    </div>

    ${wrapEmailCard(`
      <h3 style="margin-top: 0; color: #b08c40; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px;">Message</h3>
      <p style="margin: 0; font-size: 15px; color: #1a1a1a; line-height: 1.6; white-space: pre-wrap; font-style: normal; background-color: #fcfaf7; padding: 14px 16px; border-radius: 8px; border-left: 3px solid #b08c40;">
        ${safeMessage}
      </p>
    `)}

    ${wrapEmailCard(`
      <h3 style="margin-top: 0; color: #1a1a1a; font-size: 15px; font-weight: 600; border-bottom: 1px solid #f0f2f5; padding-bottom: 8px; margin-bottom: 12px;">Submitted Details</h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px; line-height: 1.5;">
        ${
          safeName
            ? `
        <tr>
          <td style="padding: 5px 0; color: #666666; width: 130px; font-weight: 500;">Name:</td>
          <td style="padding: 5px 0; color: #1a1a1a; font-weight: 600;">${safeName}</td>
        </tr>`
            : ''
        }
        <tr>
          <td style="padding: 5px 0; color: #666666; width: 130px; font-weight: 500;">Email:</td>
          <td style="padding: 5px 0; color: #1a1a1a;">
            ${safeEmail ? `<a href="mailto:${safeEmail}" style="color: #b08c40; text-decoration: none; font-weight: 500;">${safeEmail}</a>` : 'Not provided (Anonymous)'}
          </td>
        </tr>
        ${
          safeCategory
            ? `
        <tr>
          <td style="padding: 5px 0; color: #666666; font-weight: 500;">Category:</td>
          <td style="padding: 5px 0; color: #1a1a1a;">${safeCategory}</td>
        </tr>`
            : ''
        }
        <tr>
          <td style="padding: 5px 0; color: #666666; font-weight: 500;">Submitted Time:</td>
          <td style="padding: 5px 0; color: #666666; font-size: 13px;">${submittedAt} (PT)</td>
        </tr>
      </table>
    `, 'padding: 18px 20px;')}

    <div style="text-align: center; margin-top: 24px; font-size: 12px; color: #999999;">
      ${
        safeEmail
          ? `To reply directly to this visitor, email <a href="mailto:${safeEmail}" style="color: #b08c40; text-decoration: none; font-weight: 500;">${safeEmail}</a>.`
          : 'Submitted anonymously through the website feedback form.'
      }
    </div>
  `);
}
