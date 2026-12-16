import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: { width: 112, height: 34 },
  md: { width: 136, height: 42 },
  lg: { width: 200, height: 64 },
} as const;

export function BrandLogo({ size = 'sm' }: BrandLogoProps) {
  const dims = SIZE_MAP[size];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: dims.width,
        height: dims.height,
        borderRadius: 10,
        overflow: 'hidden',
        backgroundColor: '#070910',
        border: '1px solid rgba(0, 229, 255, 0.28)',
        boxShadow: '0 0 14px rgba(0, 229, 255, 0.14)',
        flexShrink: 0,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logos/mdc-logo.jpg"
        alt="MDC — Fulfill Your Dreams"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          transform: 'scale(1.55)',
          display: 'block',
        }}
      />
    </span>
  );
}
