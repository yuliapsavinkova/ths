import { CONTACT_EMAIL_PARTS } from '../data/site';

export function getContactEmailAddress(): string {
  const [user, domain, tld] = CONTACT_EMAIL_PARTS;
  return `${user}@${domain}.${tld}`;
}

export function buildContactMailtoUrl(subject?: string): string {
  const base = `mailto:${getContactEmailAddress()}`;
  if (!subject) {
    return base;
  }
  return `${base}?subject=${encodeURIComponent(subject)}`;
}

export function openContactEmail(subject?: string): void {
  window.location.href = buildContactMailtoUrl(subject);
}
