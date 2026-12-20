'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  AudioLines,
  BarChart3,
  Bell,
  BookOpen,
  CalendarClock,
  CaseUpper,
  ClipboardCheck,
  Crown,
  Database,
  Download,
  KeyRound,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Mic,
  Route,
  ScrollText,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Type,
  Users,
  Volume2,
} from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  /** Match the path exactly — used by the pages that have sub-pages. */
  exact?: boolean;
  /** Only shown outside production. */
  devOnly?: boolean;
  /** The icon shown before the label. */
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/**
 * The admin's navigation.
 *
 * The groups are the sections an operator thinks in: what is the site
 * doing (概览), what the site offers the outside world through AI (AI 与
 * MCP), what keeps it running (运维), who uses it (用户), what it holds
 * (内容), how the site itself is set up (站点) and how it talks to the
 * outside world (通讯). Every entry carries an icon, because a
 * twenty-item list of identical text is slow to scan — and the icon is
 * what tells two same-length labels apart at a glance.
 *
 * The MCP service has a group of its own, next to the AI settings. It is
 * not one user's page: it is the site's own machine-readable surface,
 * and the operator's job there is not "manage a user" but "manage the
 * service and the tokens that reach it".
 */
export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    label: '概览',
    items: [{ href: '/admin', label: '仪表盘', exact: true, icon: LayoutDashboard }],
  },
  {
    label: 'AI 与 MCP',
    items: [
      { href: '/admin/ai', label: 'AI', icon: Sparkles },
      { href: '/admin/mcp', label: 'MCP 管理', icon: KeyRound },
    ],
  },
  {
    label: '运维',
    items: [
      { href: '/admin/init', label: '初始化检查', icon: ClipboardCheck },
      { href: '/admin/settings/setup', label: '初始化路由', icon: Route },
      { href: '/admin/scheduler', label: '定期更新', exact: true, icon: CalendarClock },
      { href: '/admin/logs', label: '日志', icon: ScrollText },
      { href: '/admin/audit', label: '审计日志', icon: ShieldCheck },
      { href: '/admin/analytics', label: '访问分析', icon: BarChart3 },
    ],
  },
  {
    label: '用户',
    items: [
      { href: '/admin/users', label: '用户', icon: Users },
      { href: '/admin/memberships', label: '会员', icon: Crown },
    ],
  },
  {
    label: '内容',
    items: [
      { href: '/admin/chars', label: '字典 / 字源', icon: BookOpen },
      { href: '/admin/seed', label: '内容种子 / 导入', icon: Database },
      { href: '/admin/settings/fonts', label: '字源字体', icon: Type },
      { href: '/admin/settings/audio', label: '佛经音频', icon: AudioLines },
    ],
  },
  {
    label: '站点',
    items: [
      { href: '/admin/settings/site-url', label: '站点设置', icon: Settings },
      { href: '/admin/downloads', label: '下载', icon: Download },
      { href: '/admin/tts', label: '语音设置', icon: Volume2 },
      { href: '/admin/speech', label: '语音评测', icon: Mic },
      { href: '/admin/settings/webfonts', label: '网站字体', icon: CaseUpper },
    ],
  },
  {
    label: '通讯',
    items: [
      { href: '/admin/email', label: '邮件', exact: true, icon: Mail },
      { href: '/admin/wecom', label: '企业微信', exact: true, icon: MessageSquare },
      { href: '/admin/wechat', label: '微信公众号', exact: true, icon: Send },
      { href: '/admin/email/campaigns', label: '营销邮件', icon: Send },
      { href: '/admin/notes', label: '留言笔记', icon: MessageSquare },
      { href: '/admin/settings/notes', label: '留言通知邮箱', icon: Bell },
    ],
  },
];

