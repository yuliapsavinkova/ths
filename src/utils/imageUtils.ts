const CUSTOM_WIDTH_MAP: Record<string, { sm: string; smW: number; lgW: number }> = {
  '/images/daisy.webp': { sm: '/images/daisy-sm.webp', smW: 540, lgW: 960 },
  '/images/randal.webp': { sm: '/images/randal-sm.webp', smW: 600, lgW: 864 },
  '/images/rufus-video.webp': { sm: '/images/rufus-video-sm.webp', smW: 540, lgW: 720 },
  '/images/pepper-video.webp': { sm: '/images/pepper-video-sm.webp', smW: 540, lgW: 1080 },
  '/images/tuffy-nap.webp': { sm: '/images/tuffy-nap-sm.webp', smW: 540, lgW: 720 },
};

export function getResponsiveSrcSet(src: string): string {
  const custom = CUSTOM_WIDTH_MAP[src];
  if (custom) {
    return `${custom.sm} ${custom.smW}w, ${src} ${custom.lgW}w`;
  }
  if (src.startsWith('/images/') && src.endsWith('.webp')) {
    const smSrc = src.replace(/\.webp$/, '-sm.webp');
    return `${smSrc} 600w, ${src} 900w`;
  }
  return src;
}
