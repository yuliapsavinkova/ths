import React from 'react';
import { PawIcon } from './Icons';
import { SITTER_IMAGES } from '../data/site';
import RateBadgeCircle from './RateBadgeCircle';
// import NewsletterSubscription from './NewsletterSubscription';
// import { PawWatermark } from './PawWatermark';

export const Hero: React.FC = () => {
  const selectMilestone = (detail: { type: 'week' | 'month'; days: number }) => {
    const el = document.getElementById('booking-form-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
    (
      window as Window & { __bmsPendingMilestone?: { type: 'week' | 'month'; days: number } }
    ).__bmsPendingMilestone = detail;
    window.dispatchEvent(new CustomEvent('bms-select-milestone', { detail }));
  };

  const handleSelectWeek = () => {
    selectMilestone({ type: 'week', days: 7 });
  };

  const handleSelectMonth = () => {
    selectMilestone({ type: 'month', days: 30 });
  };

  return (
    <section className="hero" id="hero-section-el">
      <div className="hero-overlay" />

      <div className="wrap-wide hero-grid" id="hero-grid-el">
        {/* Left Column: Text & Call to Actions */}
        <div className="hero-content" id="hero-content-col">
          <div className="hero-tagline-wrapper" id="hero-tagline-wrap">
            <span className="hero-tagline">
              <PawIcon size={14} />
              <span className="hero-tagline-text">Professional Care</span>
            </span>
          </div>

          <h1 className="hero-title" id="hero-main-title">
            Trusted Live-In
            <br />
            <span>House & Pet Sitter</span>
          </h1>

          <p className="hero-text" id="hero-lead-text">
            Planning a business trip, vacation, or extended time away? I provide professional
            live-in care for your home, pets, and plants, so you can travel with complete peace of
            mind.
          </p>

          {/* Call to Actions - At bottom of Hero */}
          <div className="hero-ctas" id="hero-buttons-container">
            <a
              href="#booking-form-section"
              className="btn btn-fill btn-auto-sm shadow-lg"
              id="hero-btn-propose"
            >
              Book a Sit
            </a>
            <a href="#about-section" className="btn btn-outline btn-auto-sm" id="hero-btn-learn">
              Learn more
            </a>
          </div>

          {/* 
            NOTE: DO NOT DELETE - Newsletter / email collection is temporarily commented out from the UI.
            Uncomment <NewsletterSubscription variant="hero" /> below when ready to collect emails again.
          */}
          {/* <NewsletterSubscription variant="hero" /> */}
        </div>

        {/* Right Column: Hero Image (Yulia with Dog) */}
        <div className="hero-image-wrapper" id="hero-img-wrap">
          <div className="hero-image-bg-glow" />
          <div className="badge-circle hero-image-ring badge-circle-animated" />

          {/* Decorative Paw Watermark (Behind the image, peeking from top-left of circle) */}
          {/* <PawWatermark
            position="hero-circle"
            size={160}
            variant="glow"
            id="hero-circle-paw-watermark"
          /> */}

          <img
            src={SITTER_IMAGES.hero}
            srcSet="/images/daisy-sm.webp 540w, /images/daisy.webp 960w"
            sizes="(max-width: 640px) 264px, (max-width: 1024px) 340px, 480px"
            alt="Yulia with a friendly dog"
            className="hero-image"
            width={480}
            height={600}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            id="hero-main-img"
          />

          {/* Elegant Glowing Rate Badge Circle (Interactive - click price to fill dates) */}
          <RateBadgeCircle
            interactive={true}
            onSelectWeek={handleSelectWeek}
            onSelectMonth={handleSelectMonth}
          />
        </div>
      </div>
    </section>
  );
};

export default Hero;
