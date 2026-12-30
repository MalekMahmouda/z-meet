import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none',
  {
    variants: {
      tone: {
        neutral: 'border-line bg-surface-2 text-muted',
        accent: 'border-accent/25 bg-accent-soft text-accent',
        danger: 'border-danger/25 bg-danger-soft text-danger',
        warning: 'border-warning/30 bg-warning/10 text-warning',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

export function Badge({
  className,
  tone,
  children,
}: { className?: string; children: React.ReactNode } & VariantProps<typeof badgeVariants>): React.ReactElement {
  return <span className={cn(badgeVariants({ tone }), className)}>{children}</span>;
}

export function StatusDot({ tone = 'neutral' }: { tone?: 'neutral' | 'accent' | 'danger' | 'warning' }): React.ReactElement {
  const color =
    tone === 'accent' ? 'bg-accent' : tone === 'danger' ? 'bg-danger' : tone === 'warning' ? 'bg-warning' : 'bg-muted';
  return (
    <span className="relative flex size-1.5">
      {tone === 'accent' ? <span className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-60', color)} /> : null}
      <span className={cn('relative inline-flex size-1.5 rounded-full', color)} />
    </span>
  );
}
