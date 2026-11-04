import { useEffect, useRef, useState } from 'react'
import { audio } from '../../../lib/audio'

/** Wait for the light, then tap. A tiny game about being present. */
export default function PresenceTest() {
  const [phase, setPhase] = useState('ready') // ready | wait | go | done | early
  const [ms, setMs] = useState(0)
  const t0 = useRef(0)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])

  const start = () => {
    setPhase('wait')
    timer.current = setTimeout(() => {
      t0.current = performance.now()
      setPhase('go')
      audio.tone({ freq: 1200, dur: 0.15, vol: 0.08 })
    }, 1500 + Math.random() * 3000)
  }
  const tap = () => {
    if (phase === 'ready' || phase === 'done' || phase === 'early') return start()
    if (phase === 'wait') {
      clearTimeout(timer.current)
      setPhase('early')
      audio.tone({ freq: 160, type: 'square', dur: 0.15, vol: 0.05 })
      return
    }
    if (phase === 'go') {
      setMs(Math.round(performance.now() - t0.current))
      setPhase('done')
      audio.chime(3)
    }
  }
  const verdict = ms < 230 ? 'Sharp. You are very much here.' : ms < 330 ? 'Present. Mostly.' : ms < 500 ? 'Half here, half somewhere else.' : 'Your mind was on a beach. Go join it.'

  return (
    <div className="xp">
      <span className="xp-kicker mono">MINI GAME — THE PRESENCE TEST</span>
      <button className={`presence presence--${phase}`} onPointerDown={tap} onKeyDown={(e) => e.key === ' ' && tap()} data-cursor="TAP">
        {phase === 'ready' && <span className="mono">TAP TO BEGIN. WHEN IT TURNS WHITE — TAP AGAIN.</span>}
        {phase === 'wait' && <span className="mono">WAIT FOR IT…</span>}
        {phase === 'go' && <span className="mono">NOW</span>}
        {phase === 'early' && <span className="mono">TOO EAGER. LIFE REWARDS A LITTLE PATIENCE. TAP TO RETRY.</span>}
        {phase === 'done' && (
          <span className="presence-result">
            <b>{ms}ms</b>
            <span className="serif">{verdict}</span>
            <span className="mono dim">TAP TO TRY AGAIN</span>
          </span>
        )}
      </button>
    </div>
  )
}
