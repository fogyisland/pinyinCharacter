'use client';

import { useEffect } from 'react';
import { markSetupCompletedCookie } from './actions';

/**
 * Invisible client component that fires the markSetupCompletedCookie
 * Server Action on mount. The cookie is compatibility-only; the authoritative
 * setup check lives in SetupGuard and never depends on it.
 *
 * Next.js 15.5 forbids `cookies().set()` from server components — the
 * Server Action path is the legitimate workaround.
 */
export function EnsureSetupCompletedCookie() {
  useEffect(() => {
    markSetupCompletedCookie().catch((error: unknown) => {
      // Non-fatal — the locked card still renders and SetupGuard does not
      // depend on the cookie. Log it so a broken cookie write is visible.
      console.debug('[init] could not set the compatibility setup cookie', error);
    });
  }, []);
  return null;
}
