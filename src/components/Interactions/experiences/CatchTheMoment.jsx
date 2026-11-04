import { useEffect, useRef, useState } from 'react'
import { audio } from '../../../lib/audio'
import { vibrate } from '../../../lib/device'

const GOAL = 3
const TIME = 12

/** A small silver moment darts around. Catch it three times before it's gone. */
export default function CatchTheMoment() {
  const field = useRef()
  const orb = useRef()
  const [score, setScore] = useState(0)
  const [left, setLeft] = useState(TIME)
  const [state, setState] = useState('play')
  const pos = useRef({ x: 0.5, y: 0.5, vx: 0.3, vy: 0.22 })

  useEffect(() => {
    if (state !== 'play') return
    let raf
    let last = performance.now()
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const p = pos.current
      // wander
      p.vx += (Math.random() - 0.5) * 2.6 * dt
      p.vy += (Math.random() - 0.5) * 2.6 * dt
      const sp = Math.hypot(p.vx, p.vy)
      const max = 0.55 + score * 0.18
      if (sp > max) {
        p.vx *= max / sp
        p.vy *= max / sp
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.x < 0.05 || p.x > 0.95) p.vx *= -1
      if (p.y < 0.08 || p.y > 0.92) p.vy *= -1
      p.x = Math.min(0.95, Math.max(0.05, p.x))
      p.y = Math.min(0.92, Math.max(0.08, p.y))
      if (orb.current) orb.current.style.transform = `translate(${p.x * 100}cqw, ${p.y * 100}cqh) translate(-50%, -50%)`
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    const timer = setInterval(() => setLeft((l) => l - 1), 1000)
    return () => {
      cancelAnimationFrame(raf)
      clearInterval(timer)
    }
  }, [state, score])

  useEffect(() => {
    if (state === 'play' && left <= 0) setState('lost')
  }, [left, state])

  const hit = (e) => {
    e.stopPropagation()
    if (state !== 'play') return
    const n = score + 1
    setScore(n)
    audio.chime(n)
    vibrate(15)
    pos.current.vx *= -1.4
    pos.current.vy *= -1.4
    if (n >= GOAL) setState('won')
  }
  const reset = () => {
    setScore(0)
    setLeft(TIME)
    setState('play')
  }

  return (
    <div className="xp">
      <span className="xp-kicker mono">MINI GAME — CATCH THE MOMENT · {score} / {GOAL} · {Math.max(0, left)}S</span>
      <div className="catch" ref={field}>
        {state === 'play' && <button ref={orb} className="catch-orb" onPointerDown={hit} aria-label="Catch the moment" data-cursor="CATCH" />}
        {state !== 'play' && (
          <div className="catch-end">
            <p className="serif">{state === 'won' ? 'Caught it. Moments are like that — they only stay for those who reach.' : 'It got away. They usually do when we hesitate.'}</p>
            <button className="btn" onClick={reset}>
              PLAY AGAIN
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
