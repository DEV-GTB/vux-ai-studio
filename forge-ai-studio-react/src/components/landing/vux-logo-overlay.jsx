/**
 * Brand wordmark floating over the front of the glass core.
 * The source PNG has been luminance-keyed to transparency at build time, so it
 * composites cleanly and needs no blend mode tricks.
 */
export function VuxLogoOverlay() {
  return (
    <div className="vux-logo-overlay" aria-hidden="true">
      <img
        src="/vux-logo-hero.png"
        alt=""
        width="512"
        height="341"
        decoding="async"
        fetchPriority="high"
        draggable="false"
      />
    </div>
  )
}

export default VuxLogoOverlay
