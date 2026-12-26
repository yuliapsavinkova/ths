import React from 'react';
import { PawIcon } from './Icons';

export type WatermarkPosition =
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'hero-circle'
  | 'none';

export type WatermarkVariant = 'gold' | 'soft' | 'glow';

export interface PawWatermarkProps {
  position?: WatermarkPosition;
  size?: number | string;
  variant?: WatermarkVariant;
  className?: string;
  id?: string;
}

const getPositionClass = (pos: WatermarkPosition): string => {
  if (pos === 'hero-circle') return 'hero-circle-paw-watermark';
  if (pos === 'none') return '';
  return `paw-watermark-${pos}`;
};

export const PawWatermark: React.FC<PawWatermarkProps> = ({
  position = 'left',
  size = 160,
  variant = 'gold',
  className = '',
  id,
}) => {
  const positionClass = getPositionClass(position);
  const variantClass = `paw-watermark-${variant}`;

  return (
    <div
      className={`paw-watermark ${positionClass} ${variantClass} ${className}`.trim()}
      id={id}
      aria-hidden="true"
    >
      <PawIcon size={size} />
    </div>
  );
};

export type PawTrailDirection = 'up-right' | 'down-right';

export type PawTrailFade = 'in' | 'out';

export interface PawTrailProps {
  direction: PawTrailDirection;
  fade?: PawTrailFade;
  className?: string;
  id?: string;
}

const PAW_SIZES_IN = [44, 48, 52, 56] as const;
const PAW_SIZES_OUT = [56, 52, 48, 44] as const;

export const PawTrail: React.FC<PawTrailProps> = ({
  direction,
  fade = 'in',
  className = '',
  id,
}) => {
  const sizes = fade === 'in' ? PAW_SIZES_IN : PAW_SIZES_OUT;
  const trailDirectionClass = direction === 'up-right' ? 'paw-trail-up' : 'paw-trail-down';
  const fadePrefix = fade === 'in' ? 'paw-fade-in' : 'paw-fade-out';

  return (
    <div
      className={`paw-trail ${trailDirectionClass} ${className}`.trim()}
      id={id}
      aria-hidden="true"
    >
      {sizes.map((size, i) => (
        <span key={i} className={`paw-print paw-step-${i + 1} ${fadePrefix}-${i + 1}`}>
          <PawIcon size={size} />
        </span>
      ))}
    </div>
  );
};

export default PawWatermark;
