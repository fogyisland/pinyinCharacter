import { NextResponse } from 'next/server';
import { withErrorHandling, badRequest } from '@/lib/api-handler';
import { isSetupRouteEnabled, markInitWizardAdminDone } from '@/lib/setup';

/**
 * /init phase 2: seed app_config defaults (ai.* + tts.* + era fonts).
 * Idempotent — era fonts always upsert, ai/tts skip if app_config already has rows.
 *
 * Also back-fills the wizard's step-2 marker (`setup.wizard.admin_done`).
 * The marker CANNOT be written in step 2 (app_config does not exist yet),
 * and the doc contract on /api/init/admin promises "step 3 re-writes the
 * marker once it has created the table". The current orchestration calls
 * `seed`, not the old `run-seed` that did this — so without this hook the
 * promise silently broke: an install whose step 3 failed later (e.g. in
 * `seed`) would re-show the step-2 form on every revisit even though the
 * admin credentials were already accepted. `init-app-config` is the first
 * phase that guarantees the app_config table exists, so it is the right
 * place. Best-effort: a failure here must not fail the phase, the marker
 * is a convenience, not data.
 */
export async function POST() {
  return withErrorHandling(async () => {
    if (!(await isSetupRouteEnabled())) {
      return badRequest('setup_disabled', '/init is disabled.');
    }
    if (!process.env.DATABASE_URL) {
      return badRequest('db_not_configured', 'Configure DATABASE_URL first (Step 1).');
    }
    const { initAppConfig } = await import('@/scripts/init-db');
    const stats = await initAppConfig();
    // Best-effort marker back-fill (see doc block above). `false` here is
    // fine — the table exists by now, so it should be true; but a failure
    // is not worth failing the phase over.
    await markInitWizardAdminDone().catch(() => false);
    return NextResponse.json({ ok: true, data: stats });
  });
}
