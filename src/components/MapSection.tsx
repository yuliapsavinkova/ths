import React from 'react';
import { MapPin } from 'lucide-react';
// import { Heart } from 'lucide-react';
import { PawIcon } from './Icons';
import { PawTrail } from './PawWatermark';
// import { EmailTrigger } from './EmailTrigger';
import { SITTER_IMAGES } from '../data/site';
import { getResponsiveSrcSet } from '../utils/imageUtils';

export const MapSection: React.FC = () => {
  return (
    <section id="map-section" className="map-section">
      {/* Upper trail: strolls from top-left ↘ toward bottom-right beside Where I Sit */}
      <PawTrail direction="down-right" fade="in" className="paw-trail-upper-left" />
      <PawTrail direction="down-right" fade="out" className="paw-trail-upper-right" />

      {/* Lower trail hidden while Select Opportunities is hidden so trails don't cross */}
      {/* <PawTrail direction="up-right" fade="in" className="paw-trail-lower-left" />
      <PawTrail direction="up-right" fade="out" className="paw-trail-lower-right" /> */}

      <div className="wrap-wide stack-xl" id="map-section-wrap">
        <div className="section-header text-center align-center" id="service-areas-header">
          <span className="section-tag">
            <PawIcon size={14} /> Service Areas
          </span>
          <h2 className="section-title">Where I Sit</h2>
          <p className="section-subtitle">
            Most of my sits are in Florida and California, with stops everywhere in between &mdash;
            available across the USA for long sit arrangements.
          </p>
        </div>

        <div className="split-section split-section-alternate" id="map-split">
          <div className="split-content">
            <h3 className="split-title-with-icon">
              <div className="split-icon-box">
                <MapPin size={20} className="split-icon" aria-hidden="true" />
              </div>
              <span>Florida, California &amp; Everywhere in Between</span>
            </h3>
            <div className="column-text">
              <p className="large">
                Most of my sits are in <strong>Florida</strong> and <strong>California</strong>,
                with stops everywhere in between&mdash;I&rsquo;m available{' '}
                <strong>across the USA</strong> for long sit arrangements, providing attentive
                live-in care for your home and pets while you&rsquo;re away.
              </p>
              <p className="large">
                I welcome ongoing house and pet sitting arrangements for homeowners with multiple
                residences or regular travel plans.
              </p>
            </div>
          </div>

          <div className="split-image-wrapper">
            <img
              src={SITTER_IMAGES.whereISitMap}
              srcSet={getResponsiveSrcSet(SITTER_IMAGES.whereISitMap)}
              sizes="(max-width: 640px) 92vw, 648px"
              alt="Overhead photo of a fluffy tabby cat stretched out peacefully asleep across a clean, minimalist cream and sage map of the United States laid on a warm oak table"
              className="split-image map-split-image"
              width={900}
              height={600}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
            />
            <div className="split-image-accent" />
          </div>
        </div>

        {/* Hidden for now: Select Opportunities card */}
        {/* <div className="map-promo-stage">
          <aside
            className="map-promo"
            id="flexible-arrangements-info"
            aria-labelledby="map-promo-heading"
          >
            <span className="map-promo-kicker">Select Opportunities</span>
            <h3 className="map-promo-title" id="map-promo-heading">
              Flexible Arrangements for Select Homes
            </h3>
            <p className="map-promo-text">
              For select destinations and relaxed routines that align with my travel schedule
              &mdash; including{' '}
              <strong className="map-promo-highlight">
                Florida &amp; California beach destinations
              </strong>{' '}
              and other
              special opportunities &mdash; I occasionally agree to{' '}
              <strong className="map-promo-highlight">tailored arrangements</strong> reflecting the
              full picture of each stay, including location, home setup, and travel needs.
            </p>

            <ul className="map-promo-highlights" aria-label="Best fit criteria">
              <li className="map-promo-highlight-item">
                <div className="map-promo-item-media">
                  <img
                    src={SITTER_IMAGES.promoDestinations}
                    srcSet={getResponsiveSrcSet(SITTER_IMAGES.promoDestinations)}
                    sizes="(max-width: 767px) 92vw, 290px"
                    alt="Welcoming coastal beach home with a sunlit porch beside sandy dunes and ocean waves"
                    className="map-promo-item-image"
                    width={900}
                    height={600}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="map-promo-item-body">
                  <span className="map-promo-item-label">
                    <MapPin size={13} aria-hidden="true" />
                    Destinations
                  </span>
                  <span className="map-promo-item-value">
                    Florida &amp; California beach destinations
                  </span>
                </div>
              </li>
              <li className="map-promo-highlight-item">
                <div className="map-promo-item-media">
                  <img
                    src={SITTER_IMAGES.promoPetCare}
                    srcSet={getResponsiveSrcSet(SITTER_IMAGES.promoPetCare)}
                    sizes="(max-width: 767px) 92vw, 290px"
                    alt="Fluffy tabby-and-cream cat peacefully sleeping on a cozy sunlit linen sofa"
                    className="map-promo-item-image"
                    width={900}
                    height={600}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="map-promo-item-body">
                  <span className="map-promo-item-label">
                    <Heart size={13} aria-hidden="true" />
                    Pet Care
                  </span>
                  <span className="map-promo-item-value">Relaxed pet routines</span>
                </div>
              </li>
            </ul>

            <div className="map-promo-footer">
              <p className="map-promo-inquiry">
                Email{' '}
                <EmailTrigger
                  subject="Flexible Arrangement Inquiry"
                  className="map-promo-email"
                  ariaLabel="Email Yulia to inquire about a flexible arrangement"
                />{' '}
                with your dates, location, and a bit about your home and pets to see if your sit
                may be a fit.
              </p>
            </div>
          </aside>
        </div> */}
      </div>
    </section>
  );
};

export default MapSection;
