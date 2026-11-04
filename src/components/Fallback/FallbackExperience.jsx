import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { setState } from '../../lib/store'
import { audio } from '../../lib/audio'
import { emit } from '../../lib/bus'
import ThoughtsOverlay from '../Portals/ThoughtsOverlay'
import './fallback.css'

const LINES = [0.82, 1, 0.7, 0.9, 0.76]

/** For devices without WebGL: the same idea, rendered with DOM and CSS only. */
export default function FallbackExperience() {
  const [stage, setStage] = useState('intro')
  const [x, setX] = useState(0)
  const [visited, setVisited] = useState(0)
  const track = useRef()
  const drag = useRef(false)

  const move = (clientX) => {
    const r = track.current.getBoundingClientRect()
    const k = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
    setX(k)
    setVisited((v) => {
      const n = Math.max(v, k)
      if (n > 0.97 && v <= 0.97) {
        audio.boom()
        emit('flash', { hold: 0.2 })
        setTimeout(() => setStage('world'), 500)
      }
      return n
    })
  }

  return (
    <div className="fb">
      <AnimatePresence mode="wait">
        {stage === 'intro' && (
          <motion.section key="i" className="fb-intro" exit={{ opacity: 0 }}>
            <h1 className="fb-title">
              DON’T JUST EXIST. <span className="serif">Live.</span>
            </h1>
            <div
              className="fb-track"
              ref={track}
              onPointerDown={(e) => {
                drag.current = true
                e.currentTarget.setPointerCapture(e.pointerId)
                move(e.clientX)
              }}
              onPointerMove={(e) => drag.current && move(e.clientX)}
              onPointerUp={() => (drag.current = false)}
            >
              {LINES.map((l, i) => (
                <i
                  key={i}
                  className={`fb-line fb-line--${i}`}
                  style={{ width: `${l * 100}%`, '--cut': `${Math.max(0, (visited - (1 - l) / 2) / l) * 100}%` }}
                />
              ))}
              <div className="fb-card" style={{ left: `${x * 100}%` }}>
                <b>OFFLINE®</b>
                <span className="mono">0FF1 1NE0 ···· 0001</span>
              </div>
            </div>
            <p className="mono dim">DRAG TO BREAK THE ROUTINE.</p>
            <button className="link-btn" onClick={() => setStage('world')}>
              ENTER THE UNKNOWN
            </button>
          </motion.section>
        )}
        {stage === 'world' && (
          <motion.section key="w" className="fb-world" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h1 className="fb-big">
              GO OFFLINE<span className="serif">.</span>
            </h1>
            <p className="serif fb-sub">Your life is happening right now. Explore something. Break a pattern. Follow your curiosity.</p>
            <div className="fb-actions">
              <button className="btn btn--solid" onClick={() => setState({ modal: 'adventure' })}>
                TAKE ME SOMEWHERE RANDOM.
              </button>
              <button className="btn" onClick={() => setState({ modal: 'challenge' })}>
                GIVE ME A LIFE CHALLENGE.
              </button>
              <button className="btn" onClick={() => setStage('thoughts')}>
                03 — RANDOM THOUGHTS
              </button>
            </div>
            <p className="mono dim fb-note">THIS DEVICE CANNOT RENDER 3D. THE REAL WORLD, HOWEVER, RENDERS BEAUTIFULLY.</p>
          </motion.section>
        )}
        {stage === 'thoughts' && (
          <motion.section key="t" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <ThoughtsOverlay />
            <button className="link-btn fb-back" onClick={() => setStage('world')}>
              ← BACK TO THE WORLD
            </button>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  )
}
