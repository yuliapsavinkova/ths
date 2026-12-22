import React, { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  scrolled: boolean;
}

export const Header: React.FC<HeaderProps> = ({ scrolled }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);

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
    if (!mobileMenuOpen) {
      document.body.classList.remove('mobile-menu-locked');
      return;
    }

    document.body.classList.add('mobile-menu-locked');
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMobileMenu(true);
        return;
      }

      if (event.key === 'Tab' && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (event.shiftKey && (active === first || !drawerRef.current.contains(active))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (active === last || !drawerRef.current.contains(active))) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.classList.remove('mobile-menu-locked');
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  return (
    <header
      className={`${scrolled ? 'scrolled' : ''} ${mobileMenuOpen ? 'mobile-menu-active' : ''}`}
      role="banner"
    >
      <div className="wrap-wide header-container" id="header-container-el">
        {/* Logo / Brand */}
        <BrandLogo variant="header" onClick={() => closeMobileMenu()} id="header-logo-link" />

        {/* Hamburger Toggle Button (Mobile Only) */}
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

        {/* Desktop Sitter status bar */}
        <div className="header-status-wrapper" id="header-status-wrap">
          <nav className="nav-links" id="header-nav-links" aria-label="Main Navigation">
            <a href="#about-section">About</a>
            <a href="#services-section">Services</a>
            <a href="#testimonials-section">Reviews</a>
            <a href="#faq-section">FAQs</a>
            <a href="#booking-form-section" className="nav-cta-btn">
              Book a Sit
            </a>
          </nav>
        </div>
      </div>

      {/* Mobile Drawer Menu Overlay */}
      {mobileMenuOpen && (
        <div className="mobile-drawer-overlay" onClick={() => closeMobileMenu(true)}>
          <nav
            ref={drawerRef}
            className="mobile-drawer-menu"
            id="mobile-nav-menu"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            aria-label="Mobile Navigation"
          >
            <div className="mobile-drawer-header">
              <span className="mobile-drawer-title">Navigation</span>
              <button
                ref={closeBtnRef}
                type="button"
                className="mobile-drawer-close"
                onClick={() => closeMobileMenu(true)}
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mobile-drawer-body">
              <div className="mobile-drawer-links">
                <a href="#about-section" onClick={() => closeMobileMenu()}>
                  About
                </a>
                <a href="#services-section" onClick={() => closeMobileMenu()}>
                  Services
                </a>
                <a href="#testimonials-section" onClick={() => closeMobileMenu()}>
                  Reviews
                </a>
                <a href="#faq-section" onClick={() => closeMobileMenu()}>
                  FAQs
                </a>
              </div>

              <div className="mobile-drawer-action">
                <a
                  href="#booking-form-section"
                  className="mobile-drawer-cta-btn"
                  onClick={() => closeMobileMenu()}
                >
                  Book a Sit
                </a>
              </div>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;

