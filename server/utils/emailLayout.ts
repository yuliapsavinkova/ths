export function wrapEmailShell(innerHtml: string): string {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 16px; background-color: #fafafa;">
      ${innerHtml}
    </div>
  `;
}

export function wrapEmailCard(
  innerHtml: string,
  extraStyle = 'margin-bottom: 16px;',
  padding = '20px',
): string {
  const hasCustomPadding = /(?:^|;)\s*padding\s*:/i.test(extraStyle);
  const paddingStyle = hasCustomPadding ? '' : `padding: ${padding}; `;
  return `
    <div style="background-color: #ffffff; ${paddingStyle}border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #eef0f2; ${extraStyle}">
      ${innerHtml}
    </div>
  `;
}

export function formatSubmittedTimestamp(): string {
  return new Date().toLocaleString('en-US', {
    timeZone: 'America/Los_Angeles',
    dateStyle: 'full',
    timeStyle: 'short',
  });
}
