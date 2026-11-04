import { getState, setState } from './store'
import { audio } from './audio'
import { setCursor, toast } from './bus'

export const SCENE_LABELS = {
  intro: 'THE ROUTINE',
  world: 'OFFLINE',
  reality: '01 — ALTER REALITY',
  space: '02 — LOST IN SPACE',
  thoughts: '03 — RANDOM THOUGHTS',
  secret: '04 — THE SECRET ROOM',
}

/** Cinematic scene change: curtain in → swap scene → curtain out. */
export function go(scene, { label } = {}) {
  const s = getState()
  if (s.transitioning || s.scene === scene) return
  setState({ transitioning: true, transitionLabel: label || SCENE_LABELS[scene] || '', modal: null })
  audio.whoosh(0, 1.2)
  setTimeout(() => {
    setCursor('')
    setState({ scene })
    setTimeout(() => setState({ transitioning: false }), 650)
  }, 750)
}

/** Swap scene immediately (used when another effect — e.g. the white portal flash — already covers the screen). */
export function cut(scene) {
  setCursor('')
  setState({ scene, modal: null })
}

export function unlockSecret(source = '') {
  const already = getState().secretUnlocked
  setState({ secretUnlocked: true })
  audio.shimmer()
  if (!already) toast(source ? `${source} — SOMETHING UNLOCKED.` : 'SOMETHING UNLOCKED.')
  go('secret', { label: 'YOU FOUND IT.' })
}
