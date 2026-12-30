import { cn } from '../../lib/cn';

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}): React.ReactElement {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 rounded-[var(--radius-control)] border border-dashed border-line px-6 py-8 text-center', className)}>
      <div className="flex size-9 items-center justify-center rounded-full bg-surface-2 text-muted [&_svg]:size-4">{icon}</div>
      <div>
        <p className="text-[13px] font-medium text-fg-soft">{title}</p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}
