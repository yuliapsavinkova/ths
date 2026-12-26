import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  scrolled: boolean;
}

const NAV_LINKS = [
  { href: '#about-section', label: 'About' },
  { href: '#services-section', label: 'Services' },
  { href: '#testimonials-section', label: 'Reviews' },
  { href: '#faq-section', label: 'FAQs' },
] as const;

export const Header: React.FC<HeaderProps> = ({ scrolled }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

  const toggleMobileMenu = () => {
    setMobileMenuOpen((prev) => !prev);
  };

  const closeMobileMenu = (restoreFocus = false) => {
    setMobileMenuOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        toggleBtnRef.current?.focus();
      });
    }
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMobileMenu(true);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileMenuOpen]);

  const handleAnnouncementClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setMobileMenuOpen(false);
    const target = document.getElementById('no-cost-sit-info');
    if (!target) return;

    e.preventDefault();
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });

    if (window.location.hash !== '#no-cost-sit-info') {
      window.history.pushState(null, '', '#no-cost-sit-info');
    }
  };

  const tabIndex = mobileMenuOpen ? 0 : -1;

  return (
    <header ref={headerRef} className={scrolled ? 'scrolled' : ''} role="banner">
      <div className="header-announcement" role="region" aria-label="Special offer notice">
        <p className="header-announcement-text">
          <span className="header-announcement-label">Special offer:</span>{' '}
          <span className="header-announcement-highlight">No fee</span> on select dates &amp;
          locations — just cover travel.{' '}
          <a
            href="#no-cost-sit-info"
            className="header-announcement-link"
            onClick={handleAnnouncementClick}
          >
            <span className="header-announcement-link-text">Learn more</span>
            <ChevronRight size={13} className="header-announcement-arrow" aria-hidden="true" />
          </a>
        </p>
      </div>

      <div className="wrap-wide header-container" id="header-container-el">
        <BrandLogo variant="header" onClick={() => closeMobileMenu()} id="header-logo-link" />

        <button
          ref={toggleBtnRef}
          type="button"
          className="mobile-nav-toggle"
          id="mobile-nav-toggle-btn"
          onClick={toggleMobileMenu}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        <div className="header-status-wrapper" id="header-status-wrap">
          <nav className="nav-links" id="header-nav-links" aria-label="Main Navigation">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
            <a href="#booking-form-section" className="nav-cta-btn">
              Get Estimate
            </a>
          </nav>
        </div>
      </div>

      <div
        id="mobile-nav-menu"
        className={`mobile-menu-panel${mobileMenuOpen ? ' open' : ''}`}
        aria-hidden={!mobileMenuOpen}
      >
        <div className="mobile-menu-panel-inner">
          <div className="mobile-menu-content">
            <nav className="mobile-nav-stack" aria-label="Mobile Navigation Links">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="mobile-menu-item"
                  tabIndex={tabIndex}
                  onClick={() => closeMobileMenu()}
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="mobile-menu-action">
              <a
                href="#booking-form-section"
                className="mobile-menu-cta-btn"
                tabIndex={tabIndex}
                onClick={() => closeMobileMenu()}
              >
                Get Estimate
              </a>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;

