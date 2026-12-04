import React, { useState, useEffect, Suspense, lazy } from 'react';

// Eager above-the-fold & core structural sections
import Header from './components/Header';
import Hero from './components/Hero';
import AboutSection from './components/AboutSection';
import ServicesSection from './components/ServicesSection';
import MapSection from './components/MapSection';
import Footer from './components/Footer';

// Code-split below-the-fold interactive & media-heavy sections
const HighlightsSection = lazy(() => import('./components/HighlightsSection'));
const TestimonialsCarousel = lazy(() => import('./components/TestimonialsCarousel'));
const ShowcaseSection = lazy(() => import('./components/ShowcaseSection'));
const FAQAccordion = lazy(() => import('./components/FAQAccordion'));
const BookMySit = lazy(() => import('./components/BookMySit'));
const FeedbackSection = lazy(() => import('./components/FeedbackSection'));

export default function App() {
  const [scrolled, setScrolled] = useState<boolean>(false);

  useEffect(() => {
    const handleScroll = () => {
      const nextScrolled = window.scrollY > 220;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <div id="app-root">
      {/* ─── Header / Top Bar ─────────────────────────────── */}
      <Header scrolled={scrolled} />

      <main id="main-content">
        {/* ─── Elegant Hero Section ─────────────────────────────── */}
        <Hero />

        {/* ─── Philosophy & The Narrative Section ─────────────────────────────── */}
        <AboutSection />

        {/* ─── Services / What Is Included Section ─────────────────────────────── */}
        <ServicesSection />

        {/* ─── Primary Service Areas Section ─────────────────────────────── */}
        <MapSection />

        {/* ─── Highlights at a Glance Section ─────────────────────────────── */}
        <Suspense fallback={<div id="highlights-section" />}>
          <HighlightsSection />
        </Suspense>

        {/* ─── Client Testimonials / Reviews Carousel ─────────────────────────────── */}
        <Suspense fallback={<section id="testimonials-section" aria-hidden="true" />}>
          <TestimonialsCarousel />
        </Suspense>

        {/* ─── Interactive Showcase Album Gallery Section ─────────────────────────── */}
        <Suspense fallback={<section id="showcase-album-section" aria-hidden="true" />}>
          <ShowcaseSection />
        </Suspense>

        {/* ─── Accordion FAQ Section ─────────────────────────────── */}
        <Suspense fallback={<section id="faq-section" aria-hidden="true" />}>
          <FAQAccordion />
        </Suspense>

        {/* ─── Rates, Planning, and Booking Sections ─────────────────────────────── */}
        <Suspense fallback={<section id="booking-form-section" aria-hidden="true" />}>
          <BookMySit />
        </Suspense>

        {/* ─── Visitor Thoughts & Feedback Section ─────────────────────────────── */}
        <Suspense fallback={<section id="feedback-section" aria-hidden="true" />}>
          <FeedbackSection />
        </Suspense>
      </main>

      {/* ─── Footer Section ─────────────────────────────── */}
      <Footer />
    </div>
  );
}
