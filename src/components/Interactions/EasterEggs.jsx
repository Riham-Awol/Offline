import { useEffect } from 'react'
import { emit, toast } from '../../lib/bus'
import { getState } from '../../lib/store'
import { unlockSecret } from '../../lib/navigation'
import { audio } from '../../lib/audio'

const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a']

/** Hidden keyboard codes and other small surprises. Not documented anywhere on the page. */
export default function EasterEggs() {
  useEffect(() => {
    let buf = []
    let typed = ''
    const key = (e) => {
      if (e.target.closest?.('input, textarea')) return
      const k = e.key.toLowerCase()
      buf = [...buf, k].slice(-KONAMI.length)
      if (buf.join() === KONAMI.join()) {
        buf = []
        emit('autopilot')
      }
      if (k.length === 1) typed = (typed + k).slice(-12)
      if (getState().booted) {
        if (typed.endsWith('live')) {
          typed = ''
          unlockSecret('THE WORD')
        } else if (typed.endsWith('offline')) {
          typed = ''
          audio.shimmer()
          toast('YOU TYPED IT. NOW DO IT.')
        } else if (typed.endsWith('hello')) {
          typed = ''
          toast('HELLO. NOW SAY IT TO A HUMAN.')
        }
      }
    }
    window.addEventListener('keydown', key)

    // Tab title changes when the visitor wanders off.
    const original = document.title
    const vis = () => {
      document.title = document.hidden ? 'Go on. Live a little.' : original
    }
    document.addEventListener('visibilitychange', vis)
    return () => {
      window.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [])
  return null
}
