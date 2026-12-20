// @vitest-environment happy-dom
import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import {
  ADMIN_NAV_GROUPS,
  AdminSidebar,
  isNavItemActive,
  type NavItem,
} from '@/components/admin/AdminSidebar';

/**
 * The admin navigation.
 *
 * The sidebar is the map of the whole admin, and a map with a wrong entry
 * sends the operator to a 404. Two things are therefore pinned here:
 *
 *  - every entry points at a page that exists;
 *  - every admin page is reached by exactly one entry, so no page lights
 *    up two items in the sidebar (which is what a missing `exact` on a
 *    parent page used to do — /admin/email lit up both 邮件 and 营销邮件).
 *
 * The second assertion is checked against the pages on disk, not against
 * a hand-written list, so a new page that nobody linked to fails here.
 *
 * The sidebar is also a folded tree: the groups are its headings, they
 * fold, and the group of the page being looked at is always open. That
 * behaviour is pinned below.
 */

afterEach(() => {
  cleanup();
});

const ADMIN_DIR = join(process.cwd(), 'app', 'admin');

/** Every admin route, with the dynamic segments filled in. */
function adminRoutes(): string[] {
  const routes: string[] = [];

  const walk = (dir: string, prefix: string): void => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (!statSync(full).isDirectory()) {
        if (entry === 'page.tsx') routes.push(prefix);
        continue;
      }
      const segment = entry.startsWith('[')
        ? 'sample'
        : entry.startsWith('(')
          ? ''
          : entry;
      const next = segment ? `${prefix}/${segment}` : prefix;
      walk(full, next);
    }
  };

  walk(ADMIN_DIR, '/admin');
  return routes;
}

/** The items of the navigation, flattened. */
function items(): NavItem[] {
  return ADMIN_NAV_GROUPS.flatMap((group) => group.items);
}

/**
 * The items that light up on a path.
 *
 * The rule itself is the component's — `isNavItemActive` — so this test
 * asserts against the code that runs, not against a copy of it. A copy
 * would keep passing after the component changed its mind.
 */
function activeOn(path: string): NavItem[] {
  return items().filter((item) => isNavItemActive(item, path));
}

