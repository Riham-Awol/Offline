import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { on } from '../../lib/bus'
import { audio } from '../../lib/audio'
import { setState } from '../../lib/store'
import { vibrate } from '../../lib/device'

const VARIANTS = {
  anomaly: {
    title: 'SYSTEM ANOMALY',
    line: 'Curiosity detected. You pressed the button you were told not to press. Good — do more of that out there.',
  },
  autopilot: {
    title: 'AUTOPILOT: OFF',
    line: '↑ ↑ ↓ ↓ ← → ← → B A. You remembered a code from another life. What else have you forgotten you know?',
  },
}

/** The unexpected visual event: the whole page tears, inverts, and the 3D world scatters. */
export default function Anomaly() {
  const [v, setV] = useState(null)
  useEffect(() => {
    const fire = (kind) => () => {
      setV(kind)
      setState({ anomaly: true })
      document.documentElement.classList.add('is-anomaly')
      audio.glitch()
      vibrate([20, 40, 20])
      setTimeout(() => document.documentElement.classList.remove('is-anomaly'), 1400)
      setTimeout(() => {
        setV(null)
        setState({ anomaly: false })
      }, 5200)
    }
    const a = on('anomaly', fire('anomaly'))
    const b = on('autopilot', fire('autopilot'))
    return () => {
      a()
      b()
    }
  }, [])
  const data = v && VARIANTS[v]
  return (
    <>
      <svg className="anomaly-svg" aria-hidden>
        <filter id="tear">
          <feTurbulence type="fractalNoise" baseFrequency="0.002 0.28" numOctaves="1" seed="3">
            <animate attributeName="seed" values="1;9;4;12;2" dur="0.6s" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale="60" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <AnimatePresence>
        {data && (
          <motion.div
            className="anomaly"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, filter: 'blur(14px)' }}
            transition={{ duration: 0.4 }}
            role="status"
          >
            <motion.h2
              className="anomaly-title"
              initial={{ letterSpacing: '1em', opacity: 0 }}
              animate={{ letterSpacing: '0.02em', opacity: 1 }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              data-text={data.title}
            >
              {data.title}
            </motion.h2>
            <motion.p className="anomaly-line serif" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 1 }}>
              {data.line}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
