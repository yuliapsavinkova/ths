import React, { useState } from 'react';
import { ChevronDown, ShieldCheck, Info } from 'lucide-react';

export type DisclosureType = 'booking' | 'newsletter' | 'trustedhousesitters' | 'custom';

export interface PrivacyDisclosureProps {
  type?: DisclosureType;
  label?: string;
  content?: React.ReactNode;
  align?: 'left' | 'center' | 'right' | 'responsive';
  theme?: 'light' | 'dark';
  className?: string;
}

export const PrivacyDisclosure: React.FC<PrivacyDisclosureProps> = ({
  type = 'booking',
  label,
  content,
  align = 'center',
  theme,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const currentTheme = theme || (type === 'newsletter' || type === 'trustedhousesitters' ? 'dark' : 'light');

  const defaultContent: Record<string, { label: string; full: React.ReactNode; icon: 'shield' | 'info' }> = {
    booking: {
      label: 'Privacy Notice',
      full: 'Your contact info is only used to reply to your sitting requests.',
      icon: 'shield',
    },
    newsletter: {
      label: 'Privacy Notice',
      full: 'Your email is only used to send my monthly availability and updates.',
      icon: 'shield',
    },
    trustedhousesitters: {
      label: 'Learn More',
      full: (
        <span>
          <strong>TrustedHousesitters</strong> is a global community of pet lovers exchanging in-home pet care for unique home-stays around the world.
        </span>
      ),
      icon: 'info',
    },
  };

  const activeData = defaultContent[type] || defaultContent.booking;
  const displayLabel = label || activeData.label;
  const displayContent = content || activeData.full;
  const IconComponent = activeData.icon === 'info' ? Info : ShieldCheck;

  return (
    <div className={`privacy-disclosure-container theme-${currentTheme} align-${align} type-${type} ${className}`.trim()}>
      <div className="privacy-toggle-wrapper">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="privacy-toggle-btn"
          aria-expanded={isOpen}
          aria-label={`${displayLabel} details`}
        >
          <IconComponent size={13} className="privacy-icon" aria-hidden="true" />
          <span className="privacy-toggle-link">{displayLabel}</span>
          <ChevronDown
            size={11}
            className={`privacy-toggle-chevron ${isOpen ? 'privacy-toggle-chevron-open' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      <div
        className={`privacy-collapse ${isOpen ? 'is-open' : ''}`}
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        <div className="privacy-collapse-inner">
          <div className="privacy-box-content">{displayContent}</div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyDisclosure;
