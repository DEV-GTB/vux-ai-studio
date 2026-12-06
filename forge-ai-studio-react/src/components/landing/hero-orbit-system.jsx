/**
 * Lightweight SVG orbital system drawn behind the core.
 * Softness comes from wide low-opacity strokes rather than filters, so the
 * ribbons stay cheap on low-end GPUs. Only the two dashed travellers animate.
 */
export function HeroOrbitSystem() {
  return (
    <svg
      className="hero-orbit-system"
      viewBox="0 0 820 520"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="vuxOrbitA" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#20a8ff" stopOpacity="0" />
          <stop offset="0.2" stopColor="#4cd7f6" stopOpacity="0.9" />
          <stop offset="0.62" stopColor="#8b85f5" stopOpacity="0.75" />
          <stop offset="1" stopColor="#a78bfa" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="vuxOrbitB" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" stopOpacity="0" />
          <stop offset="0.38" stopColor="#8b85f5" stopOpacity="0.8" />
          <stop offset="0.76" stopColor="#4cd7f6" stopOpacity="0.62" />
          <stop offset="1" stopColor="#38bdf8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="vuxOrbitC" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#38bdf8" stopOpacity="0" />
          <stop offset="0.28" stopColor="#7ce8ff" stopOpacity="0.95" />
          <stop offset="0.7" stopColor="#a78bfa" stopOpacity="0.85" />
          <stop offset="1" stopColor="#8b85f5" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="vuxOrbitNode" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#eafcff" />
          <stop offset="0.38" stopColor="#4cd7f6" />
          <stop offset="1" stopColor="#4cd7f6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="vuxOrbitNodeViolet" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f3ecff" />
          <stop offset="0.4" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#8b85f5" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g transform="rotate(-12 410 255)">
        <ellipse cx="410" cy="255" rx="330" ry="100" fill="none" stroke="url(#vuxOrbitA)" strokeWidth="8" opacity="0.14" />
        <ellipse cx="410" cy="255" rx="330" ry="100" fill="none" stroke="url(#vuxOrbitA)" strokeWidth="1.4" />
        <ellipse
          className="orbit-dash orbit-dash--a"
          cx="410"
          cy="255"
          rx="330"
          ry="100"
          fill="none"
          stroke="#d9f8ff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="34 762"
          opacity="0.95"
        />
        <circle className="orbit-node orbit-node--a" cx="740" cy="255" r="9" fill="url(#vuxOrbitNode)" opacity="0.6" />
        <circle className="orbit-node orbit-node--b" cx="82" cy="255" r="5" fill="url(#vuxOrbitNode)" opacity="0.4" />
      </g>

      <g transform="rotate(10 410 255)">
        <ellipse cx="410" cy="255" rx="296" ry="88" fill="none" stroke="url(#vuxOrbitB)" strokeWidth="9" opacity="0.13" />
        <ellipse cx="410" cy="255" rx="296" ry="88" fill="none" stroke="url(#vuxOrbitB)" strokeWidth="1.2" />
        <ellipse
          className="orbit-dash orbit-dash--b"
          cx="410"
          cy="255"
          rx="296"
          ry="88"
          fill="none"
          stroke="#d9ccff"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeDasharray="24 700"
          opacity="0.9"
        />
        <circle className="orbit-node orbit-node--c" cx="118" cy="255" r="7" fill="url(#vuxOrbitNodeViolet)" opacity="0.5" />
      </g>

      <g transform="rotate(-31 410 255)">
        <ellipse cx="410" cy="255" rx="238" ry="66" fill="none" stroke="url(#vuxOrbitC)" strokeWidth="7" opacity="0.16" />
        <ellipse cx="410" cy="255" rx="238" ry="66" fill="none" stroke="url(#vuxOrbitC)" strokeWidth="1" opacity="0.9" />
        <circle className="orbit-node orbit-node--d" cx="648" cy="255" r="8" fill="url(#vuxOrbitNode)" opacity="0.55" />
      </g>
    </svg>
  )
}

export default HeroOrbitSystem
