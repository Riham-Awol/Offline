import { useEffect, useMemo, useState } from 'react'
import { TRANSMISSIONS } from '../../../lib/content'
import { pick } from '../../../lib/random'
import { audio } from '../../../lib/audio'

const GLYPHS = '█▓▒░<>/\\|=+*#%@01'

/** A secret message decrypting itself, one character at a time. */
export default function Transmission() {
  const msg = useMemo(() => pick(TRANSMISSIONS), [])
  const id = useMemo(() => Math.floor(Math.random() * 900 + 100), [])
  const [out, setOut] = useState(() => msg.replace(/\S/g, '█'))
  useEffect(() => {
    let frame = 0
    const total = msg.length * 2 + 20
    const t = setInterval(() => {
      frame++
      const revealed = Math.max(0, frame - 18) / 2
      setOut(
        msg
          .split('')
          .map((c, i) => (c === ' ' ? ' ' : i < revealed ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(''),
      )
      if (frame % 6 === 0) audio.tick(Math.random() * 2 - 1)
      if (frame > total) clearInterval(t)
    }, 45)
    return () => clearInterval(t)
  }, [msg])
  return (
    <div className="xp">
      <span className="xp-kicker mono">INCOMING TRANSMISSION #{id} — ORIGIN UNKNOWN</span>
      <p className="xp-cipher mono">{out}</p>
      <p className="xp-note mono dim">END OF MESSAGE. THIS WINDOW WILL NOT SELF-DESTRUCT. YOUR EXCUSES MIGHT.</p>
    </div>
  )
}
