import { useEffect, useRef, useState } from 'react'
import { on } from '../../lib/bus'
import { isTouch } from '../../lib/device'

/** Dot + lagging ring. Grows and shows a label over anything interactive (DOM or 3D). */
export default function CustomCursor() {
  const dot = useRef()
  const ring = useRef()
  const [label, setLabel] = useState('')
  const [domLabel, setDomLabel] = useState('')
  const [down, setDown] = useState(false)

  useEffect(() => {
    if (isTouch) return
    document.body.classList.add('has-cursor')
    const pos = { x: innerWidth / 2, y: innerHeight / 2 }
    const lag = { ...pos }
    let raf
    const move = (e) => {
      pos.x = e.clientX
      pos.y = e.clientY
      const el = e.target.closest?.('[data-cursor], button, a, input')
      if (el) setDomLabel(el.getAttribute('data-cursor') ?? '')
      else setDomLabel(null)
    }
    const loop = () => {
      lag.x += (pos.x - lag.x) * 0.16
      lag.y += (pos.y - lag.y) * 0.16
      if (dot.current) dot.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`
      if (ring.current) ring.current.style.transform = `translate3d(${lag.x}px, ${lag.y}px, 0)`
      raf = requestAnimationFrame(loop)
    }
    const d = () => setDown(true)
    const u = () => setDown(false)
    const leave = () => dot.current && (dot.current.parentElement.style.opacity = 0)
    const enter = () => dot.current && (dot.current.parentElement.style.opacity = 1)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', d)
    window.addEventListener('pointerup', u)
    document.addEventListener('mouseleave', leave)
    document.addEventListener('mouseenter', enter)
    raf = requestAnimationFrame(loop)
    const off = on('cursor', setLabel)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', d)
      window.removeEventListener('pointerup', u)
      document.removeEventListener('mouseleave', leave)
      document.removeEventListener('mouseenter', enter)
      document.body.classList.remove('has-cursor')
      off()
    }
  }, [])

  if (isTouch) return null
  // DOM hover wins over 3D hover; `null` means "not over a DOM control".
  const active = domLabel !== null ? domLabel : label
  const hovering = domLabel !== null || !!label
  return (
    <div className="cursor" aria-hidden>
      <div ref={dot} className="cursor-dot" />
      <div ref={ring} className={`cursor-ring ${hovering ? 'is-hover' : ''} ${down ? 'is-down' : ''}`}>
        <span className="cursor-label mono">{active}</span>
      </div>
    </div>
  )
}
