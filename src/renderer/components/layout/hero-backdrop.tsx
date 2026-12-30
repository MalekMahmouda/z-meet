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
