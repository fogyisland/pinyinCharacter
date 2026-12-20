import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { AdminShell } from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

/**
 * The console's layout. It renders ONLY the console frame — no public
 * site header, no footer. The admin is a separate surface from the
 * marketing site: the public header's job is to send visitors to content
 * pages, and an operator does not need those links taking up attention
 * (or vertical space) while working.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    if (auth.reason === 'unauthenticated') redirect('/login');
    else redirect('/?error=forbidden');
  }
  return <AdminShell>{children}</AdminShell>;
}
