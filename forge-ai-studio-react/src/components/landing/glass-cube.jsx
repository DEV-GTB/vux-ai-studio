const OFFSET = 30

/**
 * Eight glass sub-cubes arranged in a 2x2x2 cluster.
 * Only the three camera-facing faces of each sub-cube are rendered, which keeps
 * the element count at 24 and avoids the muddy overdraw of 48 translucent
 * faces. The cluster reads as one glass intelligence core, not eight cubes.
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
      <span className="glass-core__heart" />
      <span className="glass-core__floor" />

      <span className="glass-core__pedestal">
        <i className="glass-core__pedestal-rim" />
      </span>

      <span className="glass-core__stage">
        <span className="glass-core__cube">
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