describe('the admin navigation', () => {
  it('points every entry at a page that exists', () => {
    for (const item of items()) {
      const relative = item.href.replace(/^\/admin/, '').replace(/^\//, '');
      const page = relative
        ? join(ADMIN_DIR, relative, 'page.tsx')
        : join(ADMIN_DIR, 'page.tsx');
      expect(existsSync(page), `${item.href} has no page (${page})`).toBe(true);
    }
  });

  it('never links the same page twice', () => {
    const hrefs = items().map((item) => item.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('gives every entry an icon and a label', () => {
    for (const item of items()) {
      expect(item.label.length, `${item.href} has no label`).toBeGreaterThan(0);
      expect(item.icon, `${item.href} has no icon`).toBeTruthy();
    }
  });

  it('lights up exactly one entry on every admin page', () => {
    for (const route of adminRoutes()) {
      const active = activeOn(route);
      expect(active.map((i) => i.href), `${route} lights up ${active.length} entries`).toHaveLength(
        1,
      );
    }
  });

  it('gives the MCP service a group of its own, next to the AI settings', () => {
    // The MCP endpoint is not one user's page — it is the site's own
    // machine-readable surface. It belongs with the AI settings, not
    // under the user pages, or it reads as a branch of user management.
    const group = ADMIN_NAV_GROUPS.find((g) => g.items.some((i) => i.href === '/admin/mcp'));
    expect(group, 'the MCP entry has no group').toBeTruthy();
    expect(group?.label).toBe('AI 与 MCP');
    const mcp = group?.items.find((i) => i.href === '/admin/mcp');
    expect(mcp?.label).toBe('MCP 管理');
    // The AI settings share that group: one is the site's AI provider,
    // the other is the site's AI door.
    expect(group?.items.some((i) => i.href === '/admin/ai')).toBe(true);
  });

  it('keeps the email entry from lighting up the campaigns page', () => {
    const mail = items().find((i) => i.href === '/admin/email');
    expect(mail?.exact).toBe(true);
    expect(activeOn('/admin/email/campaigns').map((i) => i.href)).toEqual(['/admin/email/campaigns']);
  });

  it('keeps the dashboard from lighting up every other page', () => {
    const dashboard = items().find((i) => i.href === '/admin');
    expect(dashboard?.exact).toBe(true);
  });

  it('lights an entry up only on a path segment boundary', () => {
    const mcp = items().find((i) => i.href === '/admin/mcp');
    expect(mcp).toBeTruthy();
    expect(isNavItemActive(mcp!, '/admin/mcp')).toBe(true);
    expect(isNavItemActive(mcp!, '/admin/mcp/anything')).toBe(true);
    // A sibling whose name merely starts with the same letters is a
    // different page — it must not light the MCP entry up.
    expect(isNavItemActive(mcp!, '/admin/mcp-something')).toBe(false);
  });
});

/**
 * The sidebar's folding behaviour.
 *
 * A SaaS console keeps its navigation visible, so every group starts
 * OPEN: the operator should be able to jump between sections without
 * first uncovering the section list. The fold controls still exist, and
 * an operator with a short screen folds what they do not need — that is
 * what the "折叠全部" / a group heading is for.
 *
 * The group holding the current page is always among the open ones, so
 * "where am I" is never hidden behind a fold.
 */
describe('the console sidebar', () => {
  it('shows every group as a heading', () => {
    render(<AdminSidebar currentPath="/admin" />);
    for (const group of ADMIN_NAV_GROUPS) {
      expect(screen.getByTestId(`admin-nav-group-${group.label}`)).toBeInTheDocument();
    }
  });

  it('starts with every group expanded', () => {
    render(<AdminSidebar currentPath="/admin" />);
    // Every entry of every group is visible from the start.
    for (const group of ADMIN_NAV_GROUPS) {
      for (const item of group.items) {
        expect(screen.getByTestId(`admin-nav-item-${item.href}`)).toBeInTheDocument();
      }
    }
    const heading = screen.getByTestId('admin-nav-group-运维');
    expect(heading).toHaveAttribute('aria-expanded', 'true');
  });

  it('keeps the current page visible on every route', () => {
    // The active entry must always be on screen — a nav that hides the
    // page you are on is a nav you cannot use.
    for (const path of ['/admin/mcp', '/admin/users', '/admin/logs', '/admin/settings/setup']) {
      const { unmount } = render(<AdminSidebar currentPath={path} />);
      expect(screen.getByTestId(`admin-nav-item-${path}`)).toBeInTheDocument();
      unmount();
    }
  });

  it('folds and unfolds a group by its heading', () => {
    render(<AdminSidebar currentPath="/admin" />);
    const heading = screen.getByTestId('admin-nav-group-运维');

    expect(heading).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(heading);
    expect(heading).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('admin-nav-item-/admin/logs')).toBeNull();

    fireEvent.click(heading);
    expect(heading).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('admin-nav-item-/admin/logs')).toBeInTheDocument();
  });

  it('opens and folds every group at once', () => {
    render(<AdminSidebar currentPath="/admin" />);

    fireEvent.click(screen.getByRole('button', { name: '折叠全部' }));
    expect(screen.queryByTestId('admin-nav-item-/admin')).toBeNull();
    expect(screen.queryByTestId('admin-nav-item-/admin/logs')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '展开全部' }));
    for (const group of ADMIN_NAV_GROUPS) {
      for (const item of group.items) {
        expect(screen.getByTestId(`admin-nav-item-${item.href}`)).toBeInTheDocument();
      }
    }
  });

  it('follows the operator to another page', () => {
    const { rerender } = render(<AdminSidebar currentPath="/admin" />);
    expect(screen.getByTestId('admin-nav-item-/admin/users')).toBeInTheDocument();

    rerender(<AdminSidebar currentPath="/admin/users" />);
    expect(screen.getByTestId('admin-nav-item-/admin/users')).toBeInTheDocument();
  });
});
