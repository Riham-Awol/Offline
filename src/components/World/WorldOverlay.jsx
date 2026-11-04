import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { setState, useStore } from '../../lib/store'
import { audio } from '../../lib/audio'
import { isTouch } from '../../lib/device'
import './world.css'

const TITLE = 'GO OFFLINE.'
const ease = [0.16, 1, 0.3, 1]
const LOCK_HINTS = [
  'NOT YET. LOOK CLOSER.',
  'SOME SYMBOLS ARE MORE THAN DECORATION.',
  'THE WORLD IS BIGGER THAN THE MIDDLE OF THE SCREEN.',
  'SOME WORDS OPEN DOORS. TRY SAYING ONE.',
  'THERE IS A PLANET NOBODY VISITS.',
]

/** Letters drift away from the cursor; click one and it jumps. */
function ReactiveTitle() {
  const refs = useRef([])
  useEffect(() => {
    if (isTouch) return
    const state = refs.current.map(() => ({ x: 0, y: 0, r: 0 }))
    let mx = -9999
    let my = -9999
    let raf
    const mv = (e) => {
      mx = e.clientX
      my = e.clientY
    }
    const loop = () => {
      refs.current.forEach((el, i) => {
        if (!el) return
        const rect = el.getBoundingClientRect()
        const cx = rect.left + rect.width / 2 - state[i].x
        const cy = rect.top + rect.height / 2 - state[i].y
        const dx = cx - mx
        const dy = cy - my
        const d = Math.hypot(dx, dy)
        const f = Math.max(0, 1 - d / 220)
        const tx = (dx / (d || 1)) * f * f * 26
        const ty = (dy / (d || 1)) * f * f * 22
        state[i].x += (tx - state[i].x) * 0.12
        state[i].y += (ty - state[i].y) * 0.12
        state[i].r += (dx * 0.01 * f - state[i].r) * 0.1
        el.style.transform = `translate3d(${state[i].x}px, ${state[i].y}px, 0) rotate(${state[i].r * 2.5}deg)`
      })
      raf = requestAnimationFrame(loop)
    }
    window.addEventListener('pointermove', mv)
    raf = requestAnimationFrame(loop)
    return () => {
      window.removeEventListener('pointermove', mv)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <h1 className="world-title" aria-label="Go offline.">
      {TITLE.split('').map((ch, i) => (
        <span key={i} className="world-letter-wrap" aria-hidden>
          <motion.span
            className={`world-letter ${ch === '.' ? 'is-dot' : ''}`}
            initial={{ y: '120%', rotate: 8, opacity: 0 }}
            animate={{ y: 0, rotate: 0, opacity: 1 }}
            transition={{ delay: 1.1 + i * 0.05, duration: 1.3, ease }}
            whileTap={{ y: -40, rotate: i % 2 ? 20 : -20, transition: { type: 'spring', stiffness: 400, damping: 8 } }}
            onTapStart={() => audio.tone({ freq: 300 + i * 60, dur: 0.3, vol: 0.06, wet: 0.6 })}
          >
            <span ref={(el) => (refs.current[i] = el)} className="world-letter-inner">
              {ch === ' ' ? ' ' : ch}
            </span>
          </motion.span>
        </span>
      ))}
    </h1>
  )
}

export default function WorldOverlay() {
  const secret = useStore((s) => s.secretUnlocked)
  const [hint, setHint] = useState(null)
  const hintIdx = useRef(0)

  return (
    <div className="world-ui">
      <div className="world-center">
        <motion.p className="world-kicker mono" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 1 }}>
          <span className="world-pulse" /> YOU ARE HERE. RIGHT NOW.
        </motion.p>
        <ReactiveTitle />
        <motion.p
          className="world-sub serif"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.9, duration: 1.2, ease }}
        >
          Your life is happening right now. Explore something. Break a pattern. Follow your curiosity.
        </motion.p>
      </div>

      <motion.div className="world-actions" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.3, duration: 1, ease }}>
        <button
          className="btn btn--solid world-cta"
          data-cursor="ROLL"
          onClick={() => {
            audio.click()
            setState({ modal: 'adventure' })
          }}
        >
          <span className="btn-index">⟳</span> TAKE ME SOMEWHERE RANDOM.
        </button>
        <button
          className="btn world-cta"
          data-cursor="DARE"
          onClick={() => {
            audio.click()
            setState({ modal: 'challenge' })
          }}
        >
          <span className="btn-index">!</span> GIVE ME A LIFE CHALLENGE.
        </button>
      </motion.div>

      {!secret && (
        <motion.div className="world-lock" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3, duration: 1 }}>
          <button
            className="world-lock-btn mono"
            data-cursor="LOCKED"
            onClick={() => {
              audio.tone({ freq: 140, type: 'square', dur: 0.12, vol: 0.05, wet: 0.1 })
              setHint(LOCK_HINTS[hintIdx.current % LOCK_HINTS.length])
              hintIdx.current++
            }}
          >
            <span>04 —</span> <span className="redacted">THE ██████ ████</span>
          </button>
          <AnimatePresence mode="wait">
            {hint && (
              <motion.span
                key={hint}
                className="world-lock-hint mono"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                onAnimationComplete={() => setTimeout(() => setHint((h) => (h === hint ? null : h)), 2600)}
              >
                {hint}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      <div className="world-edge world-edge--right mono" aria-hidden>
        SCROLLING IS DISABLED. LIVING ISN’T.
      </div>
      <div className="world-edge world-edge--left mono" aria-hidden>
        FIG. 02 — THE WORLD
      </div>
    </div>
  )
}