/**
 * Whether a nav entry is the one the operator is looking at.
 *
 * The prefix match is bound to a path segment: `/admin/mcp` lights up for
 * `/admin/mcp` and for `/admin/mcp/anything`, but not for
 * `/admin/mcp-something` — a plain `startsWith` would light up the wrong
 * entry there. An entry marked `exact` only lights up for itself, which is
 * what a page with sub-pages needs (`/admin/email` against
 * `/admin/email/campaigns`).
 *
 * The rule lives here, in one place, so the test can assert against it
 * instead of against a copy of it.
 */
export function isNavItemActive(item: NavItem, currentPath: string): boolean {
  if (item.exact) return currentPath === item.href;
  return currentPath === item.href || currentPath.startsWith(`${item.href}/`);
}

function NavLinks({
  items,
  currentPath,
  onNavigate,
}: {
  items: NavItem[];
  currentPath: string;
  onNavigate?: () => void;
}) {
  return (
    <>
      {items.map((item) => {
        const isActive = isNavItemActive(item, currentPath);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? 'page' : undefined}
            data-testid={`admin-nav-item-${item.href}`}
            className={
              // The active row is a filled brand-blue pill on a white
              // surface; the console palette is set in globals.css, so
              // `bg-seal` here is the console's accent (blue-600), not the
              // public site's seal red.
              'flex items-center gap-2.5 px-3 py-1.5 rounded-md text-[13px] whitespace-nowrap transition-colors ' +
              (isActive
                ? 'bg-seal text-white font-medium shadow-sm'
                : 'hover:bg-paper-deep text-ink-soft hover:text-ink')
            }
          >
            <Icon
              className={'h-4 w-4 shrink-0 ' + (isActive ? 'opacity-100' : 'opacity-70')}
              aria-hidden="true"
            />
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

/**
 * One group of the navigation, folded by its title.
 *
 * The groups are the headings of the sidebar, and a heading that cannot
 * be folded is a heading that always costs the same space. Twenty-one
 * entries over seven groups is a column that has to be scrolled; folded,
 * it is seven lines, and the operator opens the one group they need.
 *
 * The group holding the page the operator is looking at is the one that
 * is open — see `AdminSidebar`.
 */
function Section({
  group,
  index,
  currentPath,
  isOpen,
  onToggle,
  onNavigate,
  idPrefix,
}: {
  group: NavGroup;
  index: number;
  currentPath: string;
  isOpen: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
  idPrefix: string;
}) {
  const panelId = `${idPrefix}-group-${index}`;
  return (
    <div className="flex flex-col gap-0.5 mb-2">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={onToggle}
        data-testid={`admin-nav-group-${group.label}`}
        className="flex items-center gap-1.5 px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-faint select-none hover:text-ink-soft transition-colors"
      >
        {isOpen ? (
          <ChevronDown className="h-3 w-3 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
        )}
        {group.label}
      </button>
      {isOpen ? (
        <div id={panelId} className="flex flex-col gap-0.5">
          <NavLinks items={group.items} currentPath={currentPath} onNavigate={onNavigate} />
        </div>
      ) : null}
    </div>
  );
}

export function AdminSidebar({ currentPath }: { currentPath: string }) {
  const isProd = process.env.NODE_ENV === 'production';
  const groups = useMemo(
    () =>
      ADMIN_NAV_GROUPS.map((g) => ({
        ...g,
        items: g.items.filter((item) => !item.devOnly || !isProd),
      })).filter((g) => g.items.length > 0),
    [isProd],
  );

  /**
   * The group that holds the page being looked at.
   *
   * The operator must never have to hunt for where they are: the group
   * of the current page is open, whatever the operator has folded.
   */
  const activeGroupLabel = useMemo(() => {
    for (const group of groups) {
      if (group.items.some((item) => isNavItemActive(item, currentPath))) return group.label;
    }
    return null;
  }, [groups, currentPath]);

  // The groups that are open. The list starts with the current page's
  // group and nothing else: the sidebar is folded, like the catalogue
  // on the MCP page.
  const [openGroups, setOpenGroups] = useState<ReadonlySet<string>>(
    // A SaaS console keeps its navigation visible: all groups start open,
    // instead of the one-group-at-a-time folding the paper-styled sidebar
    // used. The fold controls stay, so an operator with a short screen can
    // still collapse what they do not need.
    () => new Set(groups.map((group) => group.label)),
  );

  // Moving to another page opens the group of that page. The state is
  // adjusted during the render rather than in an effect, so the new
  // group is already open in the same frame — an effect would show the
  // folded sidebar for one frame first.
  const [lastActiveLabel, setLastActiveLabel] = useState(activeGroupLabel);
  if (lastActiveLabel !== activeGroupLabel) {
    setLastActiveLabel(activeGroupLabel);
    if (activeGroupLabel) {
      setOpenGroups((previous) =>
        previous.has(activeGroupLabel) ? previous : new Set([...previous, activeGroupLabel]),
      );
    }
  }

  const toggleGroup = (label: string) => {
    setOpenGroups((previous) => {
      const next = new Set(previous);
      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }
      return next;
    });
  };

  const openAll = () => setOpenGroups(new Set(groups.map((group) => group.label)));
  const closeAll = () => setOpenGroups(new Set<string>());

  const sections = (idPrefix: string, onNavigate?: () => void) => (
    <>
      <div className="flex items-center justify-end gap-1.5 px-3 pb-2 text-[11px]">
        <button
          type="button"
          onClick={openAll}
          className="text-ink-faint hover:text-seal transition-colors"
          disabled={openGroups.size >= groups.length}
        >
          展开全部
        </button>
        <span className="text-ink-faint/40" aria-hidden="true">
          /
        </span>
        <button
          type="button"
          onClick={closeAll}
          className="text-ink-faint hover:text-seal transition-colors"
          disabled={openGroups.size === 0}
        >
          折叠全部
        </button>
      </div>
      {groups.map((group, index) => (
        <Section
          key={group.label}
          group={group}
          index={index}
          currentPath={currentPath}
          isOpen={openGroups.has(group.label)}
          onToggle={() => toggleGroup(group.label)}
          onNavigate={onNavigate}
          idPrefix={idPrefix}
        />
      ))}
    </>
  );

  return (
    /* Desktop rail only. Below md the navigation is a drawer owned by
       AdminShell (whose header carries the trigger), so this component
       renders nothing at all on a phone — that keeps the "where is the
       menu button" question answered in exactly one place. */
    <nav className="hidden w-60 shrink-0 flex-col self-start border-r border-ink/10 bg-paper-soft px-2 pb-16 pt-3 md:flex md:sticky md:top-16 md:max-h-[calc(100vh-4rem)] md:overflow-y-auto">
      {sections('desktop')}
    </nav>
  );
}

/**
 * The navigation list for the mobile drawer, without the rail chrome.
 *
 * Split out so AdminShell can own the drawer's open state and its close
 * button: two components each keeping their own `open` flag is how a
 * console ends up with a drawer that opens from the header but cannot be
 * closed from inside it.
 */
export function AdminMobileNav({
  currentPath,
  onNavigate,
}: {
  currentPath: string;
  onNavigate?: () => void;
}) {
  const isProd = process.env.NODE_ENV === 'production';
  const groups = useMemo(
    () =>
      ADMIN_NAV_GROUPS.map((g) => ({
        ...g,
        items: g.items.filter((item) => !item.devOnly || !isProd),
      })).filter((g) => g.items.length > 0),
    [isProd],
  );
  const [openGroups, setOpenGroups] = useState<ReadonlySet<string>>(
    () => new Set(groups.map((group) => group.label)),
  );
  const toggleGroup = (label: string) => {
    setOpenGroups((previous) => {
      const next = new Set(previous);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };

  return (
    <nav className="flex flex-col">
      {groups.map((group, index) => (
        <Section
          key={group.label}
          group={group}
          index={index}
          currentPath={currentPath}
          isOpen={openGroups.has(group.label)}
          onToggle={() => toggleGroup(group.label)}
          onNavigate={onNavigate}
          idPrefix="mobile"
        />
      ))}
    </nav>
  );
}
