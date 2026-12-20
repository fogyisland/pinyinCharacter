import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';

export function StatCard({
  label,
  value,
  icon: Icon,
  href,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  href?: string;
}) {
  const content = (
    <div className="card-paper flex items-center gap-3 rounded-lg p-4 transition-colors hover:border-seal/40">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-seal/10">
        <Icon className="h-5 w-5 text-seal" />
      </span>
      <div className="min-w-0">
        <div className="text-xs font-medium text-ink-faint">{label}</div>
        <div className="truncate text-2xl font-semibold tracking-tight text-ink tabular-nums">
          {value}
        </div>
      </div>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}
