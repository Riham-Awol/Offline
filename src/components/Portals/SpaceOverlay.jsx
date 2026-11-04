import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import DestinationHeader from './DestinationHeader'
import { useBus } from '../../hooks/useBus'

export default function SpaceOverlay() {
  const [msg, setMsg] = useState(null)
  const [seen, setSeen] = useState(() => new Set())
  useBus('space:reveal', (d) => {
    setMsg({ ...d, id: Math.random() })
    setSeen((s) => new Set(s).add(d.name))
  })
  return (
    <div className="dest-ui">
      <DestinationHeader
        index="02 / 04"
        title="LOST IN SPACE"
        line="Getting lost is how you find the places nobody gave you directions to."
        hint="DRAG TO ORBIT · PINCH / SCROLL TO DRIFT · CLICK WHAT GLOWS"
      />
      <div className="dest-counter mono">
        <span className="dim">SIGNALS DECODED</span>
        <span className="dest-counter-n">{String(seen.size).padStart(2, '0')}</span>
      </div>
      <AnimatePresence mode="wait">
        {msg && (
          <motion.div
            key={msg.id}
            className="dest-panel"
            initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(8px)' }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="dest-panel-name mono">
              <span>
                {msg.kind} — {msg.name}
              </span>
              <button className="link-btn" style={{ padding: 0 }} onClick={() => setMsg(null)} aria-label="Dismiss">
                ✕
              </button>
            </div>
            <p className="dest-panel-msg serif">{msg.msg}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
