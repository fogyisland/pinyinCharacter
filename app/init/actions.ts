'use server';

import { cookies } from 'next/headers';

/**
 * Sets the compatibility-only `setup_completed=1` cookie. The value is not
 * used as a security gate any more — `SetupGuard` verifies setup against the
 * database on every request — but keeping it in sync avoids confusing older
 * tooling that used to read it.
 *
 * Used by EnsureSetupCompletedCookie (a tiny client component mounted
 * alongside AlreadyDoneCard). Server Actions are the only way Next.js
 * 15.5+ allows cookie writes from a server-component page tree.
 */
export async function markSetupCompletedCookie(): Promise<void> {
  (await cookies()).set('setup_completed', '1', {
    path: '/',
    maxAge: 60 * 60 * 24 * 365 * 10, // 10 years
    sameSite: 'lax',
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
  });
}
