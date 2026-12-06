import React from 'react';
import { getContactEmailAddress, openContactEmail } from '../utils/emailUtils';

export interface EmailTriggerProps {
  subject?: string;
  ariaLabel?: string;
  className?: string;
  children?: React.ReactNode;
}

export const EmailTrigger: React.FC<EmailTriggerProps> = ({
  subject,
  ariaLabel,
  className,
  children,
}) => {
  const handleClick = () => {
    openContactEmail(subject);
  };

  return (
    <button
      type="button"
      className={className}
      aria-label={ariaLabel}
      onClick={handleClick}
    >
      {children ?? getContactEmailAddress()}
    </button>
  );
};

export default EmailTrigger;
