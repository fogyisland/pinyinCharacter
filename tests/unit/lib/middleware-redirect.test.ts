import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '@/middleware';

function callMiddleware(pathname: string, opts?: { cookie?: string }) {
  const url = `http://localhost${pathname}`;
  const req = new NextRequest(url);
  if (opts?.cookie) req.cookies.set('setup_completed', opts.cookie);
  return middleware(req);
}

async function status(res: Response): Promise<number> {
  return res.status;
}

async function redirectedTo(res: Response): Promise<string | null> {
  // NextResponse.redirect sets the Location header
  return res.headers.get('location') ?? res.headers.get('Location') ?? null;
}

describe('middleware: whitelist', () => {
  it('/init is allowed even without cookie', async () => {
    const res = callMiddleware('/init');
    expect(await status(res)).toBe(200);
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it('/init/db is allowed (wizard itself)', async () => {
    const res = callMiddleware('/init/db');
    expect(await status(res)).toBe(200);
  });

  it('/api/init/db-config is allowed', async () => {
    const res = callMiddleware('/api/init/db-config');
    expect(await status(res)).toBe(200);
  });

  it('/_next/static/foo is allowed', async () => {
    const res = callMiddleware('/_next/static/foo');
    expect(await status(res)).toBe(200);
  });

  it('/favicon.ico is allowed', async () => {
    const res = callMiddleware('/favicon.ico');
    expect(await status(res)).toBe(200);
  });
});

describe('middleware: the MCP endpoint bypasses the setup gate', () => {
  // MCP clients do not carry browser cookies — they present a bearer token
  // instead — so the cookie gate must not send them to the wizard.
  it('/mcp is allowed even without cookie', async () => {
    const res = callMiddleware('/mcp');
    expect(await status(res)).toBe(200);
    expect(await redirectedTo(res)).toBeNull();
  });
});

describe('middleware: static assets bypass the setup gate', () => {
  // A 307 on the render-blocking stylesheet makes the browser fetch /init's
  // HTML as CSS and drop the stylesheet, so the page would render with
  // system fonts. These paths must always pass through.
  const assetPaths = [
    '/font/fonts-sans.css',
    '/font/web/sans/hot.woff2',
    '/fonts/wang-hanzong-lishu.woff2',
    '/strokes/一.json',
    '/logo.png',
    '/logo.svg',
    '/logo-sm.webp',
    '/logo-sm.png',
    '/manifest.json',
    '/robots.txt',
    '/sitemap.xml',
    '/sitemap/ancient.xml',
  ];

  for (const path of assetPaths) {
    it(`${path} is allowed without the setup cookie`, async () => {
      const res = callMiddleware(path);
      expect(await status(res)).toBe(200);
      expect(await redirectedTo(res)).toBeNull();
    });
  }
});

describe('middleware: passes the requested path down to the app', () => {
  // The edge runtime cannot query MySQL, so the root layout's SetupGuard
  // needs the path to know whether it is guarding /init (which must never
  // be redirected, or the wizard would loop). The middleware stamps it
  // onto the request headers — on EVERY pass-through, /init included.
  it('stamps x-pathname when the request passes through', async () => {
    // Cookie present → the gate lets it through (otherwise it would redirect).
    const res = callMiddleware('/login', { cookie: '1' });
    expect(res.headers.get('x-middleware-override-headers')).toContain('x-pathname');
    expect(res.headers.get('x-middleware-request-x-pathname')).toBe('/login');
  });

  it('stamps x-pathname on /init as well', async () => {
    const res = callMiddleware('/init');
    expect(res.headers.get('x-middleware-request-x-pathname')).toBe('/init');
  });

  it('stamps x-pathname on /init sub-pages', async () => {
    const res = callMiddleware('/init/db');
    expect(res.headers.get('x-middleware-request-x-pathname')).toBe('/init/db');
  });
});

describe('middleware: no cookie gate (crawler visibility)', () => {
  // The old gate redirected every cookieless request — including crawlers —
  // to /init, which robots.txt disallows. SetupGuard now performs the
  // authoritative server-side check, so middleware must never redirect.
  it('serves /login to a cookieless request', async () => {
    const res = callMiddleware('/login');
    expect(await status(res)).toBe(200);
    expect(await redirectedTo(res)).toBeNull();
  });

  it('serves / to a cookieless request', async () => {
    const res = callMiddleware('/');
    expect(await status(res)).toBe(200);
    expect(await redirectedTo(res)).toBeNull();
  });

  it('does not care about the value of the compatibility cookie', async () => {
    const res = callMiddleware('/login', { cookie: '0' });
    expect(await status(res)).toBe(200);
    expect(await redirectedTo(res)).toBeNull();
  });
});

describe('middleware: trusted client IP', () => {
  it('replaces a forged x-forwarded-for with the proxy-appended peer', async () => {
    const req = new NextRequest('http://localhost/api/auth/login', {
      headers: { 'x-forwarded-for': '1.2.3.4, 203.0.113.9' },
    });
    const res = middleware(req);
    expect(res.headers.get('x-middleware-request-x-forwarded-for')).toBe('203.0.113.9');
  });

  it('prefers x-real-ip over client-supplied forwarding headers', async () => {
    const req = new NextRequest('http://localhost/api/auth/login', {
      headers: { 'x-forwarded-for': '1.2.3.4', 'x-real-ip': '198.51.100.7' },
    });
    const res = middleware(req);
    expect(res.headers.get('x-middleware-request-x-forwarded-for')).toBe('198.51.100.7');
  });

  it('drops x-forwarded-for when there is no trusted source', async () => {
    const req = new NextRequest('http://localhost/api/auth/login', {
      headers: { 'x-forwarded-for': 'not an ip' },
    });
    const res = middleware(req);
    expect(res.headers.get('x-middleware-request-x-forwarded-for')).toBeNull();
  });
});
