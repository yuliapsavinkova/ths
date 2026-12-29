import React, { useLayoutEffect } from 'react';
import { ChevronRight } from 'lucide-react';

export interface AnnouncementBannerProps {
  /** Toggle rendering on/off without removing the component. Defaults to true. */
  enabled?: boolean;
  /** Short lead-in label shown before the message (e.g., "Special offer:"). */
  label?: string;
  /** Emphasized phrase highlighted inside the message (e.g., "No fee"). */
  highlight?: string;
  /** Main announcement text. */
  message?: string;
  /** Optional call-to-action link label. */
  linkText?: string;
  /** Optional anchor or URL for the call-to-action link. */
  href?: string;
  /** Accessible label for the announcement region. */
  ariaLabel?: string;
  /** Optional callback fired when the CTA link is clicked (e.g., to close mobile menu). */
  onLinkClick?: () => void;
}

export const DEFAULT_SPECIAL_OFFER: Omit<AnnouncementBannerProps, 'enabled' | 'onLinkClick'> = {
  label: 'Special offer:',
  highlight: 'No fee',
  message: 'on select dates & locations — just cover travel.',
  linkText: 'Learn more',
  href: '#no-cost-sit-info',
  ariaLabel: 'Special offer notice',
};

const ROOT_ACTIVE_CLASS = 'has-announcement';

export const AnnouncementBanner: React.FC<AnnouncementBannerProps> = ({
  enabled = true,
  label = DEFAULT_SPECIAL_OFFER.label,
  highlight = DEFAULT_SPECIAL_OFFER.highlight,
  message = DEFAULT_SPECIAL_OFFER.message,
  linkText = DEFAULT_SPECIAL_OFFER.linkText,
  href = DEFAULT_SPECIAL_OFFER.href,
  ariaLabel = DEFAULT_SPECIAL_OFFER.ariaLabel,
  onLinkClick,
}) => {
  // Sync a root class as a fallback alongside CSS :has() so header & hero always adjust cleanly.
  useLayoutEffect(() => {
    if (!enabled) {
      document.documentElement.classList.remove(ROOT_ACTIVE_CLASS);
      return;
    }

    document.documentElement.classList.add(ROOT_ACTIVE_CLASS);
    return () => {
      document.documentElement.classList.remove(ROOT_ACTIVE_CLASS);
    };
  }, [enabled]);

  if (!enabled) {
    return null;
  }

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onLinkClick?.();

    if (!href || !href.startsWith('#')) {
      return;
    }

    const targetId = href.slice(1);
    const target = document.getElementById(targetId);
    if (!target) {
      return;
    }

    e.preventDefault();
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });

    if (window.location.hash !== href) {
      window.history.pushState(null, '', href);
    }
  };

  return (
    <div className="header-announcement" role="region" aria-label={ariaLabel}>
      <p className="header-announcement-text">
        {label && (
          <>
            <span className="header-announcement-label">{label}</span>{' '}
          </>
        )}
        {highlight && (
          <>
            <span className="header-announcement-highlight">{highlight}</span>{' '}
          </>
        )}
        {message}
        {linkText && href && (
          <>
            {' '}
            <a
              href={href}
              className="header-announcement-link"
              onClick={handleLinkClick}
            >
              <span className="header-announcement-link-text">{linkText}</span>
              <ChevronRight size={13} className="header-announcement-arrow" aria-hidden="true" />
            </a>
          </>
        )}
      </p>
    </div>
  );
};

export default AnnouncementBanner;
