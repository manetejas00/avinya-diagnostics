'use client';

import { useState } from 'react';
import { BRAND } from '@/lib/brand';

/**
 * Renders the official Avinya Diagnostics logo supplied by the company
 * (stored at public/brand/avinya-logo-transparent.png).
 * - default ("dark"): logo + typographic name/slogan for light backgrounds (header/portal)
 * - "light": logo in a white tile for dark surfaces (footer, admin sidebar, auth aside)
 */
export default function BrandLogo({ variant = 'dark', compact = false }) {
  const [failed, setFailed] = useState(false);
  const logoSrc = '/brand/avinya-logo-transparent.png';

  if (variant === 'light') {
    return (
      <span className="brand-logo-tile" aria-label={`${BRAND.name} logo`}>
        {failed ? (
          <span className="brand-mark" aria-hidden="true">A</span>
        ) : (
          <img
            src={logoSrc}
            alt={`${BRAND.name} logo`}
            width="512"
            height="512"
            className="brand-logo-img"
            onError={() => setFailed(true)}
          />
        )}
      </span>
    );
  }

  return (
    <span className="brand-lockup">
      {failed ? (
        <span className="brand-mark" aria-hidden="true">A</span>
      ) : (
        <img
          src={logoSrc}
          alt={`${BRAND.name} logo`}
          width="512"
          height="512"
          className="brand-logo-img"
          onError={() => setFailed(true)}
        />
      )}
      {!compact && (
        <span className="brand-text">
          <strong>{BRAND.name}</strong>
          <span>{BRAND.slogan}</span>
        </span>
      )}
    </span>
  );
}
