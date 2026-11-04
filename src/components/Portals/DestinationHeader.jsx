import { motion } from 'framer-motion'
import './portals.css'

const ease = [0.16, 1, 0.3, 1]

/** Title block shared by every destination: index, name, a line of poetry, and a whispered instruction. */
export default function DestinationHeader({ index, title, line, hint, align = 'left' }) {
  return (
    <div className={`dest-head dest-head--${align}`}>
      <motion.span className="dest-index mono" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
        {index}
      </motion.span>
      <h1 className="dest-title">
        {title.split(' ').map((w, i) => (
          <span key={i} className="dest-word">
            <motion.span initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ delay: 0.9 + i * 0.1, duration: 1.1, ease }}>
              {w}
            </motion.span>
          </span>
        ))}
      </h1>
      {line && (
        <motion.p className="dest-line serif" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4, duration: 1 }}>
          {line}
        </motion.p>
      )}
      {hint && (
        <motion.p className="dest-hint mono" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2, duration: 1 }}>
          {hint}
        </motion.p>
      )}
    </div>
  )
}
