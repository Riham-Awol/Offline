export const rand = (a = 0, b = 1) => a + Math.random() * (b - a)
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

/** Seeded PRNG (mulberry32) — deterministic layouts. */
export function seeded(seed = 1) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/** A shuffle-bag: every item is drawn once before any repeats, and never the same twice in a row. */
export function bag(items) {
  let pool = []
  let last = null
  return () => {
    if (!pool.length) {
      pool = [...items].sort(() => Math.random() - 0.5)
      if (pool.length > 1 && pool[pool.length - 1] === last) pool.unshift(pool.pop())
    }
    last = pool.pop()
    return last
  }
}

export function gauss() {
  let u = 0
  let v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}
