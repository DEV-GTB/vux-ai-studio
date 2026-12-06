import { AdaptiveGlassCube } from './adaptive-glass-cube'
import { FloatingCapabilityPanels } from './floating-capability-panels'
import { HeroOrbitSystem } from './hero-orbit-system'
import { VuxLogoOverlay } from './vux-logo-overlay'

/**
 * The full right-hand visual: atmosphere, orbital paths, intelligence core,
 * brand overlay and the four floating capability panels.
 */
export function VuxHeroScene({ id, mode = 'high', paused = false, sceneRef }) {
  const classes = ['hero-scene', paused ? 'is-paused' : ''].filter(Boolean).join(' ')

  return (
    <div id={id} ref={sceneRef} className={classes} data-mode={mode}>
      <span className="hero-scene__atmosphere" aria-hidden="true" />
      <span className="hero-scene__grid" aria-hidden="true" />

      <HeroOrbitSystem />

      <div className="hero-scene__core">
        <AdaptiveGlassCube mode={mode} />
        <VuxLogoOverlay />
      </div>

      <FloatingCapabilityPanels />
    </div>
  )
}

export default VuxHeroScene
