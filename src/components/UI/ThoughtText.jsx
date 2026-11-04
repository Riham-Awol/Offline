import { motion } from 'framer-motion'

const ease = [0.16, 1, 0.3, 1]

/** Words surface one at a time out of a blur — used for thoughts, questions and challenges. */
export default function ThoughtText({ text, className = '' }) {
  const words = text.split(' ')
  return (
    <motion.p className={`thought-text serif ${className}`} key={text} aria-live="polite">
      {words.map((w, i) => (
        <motion.span
          key={i}
          className="thought-word"
          initial={{ opacity: 0, y: 24, filter: 'blur(12px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -16, filter: 'blur(10px)', transition: { duration: 0.35, delay: i * 0.015 } }}
          transition={{ duration: 0.9, delay: i * 0.055, ease }}
        >
          {w}&nbsp;
        </motion.span>
      ))}
    </motion.p>
  )
}
