import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { on } from '../../lib/bus'

export default function Toasts() {
  const [items, setItems] = useState([])
  useEffect(
    () =>
      on('toast', (text) => {
        const id = Math.random()
        setItems((l) => [...l.slice(-2), { id, text }])
        setTimeout(() => setItems((l) => l.filter((i) => i.id !== id)), 4200)
      }),
    [],
  )
  return (
    <div className="toasts" role="status" aria-live="polite">
      <AnimatePresence>
        {items.map((i) => (
          <motion.div
            key={i.id}
            className="toast mono"
            initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <i />
            {i.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
