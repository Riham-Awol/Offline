import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { on } from '../../lib/bus'

/** Full-screen white flash used by the portal fly-through. */
export default function Flash() {
  const el = useRef()
  useEffect(
    () =>
      on('flash', ({ hold = 0.3, color = '#f5f5f7' } = {}) => {
        const node = el.current
        if (!node) return
        node.style.background = color
        gsap.killTweensOf(node)
        gsap
          .timeline()
          .to(node, { opacity: 1, duration: 0.4, ease: 'power2.in' })
          .to(node, { opacity: 0, duration: 1.6, ease: 'power2.out', delay: hold })
      }),
    [],
  )
  return <div ref={el} className="flash" />
}
