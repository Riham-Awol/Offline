export const isTouch =
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window)

export const prefersReducedMotion =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function isSmallScreen() {
  return typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 700
}

export function webglSupported() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

/** Best guess at whether this device should run the lighter render path. */
export function suggestLowQuality() {
  const cores = navigator.hardwareConcurrency || 4
  const mem = navigator.deviceMemory || 4
  return (isTouch && isSmallScreen()) || cores <= 2 || mem <= 2
}

export function vibrate(ms = 10) {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* ignore */
  }
}
