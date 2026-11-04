import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { emit, on } from '../../lib/bus'
import { audio } from '../../lib/audio'
import './intro.css'

const HEADING = ["DON'T", 'JUST', 'EXIST.', 'LIVE.']

export default function IntroOverlay() {
  const [broken, setBroken] = useState(0)
  const [gone, setGone] = useState(false)
  const [touched, setTouched] = useState(false)
  const [showHelp, setShowHelp] = useState(false)

  useEffect(() => on('intro:progress', setBroken), [])
  useEffect(() => on('intro:sequence', () => setGone(true)), [])
  useEffect(() => on('intro:dragstart', () => setTouched(true)), [])
  // If nobody has touched the card after a while, the escape hatch glows a little brighter.
  useEffect(() => {
    const t = setTimeout(() => setShowHelp(true), 9000)
    return () => clearTimeout(t)
  }, [])

  return (
    <AnimatePresence>
      {!gone && (
        <motion.div
          className="intro-ui"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, filter: 'blur(12px)', transition: { duration: 0.9 } }}
        >
          <h1 className="intro-title" aria-label="Don't just exist. Live.">
            {HEADING.map((w, i) => (
              <span className={`intro-word ${w === 'LIVE.' ? 'is-live' : ''}`} key={w} aria-hidden>
                <motion.span
                  initial={{ y: '110%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.35 + i * 0.14, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                >
                  {w}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.div
            className="intro-meta"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 1 }}
          >
            <span className="mono dim">FIG. 01 — THE ROUTINE</span>
            <span className="intro-ticks" aria-label={`${broken} of 5 lines broken`}>
              {[0, 1, 2, 3, 4].map((i) => (
                <i key={i} className={i < broken ? 'on' : ''} />
              ))}
              <span className="mono">{String(broken).padStart(2, '0')} / 05</span>
            </span>
          </motion.div>

          <motion.div
            className={`intro-instruction ${touched ? 'is-touched' : ''}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.6, duration: 1 }}
          >
            <span className="mono">DRAG TO BREAK THE ROUTINE.</span>
            <span className="intro-arrow" aria-hidden>
              <i />
            </span>
          </motion.div>

          <motion.button
            className={`intro-enter ${showHelp ? 'is-help' : ''}`}
            data-cursor="ENTER"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.4, duration: 1.2 }}
            onClick={() => {
              audio.click()
              emit('intro:auto')
            }}
          >
            <span className="mono">ENTER THE UNKNOWN</span>
            <span className="intro-enter-line" />
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
