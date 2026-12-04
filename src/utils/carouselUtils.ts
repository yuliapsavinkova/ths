import { useState, useEffect, useRef, useCallback } from 'react';

export function useCarousel(itemCount: number, resetDependency?: unknown) {
  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const rafIdRef = useRef<number | null>(null);
  const stateRef = useRef({
    canScroll: false,
    isAtStart: true,
    isAtEnd: itemCount <= 1,
    progress: -1,
  });

  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAtStart, setIsAtStart] = useState(true);
  const [isAtEnd, setIsAtEnd] = useState(itemCount <= 1);
  const [canScroll, setCanScroll] = useState(false);

  const measureAndSync = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;

    // 1. Read-only geometric phase (no DOM writes before or between reads)
    const scrollWidth = el.scrollWidth;
    const clientWidth = el.clientWidth;
    const currentScroll = el.scrollLeft;

    const maxScroll = scrollWidth - clientWidth;
    const nextCanScroll = maxScroll > 5;
    const nextIsAtStart = !nextCanScroll || currentScroll <= 10;
    const nextIsAtEnd = !nextCanScroll || currentScroll >= maxScroll - 10;
    const nextProgress = nextCanScroll
      ? Math.min(95, Math.max(0, (currentScroll / maxScroll) * 95))
      : 0;

    // 2. Write-only compositor transform (never invalidates layout)
    if (progressBarRef.current && Math.abs(stateRef.current.progress - nextProgress) > 0.25) {
      progressBarRef.current.style.transform = `translate3d(${nextProgress.toFixed(1)}px, 0, 0)`;
      stateRef.current.progress = nextProgress;
    }

    // 3. Only commit React state when boolean flags actually change
    if (stateRef.current.canScroll !== nextCanScroll) {
      stateRef.current.canScroll = nextCanScroll;
      setCanScroll(nextCanScroll);
    }
    if (stateRef.current.isAtStart !== nextIsAtStart) {
      stateRef.current.isAtStart = nextIsAtStart;
      setIsAtStart(nextIsAtStart);
    }
    if (stateRef.current.isAtEnd !== nextIsAtEnd) {
      stateRef.current.isAtEnd = nextIsAtEnd;
      setIsAtEnd(nextIsAtEnd);
    }
  }, []);

  const handleScroll = useCallback(() => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      measureAndSync();
    });
  }, [measureAndSync]);

  const scrollNext = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const children = Array.from(el.children) as HTMLElement[];
    if (children.length === 0) return;

    // Read all offsets before calling scrollTo
    const currentScroll = el.scrollLeft;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const offsets = children.map((child) => child.offsetLeft);
    const targetOffset = offsets.find((offset) => offset > currentScroll + 30);

    el.scrollTo({
      left: targetOffset !== undefined ? Math.min(targetOffset, maxScroll) : maxScroll,
      behavior: 'smooth',
    });
  }, []);

  const scrollPrev = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const children = Array.from(el.children) as HTMLElement[];
    if (children.length === 0) return;

    // Read all offsets before calling scrollTo
    const currentScroll = el.scrollLeft;
    const offsets = children.map((child) => child.offsetLeft);
    const prevOffsets = offsets.filter((offset) => offset < currentScroll - 30);

    el.scrollTo({
      left: prevOffsets.length > 0 ? Math.max(0, prevOffsets[prevOffsets.length - 1]) : 0,
      behavior: 'smooth',
    });
  }, []);

  // Reset scroll on dependency change (e.g., category switch)
  useEffect(() => {
    if (resetDependency !== undefined && containerRef.current) {
      containerRef.current.scrollLeft = 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
      stateRef.current.progress = 0;
      stateRef.current.isAtStart = true;
      stateRef.current.isAtEnd = itemCount <= 1;
      setScrollProgress(0);
      setActiveIndex(0);
      setIsAtStart(true);
      setIsAtEnd(itemCount <= 1);
    }
  }, [resetDependency, itemCount]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    el.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        handleScroll();
      });
      resizeObserver.observe(el);
    }

    handleScroll();

    return () => {
      el.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [handleScroll, resetDependency, itemCount]);

  return {
    containerRef,
    progressBarRef,
    scrollProgress,
    activeIndex,
    scrollPrev,
    scrollNext,
    handleScroll,
    isAtStart,
    isAtEnd,
    canScroll,
  };
}
