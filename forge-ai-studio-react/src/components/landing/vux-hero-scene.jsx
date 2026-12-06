import { AdaptiveGlassCube } from './adaptive-glass-cube'
import { FloatingCapabilityPanels } from './floating-capability-panels'
import { HeroOrbitSystem } from './hero-orbit-system'
import { VuxLogoOverlay } from './vux-logo-overlay'

const SPARKS = Array.from({ length: 14 }, (_, index) => index)
const DEBRIS = Array.from({ length: 6 }, (_, index) => index)

/**
 * The full right-hand visual: nebula atmosphere, orbital energy ribbons,
 * the crystal intelligence core on its pedestal, floating debris, sparks,
 * the VUX wordmark and the four floating capability panels.
 */
export function VuxHeroScene({ id, mode = 'high', paused = false, sceneRef }) {
  const classes = ['hero-scene', paused ? 'is-paused' : ''].filter(Boolean).join(' ')

  return (
    <div id={id} ref={sceneRef} className={classes} data-mode={mode}>
      <span className="hero-scene__atmosphere" aria-hidden="true" />
      <span className="hero-scene__beams" aria-hidden="true" />
      <span className="hero-scene__grid" aria-hidden="true" />

      <HeroOrbitSystem />

      <div className="hero-scene__core">
        <AdaptiveGlassCube mode={mode} />
        <VuxLogoOverlay />
      </div>

      <span className="hero-scene__sparks" aria-hidden="true">
        {SPARKS.map((spark) => (
          <i key={spark} />
        ))}
      </span>

      <span className="hero-scene__debris" aria-hidden="true">
        {DEBRIS.map((rock) => (
          <i key={rock} />
        ))}
      </span>

      <FloatingCapabilityPanels />
    </div>
  )
}

export default VuxHeroScene
