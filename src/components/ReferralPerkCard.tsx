import React from 'react';
import { Gift } from 'lucide-react';
import { REFERRAL_PERK } from '../data/policies';

interface ReferralPerkCardProps {
  id?: string;
  className?: string;
}

export default function ReferralPerkCard({
  id = 'bms-referral-perk-card',
  className = '',
}: ReferralPerkCardProps) {
  return (
    <aside
      className={`bms-referral-card ${className}`.trim()}
      id={id}
      aria-label="Referral Program Perk"
    >
      <div className="bms-referral-icon-wrap" aria-hidden="true">
        <Gift size={22} />
      </div>
      <div className="bms-referral-content">
        <div className="bms-referral-header">
          <span className="bms-referral-badge">{REFERRAL_PERK.badge}</span>
          <p className="bms-referral-title">{REFERRAL_PERK.title}</p>
        </div>
        <p className="bms-referral-text">{REFERRAL_PERK.description}</p>
        <span className="bms-referral-disclaimer">{REFERRAL_PERK.disclaimer}</span>
      </div>
    </aside>
  );
}
