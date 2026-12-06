/**
 * Brand wordmark floating over the front of the glass core.
 * The source PNG has been luminance-keyed to transparency at build time, so it
 * composites cleanly and needs no blend mode tricks. A dashed energy ring and
 * three orbit nodes give the wordmark the same "live core" feel as the scene.
 */
export function VuxLogoOverlay() {
  return (
    <div className="vux-logo-overlay" aria-hidden="true">
      <span className="vux-logo-overlay__ring" />
      <span className="vux-logo-overlay__node vux-logo-overlay__node--a" />
      <span className="vux-logo-overlay__node vux-logo-overlay__node--b" />
      <span className="vux-logo-overlay__node vux-logo-overlay__node--c" />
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
