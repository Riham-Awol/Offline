import { useEffect, useRef } from 'react'

/** Normalised pointer in [-1, 1] (y up), shared via ref so frame loops can read it without re-rendering. */
export function usePointer() {
  const p = useRef({ x: 0, y: 0, sx: 0, sy: 0, active: false })
  useEffect(() => {
    const mv = (e) => {
      p.current.x = (e.clientX / window.innerWidth) * 2 - 1
      p.current.y = -((e.clientY / window.innerHeight) * 2 - 1)
      p.current.active = true
    }
    window.addEventListener('pointermove', mv, { passive: true })
    window.addEventListener('pointerdown', mv, { passive: true })
    return () => {
      window.removeEventListener('pointermove', mv)
      window.removeEventListener('pointerdown', mv)
    }
  }, [])
  return p
}
