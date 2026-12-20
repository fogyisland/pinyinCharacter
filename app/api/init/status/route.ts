import { NextResponse } from 'next/server';
import { isSetupComplete } from '@/lib/setup';

/**
 * Public status endpoint used by the /init wizard. Only the single boolean the
 * UI needs is exposed: `routeEnabled` used to reveal whether the unauthenticated
 * .env-rewriting endpoints were open, and `adminDone` revealed whether the
 * install was still in its vulnerable first-run window. Neither is consumed by
 * any client component.
 *
 * no-store: every other /api/init route carries it, and this one flips from
 * false to true the moment the wizard completes — a proxy or browser that
 * cached the "not complete" answer would keep telling the world setup is
 * unfinished long after it finished.
 */
export async function GET() {
  return NextResponse.json(
    { ok: true, data: { setupComplete: await isSetupComplete() } },
    { headers: { 'cache-control': 'no-store' } },
  );
}
