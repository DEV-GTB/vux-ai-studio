import { useRef } from 'react'
import { useHeroPerformanceMode } from '../../lib/heroPerformance'
import { VuxHeroScene } from './vux-hero-scene'
import { ChatIcon, CodeIcon, ImageIcon, ResearchIcon } from './hero-icons'

const CAPABILITIES = [
  { id: 'chat', label: 'Chat', icon: ChatIcon },
  { id: 'image', label: 'Image', icon: ImageIcon },
  { id: 'code', label: 'Studio', icon: CodeIcon },
  { id: 'research', label: 'Research', icon: ResearchIcon },
]

export function VuxLandingHero({ onGetStarted }) {
  const sceneRef = useRef(null)
  const { mode, paused } = useHeroPerformanceMode(sceneRef)

  return (
    <section className="vux-hero" aria-labelledby="vux-hero-title">
      <div className="vux-hero__inner">
        <div className="vux-hero__copy">
          <span className="vux-hero__badge">
            <span className="vux-hero__badge-dot" aria-hidden="true" />
            VUX Intelligence Core
            <span className="vux-hero__badge-sep" aria-hidden="true" />
            Online
          </span>

          <h1 id="vux-hero-title" className="vux-hero__title">
            Build the future,
            <span className="vux-hero__title-accent">beautifully.</span>
          </h1>

          <p className="vux-hero__lede">
            One intelligent workspace for chat, code, image generation, research and 3D.
            Think less about the tools. Create more of what matters.
          </p>

          <div className="vux-hero__actions">
            <button type="button" className="btn-primary vux-hero__cta" onClick={onGetStarted}>
              Start building
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_right_alt
              </span>
            </button>
            <a className="btn-outline vux-hero__cta-ghost" href="#vux-hero-scene">
              Explore capabilities
            </a>
          </div>

          <ul className="vux-hero__capabilities" aria-label="Platform capabilities">
            {CAPABILITIES.map(({ id, label, icon: Icon }) => (
              <li key={id} className="vux-hero__chip">
                <Icon width="15" height="15" />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>

        <VuxHeroScene
          id="vux-hero-scene"
          mode={mode}
          paused={paused}
          sceneRef={sceneRef}
        />
      </div>
    </section>
  )
}

export default VuxLandingHero
