/**
 * A single holographic capability panel.
 *
 * The outer element owns the grid position and the staggered entrance; the
 * inner element owns the ambient float. Splitting them means an entrance
 * animation and a floating animation never fight over the same `transform`.
 */
export function FloatingCapabilityPanel({
  title,
  description,
  icon: Icon,
  variant = 'chat',
  className = '',
  animationDelay = 0,
  ariaLabel,
}) {
  return (
    <div
      className={`hcap-wrap ${className}`.trim()}
      style={{ '--hcap-enter-delay': `${animationDelay}ms` }}
    >
      <article className={`hcap hcap--${variant}`} aria-label={ariaLabel || title}>
        <span className="hcap__sheen" aria-hidden="true" />
        <span className="hcap__icon" aria-hidden="true">
          {Icon ? <Icon /> : null}
        </span>

        <span className="hcap__text">
          <span className="hcap__title">{title}</span>
          <span className="hcap__desc">{description}</span>
        </span>

        <span className="hcap__viz" aria-hidden="true">
          {variant === 'chat' && (
            <span className="hcap__dots">
              <i />
              <i />
              <i />
            </span>
          )}

          {variant === 'image' && (
            <span className="hcap__thumb">
              <i />
            </span>
          )}

          {variant === 'code' && (
            <span className="hcap__code">
              <i />
              <i />
              <i />
            </span>
          )}

          {variant === 'research' && (
            <span className="hcap__search">
              <i />
              <i />
            </span>
          )}
        </span>
      </article>
    </div>
  )
}

export default FloatingCapabilityPanel
