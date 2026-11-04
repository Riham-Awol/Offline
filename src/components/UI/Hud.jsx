import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { getState, useStore } from '../../lib/store'
import { go, unlockSecret } from '../../lib/navigation'
import { emit } from '../../lib/bus'
import { audio } from '../../lib/audio'
import Settings from './Settings'

const fmt = (n) => String(n).padStart(2, '0')

function Clock() {
  const [now, setNow] = useState(() => new Date())
  const start = useRef(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  const here = Math.floor((now.getTime() - start.current) / 1000)
  const h = now.getHours()
  const greeting =
    h < 5 ? 'IT IS LATE. THE BEST STORIES RARELY START ON A SCREEN.' : h < 12 ? 'THE DAY IS STILL UNWRITTEN.' : h < 18 ? 'THERE IS STILL DAYLIGHT LEFT.' : 'THE NIGHT IS YOUNG. ARE YOU?'
  return (
    <div className="hud-clock mono">
      <span>
        <span className="dim">LOCAL </span>
        {fmt(now.getHours())}:{fmt(now.getMinutes())}:{fmt(now.getSeconds())}
      </span>
      <span>
        <span className="dim">TIME HERE </span>
        {fmt(Math.floor(here / 3600))}:{fmt(Math.floor(here / 60) % 60)}:{fmt(here % 60)}
      </span>
      <span className="hud-greeting dim">{greeting}</span>
    </div>
  )
}

export default function Hud() {
  const scene = useStore((s) => s.scene)
  const clicks = useRef(0)
  const timer = useRef()
  const [hint, setHint] = useState(false)

  // Five clicks on ® — a symbol that looks decorative but is a door.
  const onMark = (e) => {
    e.stopPropagation()
    clicks.current += 1
    audio.tick()
    clearTimeout(timer.current)
    timer.current = setTimeout(() => (clicks.current = 0), 1600)
    if (clicks.current === 3) setHint(true)
    if (clicks.current >= 5) {
      clicks.current = 0
      setHint(false)
      unlockSecret('THE SYMBOL')
    }
  }
  useEffect(() => {
    if (!hint) return
    const t = setTimeout(() => setHint(false), 1800)
    return () => clearTimeout(t)
  }, [hint])

  const inDestination = !['intro', 'world'].includes(scene)

  useEffect(() => {
    if (!inDestination) return
    const k = (e) => {
      if (e.key === 'Escape' && !getState().modal) go('world')
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [inDestination])

  return (
    <>
      <header className="hud-top">
        <div className="hud-logo">
          <button
            className="hud-wordmark"
            onClick={() => scene !== 'intro' && scene !== 'world' && go('world')}
            data-cursor={inDestination ? 'HOME' : ''}
            aria-label="Offline — back to the world"
          >
            OFFLINE
          </button>
          <button className="hud-mark" onClick={onMark} aria-label="Registered mark" data-cursor="?">
            ®
          </button>
          <AnimatePresence>
            {hint && (
              <motion.span className="hud-mark-hint mono" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                KEEP GOING
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <Settings />
      </header>

      <footer className="hud-bottom">
        <Clock />
      </footer>

      {inDestination && (
        <motion.button
          className="hud-back mono"
          onClick={() => {
            audio.click()
            go('world')
          }}
          data-cursor="RETURN"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1, duration: 0.8 }}
        >
          <span className="hud-back-arrow">←</span> BACK TO THE WORLD <span className="dim">[ESC]</span>
        </motion.button>
      )}

      {/* #12 — the button you should not press. */}
      <button
        className="dont-press"
        aria-label="Do not press"
        data-cursor="DON'T."
        onClick={() => emit('anomaly')}
      />
    </>
  )
}
