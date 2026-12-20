import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import { getSetupState } from '@/lib/setup';

/**
 * Server-component gate for "has this install been initialized yet?".
 *
 * Sits inside the root layout, next to ActivationGuard, and is the ONLY
 * setup gate. Middleware used to redirect every cookieless request to /init;
 * that sent crawlers and first-time visitors to a robots-disallowed page and
 * made the public site unindexable. Edge middleware cannot run mysql2, so a
 * cookie was never an authoritative signal anyway.
 *
 * `getSetupState()` is the authoritative answer:
 *
 *   'complete'   → render normally
 *   'incomplete' → redirect to /init (the wizard's orchestrator decides
 *                  which screen to show)
 *   'unknown'    → the database could not be reached; render normally.
 *                  Losing the site because the DB blinked is worse than
 *                  showing a half-broken page, and /init cannot help
 *                  either — its first step needs the very DB that is
 *                  unreachable.
 *
 * Loop prevention: /init (and everything under it) is skipped, so the
 * wizard can always render — including the case where the user landed
 * here *because* setup is incomplete.
 */
export async function SetupGuard({ children }: { children: ReactNode }) {
  // The middleware stamps the requested path onto the request headers.
  const h = await headers();
  const pathname = h.get('x-pathname') ?? '';

  // No path known → we cannot tell whether this IS /init, and redirecting
  // blind risks a loop. Render and let the page itself decide.
  if (!pathname) return <>{children}</>;

  // The wizard must always render.
  if (pathname === '/init' || pathname.startsWith('/init/')) {
    return <>{children}</>;
  }

  const state = await getSetupState();
  if (state === 'incomplete') {
    redirect('/init');
  }
  return <>{children}</>;
}
