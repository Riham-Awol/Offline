import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import DestinationHeader from './DestinationHeader'
import { SECRET_WALL } from '../../lib/content'
import { seeded } from '../../lib/random'
import { emit, toast } from '../../lib/bus'
import { audio } from '../../lib/audio'
import { saveJSON, loadJSON } from '../../lib/persist'
import { vibrate } from '../../lib/device'
import { useBus } from '../../hooks/useBus'

/** Hold to begin ten seconds of nothing. */
function NothingRitual() {
  const [phase, setPhase] = useState('idle') // idle | holding | nothing | after
  const [hold, setHold] = useState(0)
  const raf = useRef()
  const start = useRef(0)

  const begin = () => {
    if (phase !== 'idle') return
    setPhase('holding')
    start.current = performance.now()
    const loop = () => {
      const k = Math.min(1, (performance.now() - start.current) / 1500)
      setHold(k)
      if (k >= 1) {
        setPhase('nothing')
        audio.silence(10)
        vibrate(20)
        setTimeout(() => setPhase('after'), 10000)
        return
      }
      raf.current = requestAnimationFrame(loop)
    }
    raf.current = requestAnimationFrame(loop)
  }
  const cancel = () => {
    if (phase !== 'holding') return
    cancelAnimationFrame(raf.current)
    setPhase('idle')
    setHold(0)
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  return (
    <>
      <button
        className="ritual-btn"
        onPointerDown={begin}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && begin()}
        onKeyUp={cancel}
        data-cursor="HOLD"
      >
        <svg viewBox="0 0 40 40" className="ritual-ring" aria-hidden>
          <circle cx="20" cy="20" r="18" />
          <circle cx="20" cy="20" r="18" style={{ strokeDashoffset: 113 - 113 * hold }} className="on" />
        </svg>
        <span className="mono">HOLD FOR TEN SECONDS OF NOTHING</span>
      </button>
      <AnimatePresence>
        {(phase === 'nothing' || phase === 'after') && (
          <motion.div className="nothing is-interactive" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.5 }}>
            {phase === 'nothing' ? (
              <motion.i className="nothing-dot" animate={{ scale: [1, 1.6, 1], opacity: [0.3, 0.8, 0.3] }} transition={{ duration: 5, repeat: Infinity }} />
            ) : (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2 }} className="nothing-after">
                <p className="serif">That was ten seconds. It felt long, didn’t it?</p>
                <p className="serif dim">Imagine what an entire afternoon could hold.</p>
                <button
                  className="btn"
                  onClick={() => {
                    setPhase('idle')
                    setHold(0)
                  }}
                  autoFocus
                >
                  I’M BACK
                </button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

function Engrave() {
  const [text, setText] = useState(() => loadJSON('offline.promise', ''))
  const [done, setDone] = useState(false)
  const submit = (e) => {
    e.preventDefault()
    const t = text.trim().slice(0, 48)
    if (!t) return
    saveJSON('offline.promise', t)
    emit('secret:promise', t)
    audio.shimmer()
    setDone(true)
    toast('ENGRAVED. THE CARD WILL REMEMBER. WILL YOU?')
  }
  return (
    <form className="engrave" onSubmit={submit}>
      <label className="mono dim" htmlFor="promise">
        ENGRAVE ONE THING YOU WILL DO THIS WEEK
      </label>
      <div className="engrave-row">
        <input
          id="promise"
          value={text}
          maxLength={48}
          placeholder="swim in the sea…"
          onChange={(e) => {
            setText(e.target.value)
            setDone(false)
          }}
          autoComplete="off"
        />
        <button className="btn" type="submit" data-cursor="ENGRAVE">
          {done ? 'ENGRAVED ✓' : 'ENGRAVE'}
        </button>
      </div>
    </form>
  )
}

export default function SecretOverlay() {
  const [lights, setLights] = useState(false)
  const [flipped, setFlipped] = useState(0)
  const wall = useRef()
  const notes = useMemo(() => {
    const r = seeded(404)
    return SECRET_WALL.map((t, i) => ({
      t,
      x: 6 + r() * 78,
      y: 14 + ((i * 7.1 + r() * 5) % 72),
      rot: (r() - 0.5) * 8,
      size: 16 + r() * 18,
    }))
  }, [])

  useEffect(() => {
    const mv = (e) => {
      wall.current?.style.setProperty('--mx', `${e.clientX}px`)
      wall.current?.style.setProperty('--my', `${e.clientY}px`)
    }
    window.addEventListener('pointermove', mv)
    window.addEventListener('pointerdown', mv)
    return () => {
      window.removeEventListener('pointermove', mv)
      window.removeEventListener('pointerdown', mv)
    }
  }, [])
  useBus('secret:flip', () => setFlipped((n) => n + 1))

  const toggleLights = () => {
    const v = !lights
    setLights(v)
    emit('secret:lights', v)
    audio.tone({ freq: v ? 880 : 440, type: 'square', dur: 0.06, vol: 0.06, wet: 0.2 })
    if (v) audio.shimmer()
  }

  return (
    <div className="dest-ui">
      <div ref={wall} className={`secret-wall ${lights ? 'is-lit' : ''}`} aria-hidden={!lights}>
        {notes.map((n, i) => (
          <span
            key={i}
            className="secret-note serif"
            style={{ left: `${n.x}%`, top: `${n.y}%`, transform: `rotate(${n.rot}deg)`, fontSize: n.size, animationDelay: `${i * -1.3}s` }}
          >
            {n.t}
          </span>
        ))}
      </div>

      <DestinationHeader index="04 / 04 — UNLISTED" title="THE SECRET ROOM" line="Most people never find this. You looked closer." hint="YOUR CURSOR IS A FLASHLIGHT · TAP THE CARD" />

      <AnimatePresence>
        {flipped > 0 && (
          <motion.p key={flipped % 2} className="dest-whisper serif" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1 }}>
            {flipped % 2 ? 'The card that got you in. It has no limit — neither do you.' : 'Front, back. Routine, adventure. Same card.'}
          </motion.p>
        )}
      </AnimatePresence>

      <button className={`light-switch ${lights ? 'is-on' : ''}`} onClick={toggleLights} aria-label="Light switch" aria-pressed={lights} data-cursor={lights ? 'DARK' : 'LIGHT'}>
        <i />
      </button>

      <div className="secret-rituals">
        <NothingRitual />
        <Engrave />
      </div>
    </div>
  )
}
