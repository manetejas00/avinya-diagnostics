/**
 * Frontend feature flags (build-time, Vite).
 *
 * TRACKING_COMING_SOON
 *   true  (default) â€” customers see the "Tracking System Coming Soon" page at /track.
 *   false           â€” the original customer-facing tracking lookup interface is shown again.
 *
 * Set VITE_TRACKING_COMING_SOON=false (or edit the default below) and rebuild the
 * frontend to restore tracking. No tracking code, route, API or database change is
 * required â€” everything stays in the codebase either way.
 */
function readFlag(value, fallback) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return fallback;
  }
  return !['false', '0', 'off', 'no'].includes(String(value).trim().toLowerCase());
}

export const TRACKING_COMING_SOON = readFlag(process.env.NEXT_PUBLIC_TRACKING_COMING_SOON, true);

export default { TRACKING_COMING_SOON };
