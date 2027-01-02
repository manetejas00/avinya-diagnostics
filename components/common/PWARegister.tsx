'use client';

import { useEffect } from 'react';

/**
 * Registers the PWA service worker (/sw.js) in production static exports.
 * Registration failure must never affect page functionality.
 */
export function PWARegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const onLoad = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        /* PWA offline support is progressive enhancement. */
      });
    };
    window.addEventListener('load', onLoad);
    return () => window.removeEventListener('load', onLoad);
  }, []);

  return null;
}
