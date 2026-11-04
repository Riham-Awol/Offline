import { useEffect, useRef } from 'react'

/** Visual experiment: two thousand particles flock along a flow field and follow your hand. */
export default function Murmuration() {
  const ref = useRef()
  useEffect(() => {
    const c = ref.current
    const ctx = c.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    let w = 0
    let h = 0
    const resize = () => {
      w = c.clientWidth
      h = c.clientHeight
      c.width = w * dpr
      c.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const N = window.innerWidth < 700 ? 900 : 2000
    const ps = Array.from({ length: N }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: 0, vy: 0 }))
    const m = { x: w / 2, y: h / 2, on: false }
    const mv = (e) => {
      const r = c.getBoundingClientRect()
      m.x = e.clientX - r.left
      m.y = e.clientY - r.top
      m.on = true
    }
    c.addEventListener('pointermove', mv)
    c.addEventListener('pointerdown', mv)
    window.addEventListener('resize', resize)
    let raf
    let t = 0
    const day = document.documentElement.dataset.mode === 'day'
    const loop = () => {
      t += 0.004
      ctx.fillStyle = day ? 'rgba(213,216,223,0.18)' : 'rgba(7,8,12,0.16)'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = day ? 'rgba(13,15,20,0.75)' : 'rgba(245,245,247,0.8)'
      for (const p of ps) {
        const a = Math.sin(p.x * 0.004 + t) * Math.cos(p.y * 0.005 - t * 1.3) * Math.PI * 2
        p.vx += Math.cos(a) * 0.08
        p.vy += Math.sin(a) * 0.08
        if (m.on) {
          const dx = m.x - p.x
          const dy = m.y - p.y
          const d = Math.hypot(dx, dy) + 1
          const f = Math.min(1.2, 90 / d)
          p.vx += (dx / d) * f * 0.12 + (-dy / d) * f * 0.25
          p.vy += (dy / d) * f * 0.12 + (dx / d) * f * 0.25
        }
        p.vx *= 0.94
        p.vy *= 0.94
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0) p.x += w
        if (p.x > w) p.x -= w
        if (p.y < 0) p.y += h
        if (p.y > h) p.y -= h
        ctx.fillRect(p.x, p.y, 1.4, 1.4)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      c.removeEventListener('pointermove', mv)
      c.removeEventListener('pointerdown', mv)
      window.removeEventListener('resize', resize)
    }
  }, [])
  return (
    <div className="xp xp--wide">
      <span className="xp-kicker mono">VISUAL EXPERIMENT 07 — MURMURATION · MOVE THROUGH IT</span>
      <canvas ref={ref} className="murmur" />
      <p className="xp-note mono dim">REAL STARLINGS DO THIS EVERY WINTER EVENING. GO FIND THEM.</p>
    </div>
  )
}
