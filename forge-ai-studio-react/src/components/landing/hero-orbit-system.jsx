/**
 * Lightweight SVG orbital system drawn behind the core.
 * No filters are used: softness comes from gradient stops and opacity so the
 * orbits stay cheap on low-end GPUs.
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
          <stop offset="0.22" stopColor="#4cd7f6" stopOpacity="0.85" />
          <stop offset="0.6" stopColor="#8b85f5" stopOpacity="0.7" />
          <stop offset="1" stopColor="#a78bfa" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="vuxOrbitB" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" stopOpacity="0" />
          <stop offset="0.4" stopColor="#8b85f5" stopOpacity="0.6" />
          <stop offset="0.78" stopColor="#4cd7f6" stopOpacity="0.55" />
          <stop offset="1" stopColor="#38bdf8" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="vuxOrbitNode" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#d8f7ff" />
          <stop offset="0.45" stopColor="#4cd7f6" />
          <stop offset="1" stopColor="#4cd7f6" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g className="hero-orbit-system__ring hero-orbit-system__ring--a" transform="rotate(-12 410 255)">
        <ellipse cx="410" cy="255" rx="330" ry="100" fill="none" stroke="url(#vuxOrbitA)" strokeWidth="1.3" />
        <ellipse
          className="orbit-dash orbit-dash--a"
          cx="410"
          cy="255"
          rx="330"
          ry="100"
          fill="none"
          stroke="#bff3ff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="26 780"
          opacity="0.9"
        />
        <circle cx="746" cy="255" r="8" fill="url(#vuxOrbitNode)" opacity="0.55" />
      </g>

      <g className="hero-orbit-system__ring hero-orbit-system__ring--b" transform="rotate(10 410 255)">
        <ellipse cx="410" cy="255" rx="290" ry="84" fill="none" stroke="url(#vuxOrbitB)" strokeWidth="1.1" />
        <ellipse
          className="orbit-dash orbit-dash--b"
          cx="410"
          cy="255"
          rx="290"
          ry="84"
          fill="none"
          stroke="#cbb8ff"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray="18 700"
          opacity="0.85"
        />
        <circle cx="120" cy="255" r="6" fill="url(#vuxOrbitNode)" opacity="0.45" />
      </g>
    </svg>
  )
}

export default HeroOrbitSystem
