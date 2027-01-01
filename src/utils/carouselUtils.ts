import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';

export interface LoopedItem<T> {
  item: T;
  index: number;
  isClone: boolean;
  key: string;
}

export function getLoopedItems<T>(
  items: T[],
  isLooped: boolean,
  getKey: (item: T) => string,
): LoopedItem<T>[] {
  if (!isLooped || items.length === 0) {
    return items.map((item, index) => ({
      item,
      index,
      isClone: false,
      key: getKey(item),
    }));
  }

  const copies: LoopedItem<T>[] = [];
  for (let copy = 0; copy < 3; copy += 1) {
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      copies.push({
        item,
        index,
        isClone: copy !== 1,
        key: `${copy}-${getKey(item)}`,
      });
    }
  }
  return copies;
}

function getSnapLeft(child: HTMLElement, container: HTMLElement): number {
  const align = window.getComputedStyle(child).scrollSnapAlign;
  if (align.includes('center')) {
    return child.offsetLeft - (container.clientWidth - child.offsetWidth) / 2;
  }
  return child.offsetLeft;
}

function getScrollBehavior(): ScrollBehavior {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  }
  return 'smooth';
}

function jumpTo(el: HTMLElement, left: number) {
  el.classList.add('is-jumping');
  el.scrollLeft = left;
  // Flush layout while scroll-snap-type is disabled so Safari/Chrome commit the jump cleanly
  void el.offsetWidth;
  el.classList.remove('is-jumping');
}

function getPeriod(el: HTMLElement, itemCount: number): number {
  if (itemCount <= 0 || el.children.length !== itemCount * 3) return 0;
  const first = el.children[0] as HTMLElement;
  const middleFirst = el.children[itemCount] as HTMLElement;
  return middleFirst.offsetLeft - first.offsetLeft;
}

export function useCarousel(itemCount: number, resetDependency?: unknown) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rafIdRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const isPointerDownRef = useRef(false);
  const canScrollRef = useRef(false);
  const lastResetDepRef = useRef<unknown>(resetDependency);
  const wasLoopedRef = useRef(false);

  const [canScroll, setCanScroll] = useState(false);

  const isLooped = canScroll && itemCount > 1;

  const measureCanScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el || itemCount <= 1) {
      if (canScrollRef.current) {
        canScrollRef.current = false;
        setCanScroll(false);
      }
      return;
    }

    const clientWidth = el.clientWidth;
    let singleWidth = el.scrollWidth;

    if (el.children.length === itemCount * 3) {
      const period = getPeriod(el, itemCount);
      const gap = parseFloat(window.getComputedStyle(el).columnGap) || 0;
      singleWidth = Math.max(0, period - gap);
    }

    const nextCanScroll = singleWidth > clientWidth + 5;
    if (canScrollRef.current !== nextCanScroll) {
      canScrollRef.current = nextCanScroll;
      setCanScroll(nextCanScroll);
    }
  }, [itemCount]);

  const normalizePosition = useCallback(() => {
    const el = containerRef.current;
    if (!el || !isLooped || isPointerDownRef.current) return;

    const period = getPeriod(el, itemCount);
    if (period <= 0) return;

    const minBound = period * 0.5;
    const maxBound = period * 1.5;
    let target = el.scrollLeft;

    while (target < minBound) {
      target += period;
    }
    while (target >= maxBound) {
      target -= period;
    }

    if (Math.abs(target - el.scrollLeft) > 1) {
      jumpTo(el, target);
    }
  }, [isLooped, itemCount]);

  const scheduleNormalize = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      normalizePosition();
    }, 160);
  }, [normalizePosition]);

  const handleScroll = useCallback(() => {
    if (isLooped) {
      scheduleNormalize();
    }
    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      measureCanScroll();
    });
  }, [isLooped, measureCanScroll, scheduleNormalize]);

  const stepCarousel = useCallback(
    (direction: 1 | -1) => {
      const el = containerRef.current;
      if (!el || itemCount === 0) return;

      const children = Array.from(el.children) as HTMLElement[];
      if (children.length === 0) return;

      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 5) return;

      if (isLooped) {
        const period = getPeriod(el, itemCount);
        if (period > 0) {
          let current = el.scrollLeft;
          if (direction === 1 && current >= period * 1.9) {
            current -= period;
            jumpTo(el, current);
          } else if (direction === -1 && current <= period * 0.1) {
            current += period;
            jumpTo(el, current);
          }
        }
      }

      const currentScroll = el.scrollLeft;
      const offsets = children.map((child) => getSnapLeft(child, el));
      const behavior = getScrollBehavior();

      if (direction === 1) {
        const targetOffset = offsets.find((offset) => offset > currentScroll + 20);
        el.scrollTo({
          left: targetOffset !== undefined ? Math.min(targetOffset, maxScroll) : maxScroll,
          behavior,
        });
      } else {
        const prevOffsets = offsets.filter((offset) => offset < currentScroll - 20);
        el.scrollTo({
          left: prevOffsets.length > 0 ? Math.max(0, prevOffsets[prevOffsets.length - 1]) : 0,
          behavior,
        });
      }
    },
    [isLooped, itemCount],
  );

  const scrollNext = useCallback(() => stepCarousel(1), [stepCarousel]);
  const scrollPrev = useCallback(() => stepCarousel(-1), [stepCarousel]);

  // Position cleanly on the real middle set before paint when looping activates or category changes
  useLayoutEffect(() => {
    const el = containerRef.current;
    const resetChanged = lastResetDepRef.current !== resetDependency;
    lastResetDepRef.current = resetDependency;

    if (!el) return;

    if (isLooped && el.children.length === itemCount * 3) {
      if (!wasLoopedRef.current || resetChanged) {
        const firstReal = el.children[itemCount] as HTMLElement;
        jumpTo(el, Math.max(0, getSnapLeft(firstReal, el)));
      }
    } else if (resetChanged || wasLoopedRef.current) {
      jumpTo(el, 0);
    }

    wasLoopedRef.current = isLooped;
  }, [isLooped, itemCount, resetDependency]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleScrollEnd = () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      normalizePosition();
    };

    const handlePointerDown = () => {
      isPointerDownRef.current = true;
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };

    const handlePointerUp = () => {
      isPointerDownRef.current = false;
      if (isLooped) {
        scheduleNormalize();
      }
    };

    const handleResize = () => {
      if (rafIdRef.current !== null) return;
      rafIdRef.current = window.requestAnimationFrame(() => {
        rafIdRef.current = null;
        measureCanScroll();
        if (isLooped) {
          normalizePosition();
        }
      });
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    el.addEventListener('scrollend', handleScrollEnd, { passive: true });
    el.addEventListener('pointerdown', handlePointerDown, { passive: true });
    el.addEventListener('touchstart', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerUp, { passive: true });
    window.addEventListener('touchend', handlePointerUp, { passive: true });
    window.addEventListener('touchcancel', handlePointerUp, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        handleResize();
      });
      resizeObserver.observe(el);
    }

    measureCanScroll();

    return () => {
      el.removeEventListener('scroll', handleScroll);
      el.removeEventListener('scrollend', handleScrollEnd);
      el.removeEventListener('pointerdown', handlePointerDown);
      el.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('touchend', handlePointerUp);
      window.removeEventListener('touchcancel', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };
  }, [handleScroll, isLooped, measureCanScroll, normalizePosition, scheduleNormalize, resetDependency, itemCount]);

  return {
    containerRef,
    scrollPrev,
    scrollNext,
    canScroll,
    isLooped,
  };
}
