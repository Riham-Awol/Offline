import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import DestinationHeader from './DestinationHeader'
import { useBus } from '../../hooks/useBus'

const MILESTONES = {
  1: 'Reality is softer than it looks.',
  10: 'You are getting the hang of bending things.',
  25: 'Imagine what you could bend out there.',
  50: 'Fifty ripples. The pond outside is waiting.',
}

export default function RealityOverlay() {
  const [count, setCount] = useState(0)
  const [msg, setMsg] = useState(null)
  useBus('reality:ripple', () =>
    setCount((c) => {
      const n = c + 1
      if (MILESTONES[n]) setMsg(MILESTONES[n])
      return n
    }),
  )
  return (
    <div className="dest-ui">
      <DestinationHeader
        index="01 / 04"
        title="ALTER REALITY"
        line="Everything that feels solid was decided by someone. Push it."
        hint="DRAG · THROW · TAP THE FLOOR · MOVE TO BEND"
      />
      <div className="dest-counter mono">
        <span className="dim">RIPPLES CAUSED</span>
        <span className="dest-counter-n">{String(count).padStart(3, '0')}</span>
      </div>
      <AnimatePresence mode="wait">
        {msg && (
          <motion.p
            key={msg}
            className="dest-whisper serif"
            initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, filter: 'blur(6px)' }}
            transition={{ duration: 1 }}
            onAnimationComplete={() => setTimeout(() => setMsg((m) => (m === msg ? null : m)), 3000)}
          >
            {msg}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}
