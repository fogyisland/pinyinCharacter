'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// /init is the setup wizard — it is not site usage, and tracking it would
// mean a page view on an install whose database may not even exist yet.
const EXCLUDE_PREFIXES = ['/admin', '/api', '/_next', '/init'];

export function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname) return;
    if (EXCLUDE_PREFIXES.some((p) => pathname.startsWith(p))) return;
    let cancelled = false;
    const send = () => {
      if (cancelled) return;
      const body = JSON.stringify({ path: pathname });
      // sendBeacon survives unload and does not compete with first-paint
      // resources. Fall back to fetch only on browsers without it.
      if (
        typeof navigator.sendBeacon === 'function' &&
        navigator.sendBeacon('/api/track/pageview', new Blob([body], { type: 'application/json' }))
      ) {
        return;
      }
      void fetch('/api/track/pageview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch((error: unknown) => {
        console.debug('[pageview] could not record the view:', error);
      });
    };
    const schedule = () => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(send, { timeout: 3000 });
      } else {
        window.setTimeout(send, 300);
      }
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener('load', schedule);
    };
  }, [pathname]);
  return null;
}
