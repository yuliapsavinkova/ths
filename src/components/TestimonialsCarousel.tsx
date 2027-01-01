import React, { useState } from 'react';
import { TESTIMONIALS } from '../data/testimonials';
import { REVIEWS_LINK } from '../data/site';
// import { GOOGLE_REVIEWS_LINK } from '../data/site';
import { Star, MapPin, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { useCarousel, getLoopedItems } from '../utils/carouselUtils';
import { PawIcon } from './Icons';

export default function TestimonialsCarousel() {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const {
    containerRef: deckContainerRef,
    scrollPrev,
    scrollNext,
    canScroll,
    isLooped,
  } = useCarousel(TESTIMONIALS.length);

  const deckItems = getLoopedItems(TESTIMONIALS, isLooped, (item) => String(item.id));

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section id="testimonials-section">
      <div className="wrap-ultrawide" id="testimonials-section-wrap">
        <div className="section-header" id="testimonials-section-header">
          <span className="section-tag">
            <PawIcon size={14} /> Reviews
          </span>
          <h2 className="section-title">What Homeowners Say</h2>
          <p className="section-subtitle">
            Reviews from homeowners who trusted me with their homes and pets.
          </p>
        </div>

        <div className="testimonials-interactive-wrapper" id="testimonials-root">
          {/* Swipe Deck Layout */}
          <div className="swipe-deck-wrapper" id="swipe-deck-box">
            {/* Relative Inner Wrapper for Side Arrows */}
            <div className={`swipe-deck-inner-wrapper ${!canScroll ? 'no-scroll' : ''}`}>
              {/* Left Arrow Button */}
              <button
                className="carousel-nav-btn prev"
                onClick={scrollPrev}
                disabled={!canScroll}
                aria-label="Previous testimonials"
              >
                <ChevronLeft size={20} />
              </button>

              {/* Scrolling Deck */}
              <div
                className={`swipe-deck-container ${!canScroll ? 'is-centered' : ''}`}
                ref={deckContainerRef}
              >
                {deckItems.map(({ item, isClone, key }) => (
                  <SwipeTestimonialCard
                    key={key}
                    item={item}
                    isClone={isClone}
                    isExpanded={Boolean(expandedIds[String(item.id)])}
                    onToggleExpanded={() => toggleExpanded(String(item.id))}
                  />
                ))}
              </div>

              {/* Right Arrow Button */}
              <button
                className="carousel-nav-btn next"
                onClick={scrollNext}
                disabled={!canScroll}
                aria-label="Next testimonials"
              >
                <ChevronRight size={20} />
              </button>
            </div>

            {/* Verified External Review Links */}
            <div className="reviews-link-wrapper" id="testimonials-verified-links">
              <a
                href={REVIEWS_LINK.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                <span>TrustedHousesitters Reviews</span>
                <ExternalLink size={11} strokeWidth={1.5} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              {/* <span className="reviews-link-divider" aria-hidden="true">
                ·
              </span>
              <a
                href={GOOGLE_REVIEWS_LINK.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                <span>{GOOGLE_REVIEWS_LINK.text}</span>
                <ExternalLink size={11} strokeWidth={1.5} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a> */}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function truncateAtWordBoundary(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const sliced = text.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = lastSpace > 0 ? sliced.slice(0, lastSpace) : sliced;
  return trimmed.replace(/[\s,;:—–-]+$/, '');
}

function SwipeTestimonialCard({
  item,
  isClone,
  isExpanded,
  onToggleExpanded,
}: {
  item: (typeof TESTIMONIALS)[0];
  isClone: boolean;
  isExpanded: boolean;
  onToggleExpanded: () => void;
}) {
  const maxLength = 160;
  const isLong = item.quote.length > maxLength;

  const displayQuote =
    isExpanded || !isLong ? item.quote : truncateAtWordBoundary(item.quote, maxLength);

  return (
    <div className="swipe-testimonial-card" aria-hidden={isClone || undefined}>
      {/* Top Row: Sitter client details & Rating */}
      <div className="swipe-card-top-row">
        <div className="swipe-client-info">
          <strong className="swipe-author-line">{item.author}</strong>
          <div className="swipe-meta-line">
            <MapPin size={11} />
            <span>{item.location}</span>
          </div>
        </div>
        <div className="swipe-stars-container">
          {[...Array(5)].map((_, i) => (
            <Star key={i} size={13} fill="currentColor" />
          ))}
        </div>
      </div>

      {/* Review Text with Modern Toggle */}
      <div className="swipe-testimonial-text-container">
        <p className="swipe-testimonial-text">
          "{displayQuote}
          {!isExpanded && isLong && <span className="swipe-ellipsis">...</span>}"
        </p>
        {isLong && (
          <button
            type="button"
            className="swipe-read-more-btn"
            onClick={onToggleExpanded}
            tabIndex={isClone ? -1 : undefined}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Read less review' : 'Read full review'}
          >
            {isExpanded ? 'Read less' : 'Read more'}
          </button>
        )}
      </div>
    </div>
  );
}
