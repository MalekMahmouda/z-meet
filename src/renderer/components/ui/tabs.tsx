import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '../../lib/cn';

export const Tabs = TabsPrimitive.Root;

export function TabsList({ children, className }: { children: React.ReactNode; className?: string }): React.ReactElement {
  return (
    <TabsPrimitive.List
      className={cn('inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-line bg-surface-2 p-1', className)}
    >
      {children}
    </TabsPrimitive.List>
  );
}

export function TabsTrigger({ value, children }: { value: string; children: React.ReactNode }): React.ReactElement {
  return (
    <TabsPrimitive.Trigger
      value={value}
      className={cn(
        'rounded-md px-3 py-1.5 text-[12.5px] font-medium text-muted transition-colors',
        'hover:text-fg-soft data-[state=active]:bg-surface data-[state=active]:text-fg data-[state=active]:shadow-sm',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
      )}
    >
      {children}
    </TabsPrimitive.Trigger>
  );
}

export function TabsContent({ value, children, className }: { value: string; children: React.ReactNode; className?: string }): React.ReactElement {
  return (
    <TabsPrimitive.Content value={value} className={cn('mt-5 focus-visible:outline-none', className)}>
      {children}
    </TabsPrimitive.Content>
  );
}
