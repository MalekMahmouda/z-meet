export function Kbd({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-line bg-surface-3 px-1.5 font-sans text-[10.5px] font-medium text-muted">
      {children}
    </kbd>
  );
}
