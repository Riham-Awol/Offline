import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { getState, setState, useStore } from '../../lib/store'
import { audio } from '../../lib/audio'
import { toast } from '../../lib/bus'

function SoundIcon({ on }) {
  return (
    <span className={`sound-bars ${on ? 'is-on' : ''}`} aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} style={{ animationDelay: `${i * 0.13}s` }} />
      ))}
    </span>
  )
}

/** Sound, ambient score, day/night, render quality. */
export default function Settings() {
  const sound = useStore((s) => s.sound)
  const music = useStore((s) => s.music)
  const mode = useStore((s) => s.mode)
  const quality = useStore((s) => s.quality)
  const [wipe, setWipe] = useState(null)

  const toggleSound = async () => {
    const next = !getState().sound
    audio.ensure()
    await audio.setEnabled(next)
    setState({ sound: next, music: next ? getState().music || true : getState().music })
    if (next) audio.click()
  }

  const toggleMode = (e) => {
    if (wipe) return
    const r = e.currentTarget.getBoundingClientRect()
    const next = getState().mode === 'night' ? 'day' : 'night'
    if (['intro', 'secret'].includes(getState().scene)) {
      setState({ mode: next })
      audio.tick()
      toast(next === 'day' ? 'DAYLIGHT DOESN’T REACH THIS PLACE. IT WILL OUT THERE.' : 'NIGHT IT IS.')
      return
    }
    setWipe({ x: r.left + r.width / 2, y: r.top + r.height / 2, to: next })
    audio.whoosh(0.6, 0.9)
    setTimeout(() => setState({ mode: next }), 550)
    setTimeout(() => setWipe(null), 1300)
  }

  return (
    <>
      <div className="settings">
        <button className="settings-btn" onClick={toggleSound} aria-pressed={sound} data-cursor={sound ? 'MUTE' : 'SOUND'} aria-label="Toggle sound">
          <SoundIcon on={sound && music} />
          <span className="mono">{sound ? 'SOUND ON' : 'SOUND OFF'}</span>
        </button>
        {sound && (
          <button
            className="settings-btn"
            onClick={() => {
              setState({ music: !music })
              audio.tick()
            }}
            aria-pressed={music}
            aria-label="Toggle ambient music"
            data-cursor="AMBIENT"
          >
            <span className="mono">{music ? 'AMBIENT ●' : 'AMBIENT ○'}</span>
          </button>
        )}
        <button className="settings-btn" onClick={toggleMode} aria-label={`Switch to ${mode === 'night' ? 'day' : 'night'}`} data-cursor={mode === 'night' ? 'DAY' : 'NIGHT'}>
          <span className={`mode-glyph ${mode}`} aria-hidden />
          <span className="mono">{mode === 'night' ? 'NIGHT' : 'DAY'}</span>
        </button>
        <button
          className="settings-btn settings-btn--q"
          onClick={() => {
            setState({ quality: quality === 'high' ? 'low' : 'high' })
            audio.tick()
          }}
          aria-label="Toggle render quality"
          data-cursor="QUALITY"
          title="Render quality"
        >
          <span className="mono">{quality === 'high' ? 'HI-FI' : 'LO-FI'}</span>
        </button>
      </div>
      <AnimatePresence>
        {wipe && (
          <motion.div
            className="mode-wipe"
            style={{ background: wipe.to === 'day' ? '#d5d8df' : '#07080c' }}
            initial={{ clipPath: `circle(0px at ${wipe.x}px ${wipe.y}px)`, opacity: 1 }}
            animate={{ clipPath: `circle(150vmax at ${wipe.x}px ${wipe.y}px)` }}
            exit={{ opacity: 0, transition: { duration: 0.7 } }}
            transition={{ duration: 0.6, ease: [0.7, 0, 0.3, 1] }}
          />
        )}
      </AnimatePresence>
    </>
  )
}
