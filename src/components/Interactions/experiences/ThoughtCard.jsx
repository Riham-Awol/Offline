import { useMemo } from 'react'
import { THOUGHTS } from '../../../lib/content'
import { pick } from '../../../lib/random'
import ThoughtText from '../../UI/ThoughtText'

export default function ThoughtCard() {
  const t = useMemo(() => pick(THOUGHTS), [])
  return (
    <div className="xp">
      <span className="xp-kicker mono">A RANDOM THOUGHT, DELIVERED</span>
      <ThoughtText text={t} className="xp-big" />
      <p className="xp-note mono dim">CARRY IT FOR THE REST OF THE DAY.</p>
    </div>
  )
}
