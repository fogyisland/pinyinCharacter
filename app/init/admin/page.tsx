import { redirect } from 'next/navigation';
import { isInitWizardAdminDone } from '@/lib/setup';
import { InitAdminForm } from './InitAdminForm';

export const dynamic = 'force-dynamic';

export default async function InitAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ force?: string }>;
}) {
  if (!process.env.DATABASE_URL) {
    redirect('/init/db');
  }
  const { force } = await searchParams;
  // The marker-based skip is skipped when ?force=1 is present. Why the
  // escape hatch is needed: /init/execute redirects back here when its
  // sessionStorage has no token (cleared browser, already-consumed
  // credentials) — and this page would redirect forward again on the
  // marker, producing an infinite loop between the two pages.
  if (force !== '1' && (await isInitWizardAdminDone())) {
    // Already submitted step 2 — skip to step 3
    redirect('/init/execute');
  }
  return (
    <div className="mx-auto max-w-2xl py-8">
      <InitAdminForm />
    </div>
  );
}
