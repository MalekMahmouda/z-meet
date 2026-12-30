import { cn } from '../../lib/cn';

/** Z-Meet's own mark: a cut-corner plate with a signal arc behind the Z. */
export function BrandMark({ size = 30, className }: { size?: number; className?: string }): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <defs>
        <linearGradient id="zmeet-mark" x1="3" y1="1" x2="29" y2="31" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0.72" />
        </linearGradient>
      </defs>
      <rect x="1.25" y="1.25" width="29.5" height="29.5" rx="9" stroke="url(#zmeet-mark)" strokeOpacity="0.5" strokeWidth="1.5" />
      <path
        d="M10.5 11.2c2.9-2.1 7.9-1.9 10.7.6"
        stroke="url(#zmeet-mark)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      <path d="M10.2 13.6h11.4l-7.1 8.6h7.3" stroke="url(#zmeet-mark)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BrandLockup({ compact = false }: { compact?: boolean }): React.ReactElement {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark size={compact ? 26 : 30} />
      <div className="leading-none">
        <div className="text-[15px] font-semibold tracking-[-0.01em] text-fg">Z-Meet</div>
        {!compact ? <div className="mt-1 whitespace-nowrap text-[9.5px] font-medium tracking-[0.01em] text-muted">Connect. Collaborate. Secure.</div> : null}
      </div>
    </div>
  );
}
