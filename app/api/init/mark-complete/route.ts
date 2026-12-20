import { NextResponse } from 'next/server';
import { withErrorHandling, badRequest } from '@/lib/api-handler';
import { isSetupRouteEnabled, markSetupComplete } from '@/lib/setup';

/**
 * Phase 3c of /init wizard. Final step — flips setup.completed=true and
 * locks /init. Must run AFTER migrate + initDb succeed.
 *
 * The `setup_completed=1` cookie is kept for compatibility with tooling and
 * older deployments, but it is no longer a security gate: middleware does
 * not read it and `SetupGuard` always asks the database for the truth.
 */
export async function POST() {
  return withErrorHandling(async () => {
    if (!(await isSetupRouteEnabled())) {
      return badRequest('setup_disabled', '/init is disabled.');
    }
    if (!process.env.DATABASE_URL) {
      return badRequest('db_not_configured', 'Configure DATABASE_URL first (Step 1).');
    }
    await markSetupComplete();
    const res = NextResponse.json({ ok: true, data: { completed: true } });
    // 10 years — effectively permanent, but only a hint now. httpOnly keeps
    // it out of `document.cookie` so client-side code cannot fake it.
    res.cookies.set('setup_completed', '1', {
      path: '/',
      maxAge: 60 * 60 * 24 * 365 * 10,
      sameSite: 'lax',
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === 'true',
    });
    return res;
  });
}
