import React from 'react';
import { MapPin } from 'lucide-react';
import { PawIcon } from './Icons';
import { COVERAGE_AREAS, SITTER_IMAGES } from '../data/site';
import { getResponsiveSrcSet } from '../utils/imageUtils';

export const MapSection: React.FC = () => {
  const localAreas = COVERAGE_AREAS.filter((area) => area !== 'California');

  return (
    <section id="map-section" className="map-section">
      <div className="wrap-wide stack-xl" id="map-section-wrap">
        <div className="section-header text-center align-center" id="service-areas-header">
          <span className="section-tag">
            <PawIcon size={14} /> Service Areas
          </span>
          <h2 className="section-title">Where I Sit</h2>
          <p className="section-subtitle">
            California with availability for extended stays across USA and nationwide.
          </p>
        </div>

        <div className="split-section split-section-alternate" id="map-split">
          <div className="split-content">
            <h3 className="split-title-with-icon">
              <div className="split-icon-box">
                <MapPin size={20} className="split-icon" />
              </div>
              <span>California &amp; Beyond</span>
            </h3>
            <div className="column-text">
              <p className="large">
                My primary service areas for live-in house and pet sitting include{' '}
                {localAreas.map((area, idx) => (
                  <React.Fragment key={area}>
                    <strong>{area}</strong>
                    {idx < localAreas.length - 1 ? ', ' : ''}
                  </React.Fragment>
                ))}
                , and adjacent cities.
              </p>
              <p className="large">
                For longer stays, I offer house and pet sitting throughout{' '}
                <strong>California</strong> and am open to select extended opportunities nationwide.
              </p>
              <p className="large">
                I welcome ongoing house and pet sitting arrangements for homeowners with multiple
                residences or regular travel plans.
              </p>
            </div>
            <div className="pills-container map-pills">
              {COVERAGE_AREAS.map((area) => (
                <span key={area} className="pill">
                  {area}
                </span>
              ))}
            </div>
          </div>

          <div className="split-image-wrapper">
            <img
              src={SITTER_IMAGES.whereISitMap}
              srcSet={getResponsiveSrcSet(SITTER_IMAGES.whereISitMap)}
              sizes="(max-width: 640px) 378px, (max-width: 1023px) 600px, 560px"
              alt="Illustrated travel map showing house and pet sitting destinations from the Bay Area and California coast to mountain cabins, desert villas, and homes nationwide"
              className="split-image map-split-image"
              width={900}
              height={604}
              loading="lazy"
              decoding="async"
            />
            <div className="split-image-accent" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default MapSection;
