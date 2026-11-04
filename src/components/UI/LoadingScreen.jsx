import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { setState } from '../../lib/store'
import { audio } from '../../lib/audio'

const BOOT = [
  ['LOADING REALITY v2.0.26', 'OK'],
  ['CALIBRATING CURIOSITY', 'OK'],
  ['MEASURING TIME SPENT SCROLLING', 'TOO MUCH'],
  ['WARNING: AUTOPILOT DETECTED', '!'],
  ['DISENGAGING ROUTINE', 'OK'],
  ['RENDERING THE UNKNOWN', 'OK'],
]

/** A boot sequence that feels like being plugged into a simulation. */
export default function LoadingScreen({ onDone }) {
  const [lines, setLines] = useState(0)
  const [pct, setPct] = useState(0)
  const [ready, setReady] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const start = performance.now()
    const DURATION = 2900
    let raf
    const loop = (now) => {
      const t = Math.min(1, (now - start) / DURATION)
      // Uneven, slightly hesitant progress — machines that think.
      const eased = t < 0.6 ? t * 1.1 : 0.66 + (t - 0.6) * 0.85
      setPct(Math.min(100, Math.floor(eased * 100)))
      setLines(Math.min(BOOT.length, Math.floor(t * (BOOT.length + 0.6))))
      if (t < 1) raf = requestAnimationFrame(loop)
      else setReady(true)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  const enter = async (withSound) => {
    if (leaving) return
    setLeaving(true)
    audio.ensure()
    if (withSound) {
      await audio.setEnabled(true)
      setState({ sound: true, music: true })
      audio.whoosh(0, 1.6)
    }
    setTimeout(() => setState({ booted: true }), 700)
  }

  return (
    <AnimatePresence>
      {!leaving ? (
        <motion.div
          className="loader"
          key="loader"
          exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.7, 0, 0.3, 1] } }}
        >
          <div className="loader-top mono">
            <span>OFFLINE® SIMULATION</span>
            <span className="dim">SESSION {String(Date.now()).slice(-6)}</span>
          </div>

          <div className="loader-center">
            <div className="loader-logo" aria-label="Offline">
              <span className="loader-glitch" data-text="OFFLINE">
                OFFLINE
              </span>
              <sup>®</sup>
            </div>
            <ul className="loader-boot mono">
              {BOOT.slice(0, lines).map(([l, s], i) => (
                <motion.li key={l} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}>
                  <span className="dim">{String(i + 1).padStart(2, '0')}</span>
                  <span>{l}</span>
                  <span className={s === 'OK' ? 'dim' : 'loader-warn'}>[{s}]</span>
                </motion.li>
              ))}
            </ul>
          </div>

          <div className="loader-bottom">
            <div className="loader-bar">
              <i style={{ transform: `scaleX(${pct / 100})` }} />
            </div>
            <div className="loader-row mono">
              <span className="loader-pct">{String(pct).padStart(3, '0')}%</span>
              <AnimatePresence>
                {ready && (
                  <motion.div
                    className="loader-choices"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <button className="btn btn--solid" data-cursor="ENTER" onClick={() => enter(true)} autoFocus>
                      ENTER WITH SOUND
                    </button>
                    <button className="btn" data-cursor="ENTER" onClick={() => enter(false)}>
                      ENTER IN SILENCE
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <p className="loader-note mono dim">BEST WITH HEADPHONES. BETTER WITH CURIOSITY.</p>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="blackout"
          className="loader loader--blackout"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ delay: 0.9, duration: 1.4 }}
          onAnimationComplete={() => onDone?.()}
        />
      )}
    </AnimatePresence>
  )
}
