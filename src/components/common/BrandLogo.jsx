import { useEffect, useState } from 'react';
import { BRAND } from '../../lib/brand';

/**
 * Renders the official Avinya Diagnostics logo when available at
 * /brand/avinya-logo.png. Until the approved logo file is added to that
 * location, it falls back to a clean typographic wordmark (never a
 * fabricated or substituted logo image).
 */
export default function BrandLogo({ variant = 'dark', compact = false }) {
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [variant]);

  if (!logoFailed) {
    return (
      <img
        src="/brand/avinya-logo.png"
        alt="Avinya Diagnostics"
        className="brand-logo-img"
        onError={() => setLogoFailed(true)}
      />
    );
  }

  return (
    <span className={`brand-fallback ${variant === 'light' ? 'light' : ''}`}>
      <span className="brand-mark" aria-hidden="true">A</span>
      <span className="brand-text">
        <strong>{BRAND.name}</strong>
        {!compact && <span>{BRAND.slogan}</span>}
      </span>
    </span>
  );
}
