import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

const TONE_CLASS: Record<BadgeTone, string> = {
  // Console pills: a very light tint with a matching hairline and darker
  // text — the shape every SaaS console uses for a state label. The tones
  // resolve against the `.adm-surface` tokens, so "danger" is a true red
  // that cannot be confused with the accent.
  neutral: 'bg-paper-deep text-ink-soft border-ink/15',
  primary: 'bg-seal/10 text-seal border-seal/25',
  success: 'bg-success/10 text-success border-success/25',
  warning: 'bg-warning/10 text-warning border-warning/30',
  danger: 'bg-danger/10 text-danger border-danger/25',
  info: 'bg-info/10 text-info border-info/25',
};

export interface StatusBadgeProps {
  /** The badge's tone. Defaults to neutral. */
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

/**
 * A small status pill.
 *
 * The admin pages spelled their status pills out by hand, and they were
 * not even in the same palette: the users page used `bg-seal/15 text-seal`
 * for both "管理员" and "禁用", the notes page used Tailwind's default
 * `text-red-600` and `text-green-700`, and the AI page used `bg-green-100`.
 * A reader could not tell the states apart by colour.
 *
 * The six tones are drawn from the site's own tokens — ink, seal, and the
 * success / warning / danger / info hues declared in `globals.css` — so the
 * pills sit in the same palette as the rest of the page.
 */
export function StatusBadge({ tone = 'neutral', children, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium leading-5 whitespace-nowrap ${TONE_CLASS[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
