import { useState } from 'react';
import { FAQS } from '../data/faqs';
import { PawIcon } from './Icons';
import {
  ChevronDown,
  MapPin,
  Home,
  Clock,
  CalendarRange,
  ShieldCheck,
  AlertTriangle,
  Scale,
  Percent,
  Gift,
  Heart,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';

const getFAQIcon = (id: string) => {
  switch (id) {
    case 'faq-live-in-meaning':
      return Heart;
    case 'faq1':
      return MapPin;
    case 'faq2':
      return Home;
    case 'faq3':
      return Clock;
    case 'faq-exchange':
      return Scale;
    case 'faq4':
      return CalendarRange;
    case 'faq5':
      return ShieldCheck;
    case 'faq6':
      return AlertTriangle;
    case 'faq7':
      return Percent;
    case 'faq8':
      return Gift;
    default:
      return HelpCircle;
  }
};

export default function FAQAccordion() {
  const [activeId, setActiveId] = useState<string | null>(null);

  const toggleFAQ = (id: string) => {
    setActiveId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="faq-section">
      <div className="wrap-narrow stack-xl" id="faq-section-wrap">
        <div className="section-header" id="faq-section-header">
          <span className="section-tag">
            <PawIcon size={14} /> FAQS
          </span>
          <h2 className="section-title">Common Questions</h2>
          <p className="section-subtitle">
            Answers to common queries about live-in requirements, routines, and property
            coordination.
          </p>
        </div>

        <div
          className="faq-box"
          id="faq-accordion"
          itemScope
          itemType="https://schema.org/FAQPage"
        >
      {FAQS.map((faq) => {
        const isOpen = activeId === faq.id;
        const Icon = getFAQIcon(faq.id);

        return (
          <div 
            key={faq.id} 
            className={`faq-card-item ${isOpen ? 'active' : ''}`}
            itemScope 
            itemProp="mainEntity" 
            itemType="https://schema.org/Question"
          >
            <h3 className="faq-question-heading">
              <button
                type="button"
                id={`faq-trigger-${faq.id}`}
                onClick={() => toggleFAQ(faq.id)}
                className="faq-trigger-btn"
                aria-expanded={isOpen}
                aria-controls={`faq-answer-${faq.id}`}
              >
                <div className="faq-trigger-content-wrapper">
                  <div className="faq-icon-badge" aria-hidden="true">
                    <Icon size={20} />
                  </div>
                  <span className="faq-question-text" itemProp="name">
                    {faq.question}
                  </span>
                </div>
                <ChevronDown
                  aria-hidden="true"
                  className={isOpen ? 'faq-chevron-icon faq-chevron-icon-open' : 'faq-chevron-icon'}
                />
              </button>
            </h3>

            <div
              id={`faq-answer-${faq.id}`}
              role="region"
              aria-labelledby={`faq-trigger-${faq.id}`}
              aria-hidden={!isOpen}
              inert={!isOpen}
              className={`faq-collapse-body ${isOpen ? 'is-open' : ''}`}
              itemScope
              itemProp="acceptedAnswer"
              itemType="https://schema.org/Answer"
            >
              <div className="faq-collapse-inner">
                <div className="faq-answer-inner-text">
                  <div className="faq-answer-content">
                    <p itemProp="text">{faq.answer}</p>
                    {faq.linkText && faq.linkUrl && (
                      <div className="faq-link-wrapper">
                        <a
                          href={faq.linkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="faq-custom-link"
                          tabIndex={isOpen ? undefined : -1}
                          aria-label={`${faq.linkText} (opens in a new tab)`}
                        >
                          {faq.linkText}
                          <ExternalLink size={11} strokeWidth={1.5} aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
        </div>
      </div>
    </section>
  );
}
