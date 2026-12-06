import { FloatingCapabilityPanel } from './floating-capability-panel'
import { ChatIcon, CodeIcon, ImageIcon, ResearchIcon } from './hero-icons'

/**
 * The four capability panels that orbit the intelligence core.
 * Positions are CSS classes so tablet/mobile layouts can re-flow them into a
 * 2x2 grid without changing the markup.
 */
const PANELS = [
  {
    id: 'chat',
    position: 'tl',
    variant: 'chat',
    title: 'AI Chat',
    description: 'Ask anything...',
    icon: ChatIcon,
    delay: 260,
  },
  {
    id: 'image',
    position: 'tr',
    variant: 'image',
    title: 'Image Generation',
    description: 'Create stunning visuals.',
    icon: ImageIcon,
    delay: 430,
  },
  {
    id: 'code',
    position: 'bl',
    variant: 'code',
    title: 'Development Studio',
    description: 'Build something amazing.',
    icon: CodeIcon,
    delay: 600,
  },
  {
    id: 'research',
    position: 'br',
    variant: 'research',
    title: 'Web Research',
    description: 'Explore and discover.',
    icon: ResearchIcon,
    delay: 770,
  },
]

export function FloatingCapabilityPanels() {
  return (
    <div className="hero-scene__panels">
      {PANELS.map((panel) => (
        <FloatingCapabilityPanel
          key={panel.id}
          className={`hcap-wrap--${panel.position} hcap-wrap--${panel.variant}`}
          variant={panel.variant}
          title={panel.title}
          description={panel.description}
          icon={panel.icon}
          animationDelay={panel.delay}
          ariaLabel={`${panel.title}. ${panel.description}`}
        />
      ))}
    </div>
  )
}

export default FloatingCapabilityPanels
