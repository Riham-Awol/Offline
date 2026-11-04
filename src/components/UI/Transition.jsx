import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from '../../lib/store'

const ease = [0.76, 0, 0.24, 1]

/** Cinematic curtain between scenes: two blades close, a line of light, the destination's name. */
export default function Transition() {
  const on = useStore((s) => s.transitioning)
  const label = useStore((s) => s.transitionLabel)
  return (
    <AnimatePresence>
      {on && (
        <motion.div className="transition" key="t" aria-live="polite">
          <motion.div
            className="transition-blade transition-blade--top"
            initial={{ y: '-100%' }}
            animate={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ duration: 0.75, ease }}
          />
          <motion.div
            className="transition-blade transition-blade--bottom"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.75, ease }}
          />
          <motion.div
            className="transition-line"
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1, transition: { delay: 0.45, duration: 0.7, ease } }}
            exit={{ scaleX: 0, opacity: 0, transition: { duration: 0.3 } }}
          />
          <motion.div
            className="transition-label mono"
            initial={{ opacity: 0, letterSpacing: '0.1em' }}
            animate={{ opacity: 1, letterSpacing: '0.5em', transition: { delay: 0.5, duration: 0.9 } }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
          >
            {label}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
