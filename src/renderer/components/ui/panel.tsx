import { cn } from '../../lib/cn';

export function Panel({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return (
    <div
      className={cn('rounded-[var(--radius-panel)] border border-line bg-surface panel-shadow', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function PanelHeader({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}): React.ReactElement {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-5 pt-5 pb-4', className)}>
      <div className="flex items-start gap-3">
        {icon ? <div className="mt-0.5 text-accent [&_svg]:size-4">{icon}</div> : null}
        <div>
          <h2 className="text-[13px] font-semibold tracking-[0.01em] text-fg">{title}</h2>
          {description ? <p className="mt-1 max-w-prose text-xs leading-relaxed text-muted">{description}</p> : null}
        </div>
      </div>
      {action}
    </div>
  );
}

export function PanelBody({ className, children }: { className?: string; children: React.ReactNode }): React.ReactElement {
  return <div className={cn('px-5 pb-5', className)}>{children}</div>;
}

export function PanelDivider(): React.ReactElement {
  return <div className="h-px w-full bg-line" />;
}
