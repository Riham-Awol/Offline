import { useEffect, useMemo, useState } from 'react'
import { QUESTIONS } from '../../../lib/content'
import { pick } from '../../../lib/random'
import ThoughtText from '../../UI/ThoughtText'

export default function Question() {
  const q = useMemo(() => pick(QUESTIONS), [])
  const [left, setLeft] = useState(15)
  useEffect(() => {
    if (left <= 0) return
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
  }, [left])
  return (
    <div className="xp">
      <span className="xp-kicker mono">A QUESTION — ANSWER IT OUT LOUD</span>
      <ThoughtText text={q} className="xp-big" />
      <div className="xp-timer" aria-label={`${left} seconds`}>
        <i style={{ transform: `scaleX(${left / 15})` }} />
      </div>
      <p className="xp-note mono dim">{left > 0 ? `${left} SECONDS. NO TYPING. JUST SAY IT.` : 'NOW ASK SOMEONE ELSE THE SAME QUESTION.'}</p>
    </div>
  )
}
