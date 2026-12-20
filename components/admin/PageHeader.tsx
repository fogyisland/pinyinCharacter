import type { ReactNode } from 'react';

export interface PageHeaderProps {
  /** The page title. Rendered in the 楷体 face, like the site's own headings. */
  title: string;
  /** A short line under the title explaining what the page is for. */
  description?: ReactNode;
  /** Buttons or links shown on the right of the header. */
  actions?: ReactNode;
  /** A small label above the title, e.g. "用户". */
  eyebrow?: string;
}

/**
 * The header every admin page opens with.
 *
 * Before this component the 27 admin pages each wrote their own `<h1>`:
 * twenty-four of them used `text-xl font-semibold` with no ink colour,
 * two used the serif face, one used 楷体, and one used `font-bold`. The
 * title also had no shared bottom rule, so the pages drifted apart as soon
 * as the viewport changed.
 *
 * This is the one place that decides what an admin page header looks like.
 * It is the console's type scale: sans, tight tracking, a quiet eyebrow,
 * and actions pushed to the right — a workspace header, not a page title.
 */
export function PageHeader({ title, description, actions, eyebrow }: PageHeaderProps) {
  return (
    <header className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        {eyebrow ? (
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-ink-faint">
            {eyebrow}
          </div>
        ) : null}
        <h1 className="text-xl font-semibold leading-tight tracking-tight text-ink md:text-2xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}
