import { useState } from 'react'
import { motion } from 'framer-motion'
import { audio } from '../../../lib/audio'

const YES = ['YES. DO IT.', 'YES. TODAY, IDEALLY.', 'YES. YOU ALREADY KNEW.']
const NOPE = ['NO? NOTICE HOW YOU FELT JUST NOW.', 'NO — BUT YOU HOPED FOR YES. THERE IS YOUR ANSWER.']

export default function CoinFlip() {
  const [state, setState] = useState(null)
  const [spin, setSpin] = useState(0)
  const flip = () => {
    const heads = Math.random() < 0.5
    setSpin((s) => s + 1800 + (heads ? 0 : 180))
    audio.tone({ freq: 1800, dur: 0.08, vol: 0.05 })
    setState(null)
    setTimeout(() => {
      setState(heads ? YES[Math.floor(Math.random() * YES.length)] : NOPE[Math.floor(Math.random() * NOPE.length)])
      audio.chime(heads ? 4 : 1)
    }, 1600)
  }
  return (
    <div className="xp">
      <span className="xp-kicker mono">THINK OF A DECISION YOU HAVE BEEN POSTPONING</span>
      <motion.button className="coin" onClick={flip} animate={{ rotateY: spin }} transition={{ duration: 1.6, ease: [0.2, 0.8, 0.2, 1] }} data-cursor="FLIP">
        <span className="coin-face">YES</span>
        <span className="coin-face coin-back">NO</span>
      </motion.button>
      <p className="xp-big serif xp-coin-result">{state || (spin ? '…' : 'Flip the coin.')}</p>
      <p className="xp-note mono dim">THE COIN WAS NEVER THE POINT. YOUR REACTION IS.</p>
    </div>
  )
}
