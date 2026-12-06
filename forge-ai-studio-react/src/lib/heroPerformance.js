import { useEffect, useState } from 'react'

/**
 * Three rendering profiles for the landing hero.
 *
 *  high    – full independent panel drift, core drift, orbit travellers
 *  reduced – same composition, no continuous movement, simpler lighting
 *  static  – same composition, every animation disabled
 *
 * The initial value comes from conservative capability hints. After mount the
 * hook also measures real frame timing and only ever downgrades, so a device
 * is never trapped in a choppy high mode and a capable device is not punished
 * because it happens to report low memory.
 *
 * Append `?hero=high`, `?hero=reduced` or `?hero=static` to preview a mode.
 */
export const HERO_MODE = {
  high: 'high',
  reduced: 'reduced',
  static: 'static',
}

export function forcedHeroMode() {
  if (typeof window === 'undefined') return null
  try {
    const value = new URLSearchParams(window.location.search).get('hero')
    if (value && Object.values(HERO_MODE).includes(value)) return value
  } catch {
    /* URLSearchParams is available everywhere we support */
  }
  return null
}

export function supportsCss3d() {
  if (typeof window === 'undefined' || typeof window.CSS === 'undefined') return false
  if (typeof window.CSS.supports !== 'function') return false
  return window.CSS.supports('transform-style', 'preserve-3d')
}

function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function initialHeroMode() {
  if (typeof window === 'undefined') return HERO_MODE.static
  const forced = forcedHeroMode()
  if (forced) return forced
  if (typeof window.requestAnimationFrame !== 'function') return HERO_MODE.static
  if (!supportsCss3d()) return HERO_MODE.static
  if (prefersReducedMotion()) return HERO_MODE.static

  const cores = navigator.hardwareConcurrency || 0
  const memory = typeof navigator.deviceMemory === 'number' ? navigator.deviceMemory : 0

  if ((cores && cores <= 2) || (memory && memory <= 2)) return HERO_MODE.reduced
  return HERO_MODE.high
}

/**
 * @param {{ current: HTMLElement | null }} sceneRef
 * @returns {{ mode: string, paused: boolean }}
 */
export function useHeroPerformanceMode(sceneRef) {
  const [mode, setMode] = useState(initialHeroMode)
  const [paused, setPaused] = useState(false)

  // Measure real frame timing once, after a short warm-up so font loading and
  // first paint do not drag the average down. Only ever downgrades.
  useEffect(() => {
    if (forcedHeroMode() || mode !== HERO_MODE.high) return undefined
    const element = sceneRef.current
    if (!element) return undefined

    let raf = 0
    let warmup = 0
    let stopped = false
    let startedAt = 0
    let frames = 0
    let visibleHandler = null

    const begin = () => {
      if (stopped) return
      startedAt = 0
      frames = 0
      raf = requestAnimationFrame(sample)
    }

    const sample = (time) => {
      if (stopped) return
      if (document.hidden) {
        // Resume measuring when the person comes back instead of counting
        // throttled background frames.
        if (!visibleHandler) {
          visibleHandler = () => {
            document.removeEventListener('visibilitychange', visibleHandler)
            visibleHandler = null
            if (!document.hidden) begin()
          }
          document.addEventListener('visibilitychange', visibleHandler)
        }
        return
      }
      if (!startedAt) startedAt = time
      frames += 1
      const elapsed = time - startedAt
      if (elapsed < 1200) {
        raf = requestAnimationFrame(sample)
        return
      }
      const fps = (frames * 1000) / elapsed
      if (fps < 27) setMode(HERO_MODE.static)
      else if (fps < 44) setMode(HERO_MODE.reduced)
    }

    warmup = window.setTimeout(begin, 800)

    return () => {
      stopped = true
      window.clearTimeout(warmup)
      cancelAnimationFrame(raf)
      if (visibleHandler) document.removeEventListener('visibilitychange', visibleHandler)
    }
  }, [mode, sceneRef])

  // Pause all motion while the scene is off-screen or the tab is hidden.
  useEffect(() => {
    const element = sceneRef.current
    if (!element || typeof IntersectionObserver === 'undefined') return undefined

    let inView = true

    const sync = () => setPaused(document.hidden || !inView)

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        inView = entry ? entry.isIntersecting : true
        sync()
      },
      { threshold: 0.05 },
    )

    observer.observe(element)
    document.addEventListener('visibilitychange', sync)
    sync()

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [sceneRef])

  // If the person turns reduced motion on while the page is open, honour it.
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!query || typeof query.addEventListener !== 'function') return undefined
    const onChange = () => {
      if (query.matches) setMode(HERO_MODE.static)
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  return { mode, paused }
}
