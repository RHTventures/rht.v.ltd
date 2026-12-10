import React from 'react';
import type { BrandEntity } from '../../types/cms';
import { SafeImage } from '../shared/SafeImage';

interface BrandLogoMarkProps {
  brand: BrandEntity;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  inverted?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'w-8 h-8', inner: 'w-4 h-4', img: 'h-5 max-w-[110px]', text: 'text-[11px]', radius: '9px' },
  md: { box: 'w-10 h-10', inner: 'w-5 h-5', img: 'h-7 max-w-[140px]', text: 'text-xs', radius: '11px' },
  lg: { box: 'w-14 h-14', inner: 'w-8 h-8', img: 'h-10 max-w-[170px]', text: 'text-sm', radius: '16px' },
  xl: { box: 'w-16 h-16', inner: 'w-9 h-9', img: 'h-12 max-w-[190px]', text: 'text-base', radius: '18px' },
};

/**
 * Renders the brand's uploaded logoUrl or Relay's signature squircle bezel emblem
 * with a thick luminous accent frame and high-contrast inner core.
 */
export const BrandLogoMark: React.FC<BrandLogoMarkProps> = ({
  brand,
  size = 'md',
  inverted = false,
  className = '',
}) => {
  const cfg = SIZE_MAP[size];

  if (brand.logoUrl) {
    return (
      <span className={`inline-flex items-center shrink-0 ${className}`}>
        <SafeImage
          src={brand.logoUrl}
          alt={`${brand.name} logo`}
          className={`${cfg.img} w-auto object-contain`}
        />
      </span>
    );
  }

  const labelSource = (brand.logoText || brand.name || 'R').trim();
  const initials = labelSource
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 font-mono-tabular font-semibold tracking-wider select-none ${cfg.box} ${className}`}
      style={{
        borderRadius: cfg.radius,
        backgroundColor: inverted ? 'var(--relay-bg)' : 'var(--relay-accent)',
        color: inverted ? '#FFFFFF' : 'var(--relay-on-accent)',
        boxShadow: inverted
          ? '0 10px 28px rgba(6, 13, 31, 0.42)'
          : '0 0 20px var(--relay-stream-glow)',
      }}
      aria-hidden="true"
    >
      <span
        className={`inline-flex items-center justify-center rounded-[5px] ${cfg.inner} ${cfg.text}`}
        style={{
          backgroundColor: 'var(--relay-bg)',
          color: inverted ? '#FFFFFF' : '#FFFFFF',
        }}
      >
        {initials.length <= 2 ? initials : labelSource.slice(0, 2).toUpperCase()}
      </span>
    </span>
  );
};
