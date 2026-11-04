import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Modal from '../UI/Modal'
import { getState, setState, useStore } from '../../lib/store'
import { bag, pick } from '../../lib/random'
import { go, SCENE_LABELS } from '../../lib/navigation'
import { audio } from '../../lib/audio'
import ThoughtCard from './experiences/ThoughtCard'
import Question from './experiences/Question'
import Transmission from './experiences/Transmission'
import Breathe from './experiences/Breathe'
import CoinFlip from './experiences/CoinFlip'
import PresenceTest from './experiences/PresenceTest'
import CatchTheMoment from './experiences/CatchTheMoment'
import Murmuration from './experiences/Murmuration'
import StrangeObject from './experiences/StrangeObject'
import './experiences/experiences.css'

const EXPERIENCES = [
  { id: 'travel', label: 'A JOURNEY' },
  { id: 'thought', label: 'A RANDOM THOUGHT', C: ThoughtCard },
  { id: 'question', label: 'A RANDOM QUESTION', C: Question },
  { id: 'transmission', label: 'A SECRET MESSAGE', C: Transmission },
  { id: 'presence', label: 'A MINI GAME', C: PresenceTest },
  { id: 'catch', label: 'A MINI GAME', C: CatchTheMoment },
  { id: 'murmur', label: 'A VISUAL EXPERIMENT', C: Murmuration },
  { id: 'object', label: 'A STRANGE 3D OBJECT', C: StrangeObject, props: { variant: 'object' } },
  { id: 'world', label: 'A FLOATING WORLD', C: StrangeObject, props: { variant: 'world' } },
  { id: 'breathe', label: 'A PAUSE', C: Breathe },
  { id: 'coin', label: 'A DECISION', C: CoinFlip },
]

/** "TAKE ME SOMEWHERE RANDOM." — every roll lands somewhere different. */
export default function RandomAdventure() {
  const open = useStore((s) => s.modal === 'adventure')
  const draw = useMemo(() => bag(EXPERIENCES), [])
  const [xp, setXp] = useState(null)
  const [n, setN] = useState(0)
  const [rolling, setRolling] = useState(false)
  const firstRoll = useRef(true)

  const roll = () => {
    let next = draw()
    // Travel only makes sense where there is somewhere to travel to.
    if (next.id === 'travel' && (!getState().webgl || firstRoll.current)) next = draw()
    firstRoll.current = false
    if (next.id === 'travel') {
      const s = getState()
      const options = ['reality', 'space', 'thoughts', ...(s.secretUnlocked ? ['secret'] : [])].filter((d) => d !== s.scene)
      const dest = pick(options)
      setState({ modal: null })
      setTimeout(() => go(dest, { label: `THE DICE CHOSE — ${SCENE_LABELS[dest]}` }), 350)
      return
    }
    setRolling(true)
    audio.whoosh(0, 0.7)
    setTimeout(() => {
      setXp(next)
      setN((v) => v + 1)
      setRolling(false)
    }, 420)
  }

  useEffect(() => {
    if (open) roll()
    else setXp(null)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const C = xp?.C
  return (
    <Modal open={open} onClose={() => setState({ modal: null })} label={`ADVENTURE Nº ${String(n).padStart(3, '0')} — ${xp?.label || '…'}`} className="modal--adventure">
      <AnimatePresence mode="wait">
        {!rolling && C && (
          <motion.div
            key={n}
            className="xp-wrap"
            initial={{ opacity: 0, scale: 0.97, filter: 'blur(10px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 1.02, filter: 'blur(10px)' }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <C {...(xp.props || {})} />
          </motion.div>
        )}
        {rolling && (
          <motion.div key="roll" className="xp-rolling mono" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            ROLLING THE DICE…
          </motion.div>
        )}
      </AnimatePresence>
      <div className="xp-footer">
        <button className="btn btn--solid" onClick={roll} data-cursor="ROLL">
          ⟳ SOMEWHERE ELSE
        </button>
      </div>
    </Modal>
  )
}
