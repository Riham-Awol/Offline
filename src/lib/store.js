import { useSyncExternalStore } from 'react'
import { loadBool, saveBool } from './persist'

const listeners = new Set()

let state = {
  booted: false, // loading screen dismissed
  scene: 'intro', // intro | world | reality | space | thoughts | secret
  transitioning: false,
  transitionLabel: '',
  mode: 'night', // night | day
  sound: false,
  music: false,
  quality: 'high', // high | low
  secretUnlocked: loadBool('offline.secret', false),
  modal: null, // null | 'challenge' | 'adventure'
  anomaly: false,
  webgl: true,
}

export const getState = () => state

export function setState(partial) {
  const next = typeof partial === 'function' ? partial(state) : partial
  state = { ...state, ...next }
  if ('secretUnlocked' in next) saveBool('offline.secret', state.secretUnlocked)
  listeners.forEach((l) => l())
}

function subscribe(l) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Select a primitive slice of global state. */
export function useStore(selector) {
  return useSyncExternalStore(subscribe, () => selector(state))
}
