export const EMAIL_COLORS = {
  brandGold: '#b08c40',
  brandGoldBg: '#f3ebd8',
  brandGoldDark: '#7d5b1d',
  brandGoldMuted: '#8a7350',
  brandGoldBorder: '#d4c5ad',
  ink: '#1a1a1a',
  inkWarm: '#2d241e',
  body: '#333333',
  bodyWarm: '#4a4439',
  mutedDark: '#555555',
  muted: '#666666',
  mutedLight: '#999999',
  success: '#2e7d32',
  bgShell: '#fafafa',
  bgCard: '#ffffff',
  bgCallout: '#fcfaf7',
  bgPerk: '#faf7f2',
  bgPerkBadge: '#f2e9dc',
  bgNotice: '#f7f8fa',
  borderShell: '#eaeaea',
  borderCard: '#eef0f2',
  borderDivider: '#f0f2f5',
  borderNotice: '#e2e8f0',
  noticeText: '#2d3748',
} as const;

export const EMAIL_FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export interface EmailHeaderOptions {
  title: string;
  subtitle: string;
  badge?: string;
  titleColor?: string;
  titleSize?: string;
  subtitleSize?: string;
  titleWeight?: number;
}

export function renderEmailHeader({
  title,
  subtitle,
  badge,
  titleColor = EMAIL_COLORS.brandGold,
  titleSize = '24px',
  subtitleSize = '14px',
  titleWeight = 600,
}: EmailHeaderOptions): string {
  const badgeHtml = badge
    ? `<span style="display: inline-block; padding: 4px 12px; background-color: ${EMAIL_COLORS.brandGoldBg}; color: ${EMAIL_COLORS.brandGold}; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; border-radius: 9999px; margin-bottom: 8px;">${badge}</span>`
    : '';

  return `
    <div style="text-align: center; margin-bottom: 24px;">
      ${badgeHtml}
      <h2 style="color: ${titleColor}; margin: 0; font-size: ${titleSize}; font-weight: ${titleWeight}; letter-spacing: -0.5px;">${title}</h2>
      <p style="color: ${EMAIL_COLORS.muted}; font-size: ${subtitleSize}; margin: 6px 0 0 0;">${subtitle}</p>
    </div>
  `;
}

export function renderEmailCardTitle(title: string, marginBottom = '14px'): string {
  return `<h3 style="margin: 0 0 ${marginBottom} 0; color: ${EMAIL_COLORS.ink}; font-size: 16px; font-weight: 600; border-bottom: 1px solid ${EMAIL_COLORS.borderDivider}; padding-bottom: 10px;">${title}</h3>`;
}

export function renderEmailTable(rowsHtml: string, lineHeight = '1.5'): string {
  return `<table style="width: 100%; border-collapse: collapse; font-size: 14px; line-height: ${lineHeight};">${rowsHtml}</table>`;
}

export interface EmailRowOptions {
  labelWidth?: string;
  padding?: string;
  valueStyle?: string;
  labelStyle?: string;
}

export function renderEmailRow(
  label: string,
  valueHtml: string,
  options: EmailRowOptions = {},
): string {
  const {
    labelWidth,
    padding = '6px 0',
    labelStyle = `color: ${EMAIL_COLORS.muted}; font-weight: 500;`,
    valueStyle = `color: ${EMAIL_COLORS.ink};`,
  } = options;
  const widthStyle = labelWidth ? ` width: ${labelWidth};` : '';

  return `
    <tr>
      <td style="padding: ${padding};${widthStyle} vertical-align: top; ${labelStyle}">${label}</td>
      <td style="padding: ${padding}; vertical-align: top; ${valueStyle}">${valueHtml}</td>
    </tr>
  `;
}

export function renderEmailLink(
  href: string,
  label: string,
  color: string = EMAIL_COLORS.brandGold,
  fontWeight = 500,
): string {
  return `<a href="${href}" style="color: ${color}; text-decoration: none; font-weight: ${fontWeight};">${label}</a>`;
}

export function renderEmailCallout(contentHtml: string, extraStyle = ''): string {
  return `
    <div style="background-color: ${EMAIL_COLORS.bgCallout}; border-left: 3px solid ${EMAIL_COLORS.brandGold}; border-radius: 8px; padding: 12px 14px; ${extraStyle}">
      ${contentHtml}
    </div>
  `;
}

export function renderEmailFooter(
  contentHtml: string,
  marginTop = '24px',
  color: string = EMAIL_COLORS.mutedLight,
): string {
  return `
    <div style="text-align: center; margin-top: ${marginTop}; font-size: 12px; color: ${color}; line-height: 1.5;">
      ${contentHtml}
    </div>
  `;
}

export function renderEmailHiddenRef(refId?: string): string {
  if (!refId) return '';
  return `
    <div style="display: none; max-height: 0px; overflow: hidden; font-size: 1px; line-height: 1px; color: ${EMAIL_COLORS.bgShell};">
      Ref: ${refId}
    </div>
  `;
}

export function wrapEmailShell(innerHtml: string): string {
  return `
    <div style="font-family: ${EMAIL_FONT_FAMILY}; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid ${EMAIL_COLORS.borderShell}; border-radius: 16px; background-color: ${EMAIL_COLORS.bgShell};">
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
    <div style="background-color: ${EMAIL_COLORS.bgCard}; ${paddingStyle}border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid ${EMAIL_COLORS.borderCard}; ${extraStyle}">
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
