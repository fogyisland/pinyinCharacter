import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { isSetupComplete } from '@/lib/setup';
import { EnsureSetupCompletedCookie } from './EnsureSetupCompletedCookie';

export const dynamic = 'force-dynamic';

/** RSC orchestrator for /init. Decides which of 3 wizard screens to show
 *  (or the locked card).
 *
 *  The `setup_completed` cookie is now compatibility-only: middleware no
 *  longer gates on it and `SetupGuard` always asks the database. We still
 *  set it from the tiny client sibling (Next.js 15.5+ forbids `cookies().set()`
 *  in a server component) so older tooling and deployments that inspect it
 *  keep working.
 */
export default async function InitOrchestrator() {
  if (await isSetupComplete()) {
    return (
      <>
        <EnsureSetupCompletedCookie />
        <AlreadyDoneCard />
      </>
    );
  }
  // Not yet complete: drop into step 1. The /init/db page itself does
  // prerequisite checks (DATABASE_URL → redirect to /init/admin, etc).
  redirect('/init/db');
}

function AlreadyDoneCard() {
  return (
    <div className="mx-auto max-w-2xl py-8">
      <div className="rounded-md border border-green-300 bg-green-50 p-6 text-center">
        <Check className="mx-auto h-12 w-12 text-green-700" />
        <h2 className="mt-3 text-lg font-medium text-ink">系统已初始化完成</h2>
        <p className="mt-1 text-sm text-ink-soft">首次部署已完成,此页面已自动锁定。</p>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-md bg-seal px-6 py-2 text-white hover:bg-seal/80"
        >
          前往登录 →
        </Link>
      </div>
    </div>
  );
}
