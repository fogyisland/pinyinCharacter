import { NextRequest, NextResponse } from 'next/server';

/**
 * Edge middleware: path stamping + request hardening.
 *
 * There is deliberately NO setup gate here. An earlier version redirected
 * every request without `setup_completed=1` to /init. That cookie is a
 * browser-held hint, so crawlers (and every first-time visitor) were sent a
 * 307 to /init — a path robots.txt disallows — which made the whole public
 * site invisible to search engines. The authoritative check already lives in
 * `components/SetupGuard.tsx`, a server component that can query MySQL and
 * redirects to /init when setup is genuinely incomplete. Middleware only has
 * to hand that guard the requested pathname.
 */

/** Bounded, cheap format check — edge runtime has no `node:net`. */
function isPlausibleIp(value: string): boolean {
  return value.length <= 45 && /^[0-9a-fA-F:.]+$/.test(value);
}

/**
 * Resolve the peer address from headers our own infrastructure controls.
 *
 * `x-forwarded-for` is client-writable: a caller can prepend arbitrary
 * values, so reading its FIRST entry (as this codebase used to do in 25+
 * route handlers) lets anyone get a fresh rate-limit budget on every
 * request. The reverse proxy appends the real peer as the LAST entry, and
 * `x-real-ip` / `cf-connecting-ip` are overwritten by nginx / Cloudflare
 * respectively. We collapse all of that into a single trusted value and
 * overwrite the inbound header before it reaches any route handler.
 */
function trustedClientIp(headers: Headers): string | null {
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp && isPlausibleIp(realIp)) return realIp;

  const cfIp = headers.get('cf-connecting-ip')?.trim();
  if (cfIp && isPlausibleIp(cfIp)) return cfIp;

  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const parts = forwarded
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    const peer = parts[parts.length - 1];
    if (peer && isPlausibleIp(peer)) return peer;
  }
  return null;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const requestHeaders = new Headers(req.headers);

  // Required by SetupGuard: server components cannot read the pathname
  // directly, and the guard must know whether this IS /init (which always
  // renders) before deciding to redirect.
  requestHeaders.set('x-pathname', pathname);

  // Strip client-controlled forwarding headers and replace them with the
  // single address our proxy actually saw. Every `req.headers.get('x-forwarded-for')`
  // in the app therefore reads a value the caller cannot choose.
  const ip = trustedClientIp(requestHeaders);
  if (ip) {
    requestHeaders.set('x-forwarded-for', ip);
  } else {
    requestHeaders.delete('x-forwarded-for');
  }
  requestHeaders.delete('x-real-ip');
  requestHeaders.delete('cf-connecting-ip');

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|font/|fonts/|strokes/|logo\\.png|logo\\.svg|logo-sm\\.webp|logo-sm\\.png|og-default\\.png|manifest\\.json|robots\\.txt|sitemap).*)',
  ],
};
