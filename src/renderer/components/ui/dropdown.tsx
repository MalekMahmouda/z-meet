import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu';
import { cn } from '../../lib/cn';

export const Dropdown = DropdownPrimitive.Root;
export const DropdownTrigger = DropdownPrimitive.Trigger;

export function DropdownContent({
  children,
  align = 'end',
  className,
}: {
  children: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  className?: string;
}): React.ReactElement {
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content
        align={align}
        sideOffset={6}
        className={cn(
          'z-50 min-w-48 rounded-[var(--radius-control)] border border-line bg-surface-3 p-1 shadow-xl',
          className,
        )}
      >
        {children}
      </DropdownPrimitive.Content>
    </DropdownPrimitive.Portal>
  );
}

export function DropdownItem({
  children,
  onSelect,
  disabled,
  destructive,
  icon,
}: {
  children: React.ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  icon?: React.ReactNode;
}): React.ReactElement {
  return (
    <DropdownPrimitive.Item
      disabled={disabled}
      onSelect={onSelect}
      className={cn(
        'flex cursor-default select-none items-center gap-2 rounded-md px-2.5 py-1.5 text-[12.5px] outline-none transition-colors',
        'data-[highlighted]:bg-surface-2 data-[disabled]:opacity-40',
        destructive ? 'text-danger data-[highlighted]:bg-danger-soft' : 'text-fg-soft data-[highlighted]:text-fg',
        '[&_svg]:size-3.5',
      )}
    >
      {icon}
      {children}
    </DropdownPrimitive.Item>
  );
}

export function DropdownSeparator(): React.ReactElement {
  return <DropdownPrimitive.Separator className="my-1 h-px bg-line" />;
}

export function DropdownLabel({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <DropdownPrimitive.Label className="px-2.5 pb-1 pt-1.5 text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">
      {children}
    </DropdownPrimitive.Label>
  );
}
