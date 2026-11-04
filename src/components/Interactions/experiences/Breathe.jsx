import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

const STEPS = [
  { label: 'BREATHE IN', d: 4, s: 1.6 },
  { label: 'HOLD', d: 4, s: 1.6 },
  { label: 'BREATHE OUT', d: 6, s: 0.8 },
]

export default function Breathe() {
  const [i, setI] = useState(0)
  const [cycles, setCycles] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => {
      setI((n) => (n + 1) % STEPS.length)
      if (i === STEPS.length - 1) setCycles((c) => c + 1)
    }, STEPS[i].d * 1000)
    return () => clearTimeout(t)
  }, [i])
  const st = STEPS[i]
  return (
    <div className="xp">
      <span className="xp-kicker mono">ONE MINUTE. NOTHING ELSE.</span>
      <div className="breathe">
        <motion.div className="breathe-orb" animate={{ scale: st.s }} transition={{ duration: st.d, ease: 'easeInOut' }} />
        <motion.span key={i} className="breathe-label mono" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {st.label}
        </motion.span>
      </div>
      <p className="xp-note mono dim">{cycles >= 4 ? 'YOU ARE HERE. THAT WAS THE WHOLE POINT.' : `CYCLE ${cycles + 1} / 4`}</p>
    </div>
  )
}
