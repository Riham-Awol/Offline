// Tiny event bus for cross-tree signals (3D scene <-> DOM overlays).
const map = new Map()
export function on(type, fn) {
  if (!map.has(type)) map.set(type, new Set())
  map.get(type).add(fn)
  return () => map.get(type)?.delete(fn)
}
export function emit(type, payload) {
  map.get(type)?.forEach((fn) => fn(payload))
}

// Convenience helpers
export const setCursor = (label = '') => emit('cursor', label)
export const toast = (text) => emit('toast', text)
