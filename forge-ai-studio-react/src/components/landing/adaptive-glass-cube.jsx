import { useMemo } from 'react'
import { GlassCube } from './glass-cube'
import { supportsCss3d } from '../../lib/heroPerformance'

/**
 * The static poster is only used when CSS 3D transforms are unavailable.
 * It mirrors the same composition so the hero never shows a broken core.
 */
function CorePoster() {
  return (
    <svg className="glass-core-poster" viewBox="0 0 520 520" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="posterGlow" cx="0.5" cy="0.46" r="0.5">
          <stop offset="0" stopColor="#4cd7f6" stopOpacity="0.35" />
          <stop offset="0.45" stopColor="#8b85f5" stopOpacity="0.16" />
          <stop offset="1" stopColor="#0b1326" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="posterTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#bfe9ff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#7c8bff" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id="posterLeft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4cd7f6" stopOpacity="0.34" />
          <stop offset="1" stopColor="#3a2f8f" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id="posterRight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a78bfa" stopOpacity="0.4" />
          <stop offset="1" stopColor="#2b2a72" stopOpacity="0.3" />
        </linearGradient>
        <radialGradient id="posterPedestal" cx="0.5" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#4cd7f6" stopOpacity="0.28" />
          <stop offset="1" stopColor="#0b1326" stopOpacity="0.05" />
        </radialGradient>
      </defs>

      <circle cx="260" cy="235" r="210" fill="url(#posterGlow)" />
      <ellipse cx="260" cy="408" rx="168" ry="46" fill="url(#posterPedestal)" stroke="#5b7cff" strokeOpacity="0.22" />

      <g stroke="#bcd8ff" strokeOpacity="0.5" strokeWidth="1.4" strokeLinejoin="round">
        <polygon points="260,132 356,182 356,288 260,338 164,288 164,182" fill="#101a3a" fillOpacity="0.55" />
        <polygon points="260,132 356,182 260,232 164,182" fill="url(#posterTop)" />
        <polygon points="164,182 260,232 260,338 164,288" fill="url(#posterLeft)" />
        <polygon points="356,182 260,232 260,338 356,288" fill="url(#posterRight)" />
      </g>

      <circle cx="260" cy="235" r="26" fill="#8ff3ff" fillOpacity="0.5" />
      <circle cx="260" cy="235" r="10" fill="#eafcff" fillOpacity="0.85" />
      <circle cx="392" cy="150" r="3.2" fill="#bfe9ff" />
      <circle cx="128" cy="300" r="2.6" fill="#cbb8ff" />
    </svg>
  )
}

export function AdaptiveGlassCube({ mode = 'high' }) {
  const canUse3d = useMemo(() => supportsCss3d(), [])
  if (!canUse3d) return <CorePoster />
  return <GlassCube mode={mode} />
}

export default AdaptiveGlassCube
