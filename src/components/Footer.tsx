import React, { useId } from 'react';
import { ExternalLink, Mail as MailIcon, MessageSquare as MessageSquareIcon } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { EmailTrigger } from './EmailTrigger';
import {
  CURRENT_YEAR,
  SITE_LINK,
  PRIVACY_LINK,
  DISCLOSURE_LINK,
  TRUSTED_HOUSESITTERS_REF_LINK,
} from '../data/site';

interface FooterLink {
  href: string;
  label: string;
  sponsored?: boolean;
}

const NAV_LINKS: FooterLink[] = [
  { href: '#about-section', label: 'About' },
  { href: '#services-section', label: 'Services' },
  { href: '#testimonials-section', label: 'Reviews' },
  { href: '#showcase-album-section', label: 'Gallery' },
  { href: '#faq-section', label: 'FAQs' },
  { href: '#booking-form-section', label: 'Get Estimate' },
];

const EXTERNAL_LINKS: FooterLink[] = [
  { href: 'https://sitterjourney.com', label: 'SitterJourney Blog' },
  { href: TRUSTED_HOUSESITTERS_REF_LINK, label: 'TrustedHousesitters', sponsored: true },
];

const LEGAL_LINKS: FooterLink[] = [
  { href: PRIVACY_LINK, label: 'Privacy' },
  { href: DISCLOSURE_LINK, label: 'Disclosure' },
];

interface NewTabLinkProps extends Pick<FooterLink, 'href' | 'sponsored'> {
  showIcon?: boolean;
  children: React.ReactNode;
}

const NewTabLink: React.FC<NewTabLinkProps> = ({
  href,
  sponsored = false,
  showIcon = false,
  children,
}) => (
  <a href={href} target="_blank" rel={`noopener noreferrer${sponsored ? ' sponsored' : ''}`}>
    {children}
    {showIcon && <ExternalLink size={11} strokeWidth={1.5} aria-hidden="true" />}
    <span className="footer-sr-only"> (opens in a new tab)</span>
  </a>
);

interface FooterTriggerProps {
  ariaLabel: string;
  children: React.ReactNode;
}

const ContactTrigger: React.FC<FooterTriggerProps> = ({ ariaLabel, children }) => {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById('feedback-section');
    if (target) {
      e.preventDefault();
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      if (window.location.hash !== '#feedback-section') {
        window.history.pushState(null, '', '#feedback-section');
      }
    }
  };

  return (
    <a href="#feedback-section" aria-label={ariaLabel} onClick={handleClick}>
      {children}
    </a>
  );
};

interface FooterNavProps {
  title: string;
  children: React.ReactNode;
}

const FooterNav: React.FC<FooterNavProps> = ({ title, children }) => {
  const titleId = useId();

  return (
    <nav className="footer-col" aria-labelledby={titleId}>
      <h2 className="footer-col-title" id={titleId}>
        {title}
      </h2>
      <ul className="footer-links-list">{children}</ul>
    </nav>
  );
};

export const Footer: React.FC = () => (
  <footer className="footer" id="site-footer">
    <div className="footer-inner wrap-wide">
      <div className="footer-columns">
        <div className="footer-col footer-col-brand">
          <BrandLogo variant="footer" />
          <p className="footer-brand-text">
            Enjoy complete peace of mind while you&rsquo;re away with a trusted live-in sitter,
            attentive care for your pets and home, and regular updates.
          </p>
        </div>

        <FooterNav title="Navigation">
          {NAV_LINKS.map(({ href, label }) => (
            <li key={href}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </FooterNav>

        <div className="footer-col-stack">
          <FooterNav title="External Networks">
            {EXTERNAL_LINKS.map(({ href, label, sponsored }) => (
              <li key={href}>
                <NewTabLink href={href} sponsored={sponsored} showIcon>
                  {label}
                </NewTabLink>
              </li>
            ))}
          </FooterNav>

          <FooterNav title="Get in Touch">
            <li>
              <ContactTrigger ariaLabel="Contact">
                <MessageSquareIcon size={12} aria-hidden="true" />
                <span>Contact</span>
              </ContactTrigger>
            </li>
            <li>
              <EmailTrigger ariaLabel="Email" className="footer-link-trigger">
                <MailIcon size={12} aria-hidden="true" />
                <span>Email</span>
              </EmailTrigger>
            </li>
          </FooterNav>
        </div>
      </div>

      <div className="footer-bottom">
        <p className="footer-copyright">
          <span className="copyright-symbol" aria-hidden="true">
            &copy;
          </span>
          {CURRENT_YEAR} {SITE_LINK}
        </p>

        <p>All Rights Reserved</p>

        <ul className="footer-legal">
          {LEGAL_LINKS.map(({ href, label }) => (
            <li key={href}>
              <NewTabLink href={href} showIcon>
                {label}
              </NewTabLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </footer>
);

export default Footer;
