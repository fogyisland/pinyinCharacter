'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { AdminSidebar, AdminMobileNav, ADMIN_NAV_GROUPS, isNavItemActive } from './AdminSidebar';

/**
 * The console frame: a sticky header, a sticky navigation rail on the
 * left, and the page content on a soft slate canvas.
 *
 * The shell is deliberately different from the public site's layout. The
 * public site is a reading page — a wide header, a centred column, footer
 * links. The console is a workspace: the chrome stays out of the way, the
 * current section is always named in the header, and the canvas is wider
 * because a table wants the width.
 *
 * `adm-surface` on the outer div is what switches the whole palette: the
 * console tokens (slate + blue) are declared under that selector in
 * globals.css, so every Tailwind utility inside inherits them. Nothing in
 * this component hard-codes a colour.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname() ?? '/admin';
  const [mobileOpen, setMobileOpen] = useState(false);

  // The label of the section the operator is in, for the header's
  // breadcrumb-ish title. Walks the same nav table the sidebar renders,
  // so the two can never disagree.
  const currentLabel = (() => {
    for (const group of ADMIN_NAV_GROUPS) {
      for (const item of group.items) {
        if (isNavItemActive(item, path)) return item.label;
      }
    }
    return '管理后台';
  })();

  return (
    <div className="adm-surface min-h-screen bg-paper">
      {/* Console header: sticky, white, hairline bottom. The public site's
          marketing header is NOT rendered here — the console owns its own
          chrome, which is the whole point of a separate admin surface. */}
      <header className="sticky top-0 z-30 h-16 border-b border-ink/10 bg-paper-soft/95 backdrop-blur supports-[backdrop-filter]:bg-paper-soft/80">
        <div className="flex h-full items-center gap-3 px-4 md:gap-4 md:px-6">
          {/* Mobile menu trigger. Below md the nav is a drawer, so this is
              the only way in; at md and up the rail is always visible and
              the button disappears. */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="-ml-1 rounded-md p-2 text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink md:hidden"
            aria-label="打开菜单"
          >
            <Menu size={20} />
          </button>

          <Link
            href="/admin"
            className="flex shrink-0 items-center gap-2 text-[15px] font-semibold tracking-tight text-ink transition-colors hover:text-seal"
          >
            <span
              aria-hidden="true"
              className="grid h-7 w-7 place-items-center rounded-md bg-seal text-[13px] font-bold text-white"
            >
              韵
            </span>
            <span className="hidden sm:inline">字·韵 · 控制台</span>
          </Link>

          <span aria-hidden="true" className="hidden text-ink-faint/40 sm:inline">
            /
          </span>
          <span className="truncate text-sm text-ink-soft">{currentLabel}</span>

          <div className="ml-auto flex items-center gap-1">
            <Link
              href="/"
              className="rounded-md px-3 py-1.5 text-[13px] text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink"
            >
              查看站点
            </Link>
          </div>
        </div>
      </header>

      <div className="flex">
        <AdminSidebar currentPath={path} />
        <main id="main" className="min-w-0 flex-1 px-4 py-5 md:px-6 md:py-6">
          <div className="mx-auto max-w-[1600px]">{children}</div>
        </main>
      </div>

      {/* Mobile drawer, owned by the shell so the trigger and the panel
          live in the same component (no cross-component open state). */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="absolute left-0 top-0 h-full w-72 max-w-[calc(100vw-2rem)] overflow-y-auto bg-paper-soft p-4 shadow-paper-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-base font-semibold text-ink">管理后台</span>
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="关闭菜单"
                className="-mr-2 rounded-md p-2 text-ink-soft transition-colors hover:bg-paper-deep"
              >
                <X size={20} />
              </button>
            </div>
            <AdminMobileNav currentPath={path} onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}