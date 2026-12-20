import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withErrorHandling, badRequest, unauthorized } from '@/lib/api-handler';
import { isSetupRouteEnabled } from '@/lib/setup';
import {
  consumeAdminCredentials,
  peekAdminCredentials,
  restoreAdminCredentials,
  getStateEntry,
} from '@/lib/init-credentials';

/**
 * /init phase 6: create the first admin user. Requires users table (PHASE 1).
 *
 * Body changed from {username, password, email} to {token} — the token was
 * obtained from /api/init/stash-admin in step 2 and is consumed here. The
 * actual credentials never leave the server's in-memory map; the wizard
 * page only sees the token.
 *
 * Idempotent at the consume layer (one-shot) — refuses if token already
 * consumed or expired.
 */
const tokenSchema = z.object({
  token: z
    .string()
    .length(32)
    .regex(/^[0-9a-f]+$/i, 'token must be 32 hex chars'),
});

// Secret-bearing endpoint — must never be HTTP-cached (lesson from Task 5 review)
const NO_STORE = { headers: { 'cache-control': 'no-store' } } as const;

export async function POST(req: NextRequest) {
  return withErrorHandling(async () => {
    if (!(await isSetupRouteEnabled())) {
      return badRequest('setup_disabled', '/init is disabled.', NO_STORE);
    }
    if (!process.env.DATABASE_URL) {
      return badRequest('db_not_configured', 'Configure DATABASE_URL first (Step 1).', NO_STORE);
    }
    const body = await req.json();
    const parsed = tokenSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('invalid_input', 'token required (32 hex chars)', NO_STORE);
    }
    // Peek first, consume last: a token is one-shot, so a failure AFTER
    // consuming it would have destroyed the only copy of the credentials.
    // The peek validates the token cheaply; the consumption happens only
    // once every preflight (below) has passed, and any error thrown AFTER
    // consumption hands the token back so the wizard's retry works.
    if (!peekAdminCredentials(parsed.data.token)) {
      return unauthorized(
        'token_expired',
        'admin credentials token expired or invalid; please re-enter on /init/admin',
        NO_STORE,
      );
    }
    // Preflight WITHOUT touching the token: the two business-level refusals
    // (username already taken, install already has an admin) are checked
    // here so the token survives them. createAdminUser re-checks internally;
    // the duplication is deliberate — these are the exact failures that
    // previously dead-ended the wizard with no token left to retry.
    const { createAdminUser, ensurePreflightForAdminCreation } = await import('@/scripts/init-db');
    const preflightError = await ensurePreflightForAdminCreation();
    if (preflightError) {
      return badRequest(preflightError.code, preflightError.message, NO_STORE);
    }
    // Consume and remember the original expiry so a failure can put the
    // credentials back without extending the TTL.
    const stored = getStateEntry(parsed.data.token);
    const creds = consumeAdminCredentials(parsed.data.token);
    if (!creds) {
      return unauthorized(
        'token_expired',
        'admin credentials token expired or invalid; please re-enter on /init/admin',
        NO_STORE,
      );
    }
    try {
      const stats = await createAdminUser({
        username: creds.username,
        password: creds.password,
        email: creds.email,
      });
      return NextResponse.json({ ok: true, data: stats }, NO_STORE);
    } catch (error) {
      // The token is already consumed; without this hand-back the retry
      // button would replay a dead token and the operator would be forced
      // back to step 2 for what may be a transient DB error.
      if (stored) restoreAdminCredentials(parsed.data.token, stored);
      throw error;
    }
  });
}
