/**
 * Z-Meet's hero artwork: a wireframe globe inside a technical grid, drawn in
 * SVG so it stays crisp at any window size and follows the theme accent.
 */
export function HeroBackdrop({ className }: { className?: string }): React.ReactElement {
  const meridians = Array.from({ length: 7 }, (_, index) => index);
  const parallels = Array.from({ length: 5 }, (_, index) => index);

  return (
    <svg
      viewBox="0 0 520 300"
      className={className}
      aria-hidden="true"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="hero-glow" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
          <stop offset="65%" stopColor="var(--accent)" stopOpacity="0.04" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hero-line" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.08" />
        </linearGradient>
        <clipPath id="hero-clip">
          <rect width="520" height="300" rx="14" />
        </clipPath>
      </defs>

      <g clipPath="url(#hero-clip)">
        <rect width="520" height="300" fill="url(#hero-glow)" />
        {Array.from({ length: 14 }, (_, index) => (
          <line
            key={`v-${index}`}
            x1={index * 40}
            y1="0"
            x2={index * 40}
            y2="300"
            stroke="var(--grid-line)"
            strokeWidth="1"
          />
        ))}
        {Array.from({ length: 8 }, (_, index) => (
          <line
            key={`h-${index}`}
            x1="0"
            y1={index * 40}
            x2="520"
            y2={index * 40}
            stroke="var(--grid-line)"
            strokeWidth="1"
          />
        ))}

        <g transform="translate(372 148)">
          <circle r="96" stroke="url(#hero-line)" strokeWidth="1.2" />
          <circle r="72" stroke="url(#hero-line)" strokeWidth="1" strokeOpacity="0.7" />
          <circle r="44" stroke="url(#hero-line)" strokeWidth="1" strokeOpacity="0.5" />
          {parallels.map((index) => {
            const y = -84 + index * 42;
            const width = Math.sqrt(Math.max(0, 96 * 96 - y * y));
            return <line key={`p-${index}`} x1={-width} y1={y} x2={width} y2={y} stroke="url(#hero-line)" strokeWidth="0.9" strokeOpacity="0.55" />;
          })}
          {meridians.map((index) => {
            const rx = 96 * Math.cos((index / 7) * Math.PI);
            return <ellipse key={`m-${index}`} rx={Math.abs(rx)} ry="96" stroke="url(#hero-line)" strokeWidth="0.9" strokeOpacity="0.5" />;
          })}
          <circle r="3" fill="var(--accent)" />
        </g>

        <g stroke="url(#hero-line)" strokeWidth="1" strokeOpacity="0.4">
          <path d="M0 236h120l18-18h96" />
          <path d="M0 262h84l22-26h64" />
          <path d="M520 74h-96l-16 16h-72" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Z-Meet's hero figure: a hooded operator at a bank of monitors, seen from
 * behind. Original SVG artwork. The hood is a separate shape with a crown
 * peak, fabric folds and an accent rim light so it reads as a hood, not a
 * silhouette blob.
 */
export function HeroFigure({ className }: { className?: string }): React.ReactElement {
  return (
    <svg viewBox="0 0 340 220" className={className} aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="figure-screen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.5" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id="figure-body" x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#122019" />
          <stop offset="55%" stopColor="#0a1310" />
          <stop offset="100%" stopColor="#040807" />
        </linearGradient>
        <linearGradient id="figure-hood" x1="0.15" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#1d2f26" />
          <stop offset="55%" stopColor="#0c1713" />
          <stop offset="100%" stopColor="#060d0b" />
        </linearGradient>
        <linearGradient id="figure-rim" x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.95" />
          <stop offset="50%" stopColor="var(--accent)" stopOpacity="0.4" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.04" />
        </linearGradient>
        <radialGradient id="figure-glow" cx="50%" cy="42%" r="58%">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <filter id="figure-soft" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      <ellipse cx="170" cy="120" rx="156" ry="96" fill="url(#figure-glow)" />

      {/* monitor bank */}
      <g>
        <rect x="4" y="70" width="84" height="52" rx="4" fill="url(#figure-screen)" stroke="var(--accent)" strokeOpacity="0.4" />
        <rect x="252" y="70" width="84" height="52" rx="4" fill="url(#figure-screen)" stroke="var(--accent)" strokeOpacity="0.4" />
        <rect x="98" y="44" width="144" height="82" rx="6" fill="url(#figure-screen)" stroke="var(--accent)" strokeOpacity="0.55" />
        {Array.from({ length: 7 }, (_, index) => (
          <line
            key={`code-${index}`}
            x1={110 + (index % 3) * 10}
            y1={58 + index * 9}
            x2={212 - (index % 4) * 16}
            y2={58 + index * 9}
            stroke="var(--accent)"
            strokeOpacity={0.28 + index * 0.03}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        ))}
        <rect x="16" y="82" width="54" height="3" rx="1.5" fill="var(--accent)" fillOpacity="0.3" />
        <rect x="16" y="92" width="38" height="3" rx="1.5" fill="var(--accent)" fillOpacity="0.2" />
        <rect x="262" y="82" width="46" height="3" rx="1.5" fill="var(--accent)" fillOpacity="0.3" />
        <rect x="262" y="92" width="32" height="3" rx="1.5" fill="var(--accent)" fillOpacity="0.2" />
      </g>

      {/* backlight behind the hood */}
      <ellipse cx="170" cy="84" rx="48" ry="42" fill="var(--accent)" fillOpacity="0.14" filter="url(#figure-soft)" />

      {/* shoulders and back */}
      <path
        d="M80 212c4-40 32-64 68-71h44c36 7 64 31 68 71Z"
        fill="url(#figure-body)"
        stroke="url(#figure-rim)"
        strokeWidth="1.3"
      />

      {/* hood, seen from behind: crown peak, then fabric falling to the shoulders */}
      <path
        d="M170 48c-18 0-30 15-32 34-1 13 1 25 6 34 3 6 10 9 26 9s23-3 26-9c5-9 7-21 6-34-2-19-14-34-32-34Z"
        fill="url(#figure-hood)"
        stroke="url(#figure-rim)"
        strokeWidth="1.9"
      />
      {/* crown seams */}
      <path d="M170 48c-10 7-15 18-17 30M170 48c10 7 15 18 17 30" stroke="var(--accent)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M170 50v52" stroke="var(--accent)" strokeOpacity="0.14" strokeWidth="1.1" />
      {/* hood edge highlights */}
      <path d="M140 92c0-22 12-40 30-44" stroke="var(--accent)" strokeOpacity="0.6" strokeWidth="1.5" strokeLinecap="round" />
      {/* neck shadow where the hood meets the shoulders */}
      <path d="M150 128c7 6 13 9 20 9s13-3 20-9" stroke="#03070a" strokeWidth="7" strokeLinecap="round" strokeOpacity="0.85" />
      {/* back folds */}
      <path d="M146 146c-4 18-6 34-7 50M194 146c4 18 6 34 7 50" stroke="var(--accent)" strokeOpacity="0.12" strokeWidth="1.2" />
      {/* the Z mark on the back */}
      <g stroke="var(--accent)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M157 158h26l-26 24h26" strokeOpacity="0.22" strokeWidth="7" filter="url(#figure-soft)" />
        <path d="M157 158h26l-26 24h26" strokeOpacity="0.9" strokeWidth="3.2" />
      </g>
    </svg>
  );
}
