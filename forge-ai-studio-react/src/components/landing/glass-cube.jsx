const OFFSET = 30

/**
 * Eight glass sub-cubes arranged in a 2x2x2 cluster, wrapped in a slightly
 * larger glass shell so the cluster reads as one crystal intelligence core.
 * Only the three camera-facing faces of each cube are rendered, which keeps
 * the element count low and avoids the muddy overdraw of translucent faces.
 */
const SUB_CUBES = [
  { key: 'bbl', x: -1, y: 1, z: -1, tint: 'blue' },
  { key: 'bbr', x: 1, y: 1, z: -1, tint: 'violet' },
  { key: 'btl', x: -1, y: -1, z: -1, tint: 'cyan' },
  { key: 'btr', x: 1, y: -1, z: -1, tint: 'blue' },
  { key: 'fbl', x: -1, y: 1, z: 1, tint: 'violet' },
  { key: 'fbr', x: 1, y: 1, z: 1, tint: 'cyan' },
  { key: 'ftl', x: -1, y: -1, z: 1, tint: 'lavender' },
  { key: 'ftr', x: 1, y: -1, z: 1, tint: 'cyan' },
]

export function GlassCube({ mode = 'high', className = '' }) {
  return (
    <div className={`glass-core ${className}`.trim()} data-core-mode={mode} aria-hidden="true">
      <span className="glass-core__ambient" />
      <span className="glass-core__floor" />

      <span className="glass-core__pedestal">
        <i className="pedestal__glow" />
        <i className="pedestal__disc pedestal__disc--low" />
        <i className="pedestal__disc pedestal__disc--mid" />
        <i className="pedestal__disc pedestal__disc--top" />
        <i className="pedestal__ring" />
        <i className="pedestal__bar pedestal__bar--left" />
        <i className="pedestal__bar pedestal__bar--right" />
      </span>

      <span className="glass-core__stage">
        <span className="glass-core__cube">
          <span className="glass-core__heart" />

          <span className="glass-core__shell">
            <i className="shell-face shell-face--front" />
            <i className="shell-face shell-face--right" />
            <i className="shell-face shell-face--top" />
          </span>

          {SUB_CUBES.map((cube) => (
            <span
              key={cube.key}
              className={`mini-cube mini-cube--${cube.tint}`}
              style={{ transform: `translate3d(${cube.x * OFFSET}px, ${cube.y * OFFSET}px, ${cube.z * OFFSET}px)` }}
            >
              <i className="mini-face mini-face--front" />
              <i className="mini-face mini-face--right" />
              <i className="mini-face mini-face--top" />
            </span>
          ))}
        </span>
      </span>
    </div>
  )
}

export default GlassCube
