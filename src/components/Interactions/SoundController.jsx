import { useEffect } from 'react'
import { useStore } from '../../lib/store'
import { audio } from '../../lib/audio'

/** Keeps the audio engine in sync with the visitor's choices. Never autoplays. */
export default function SoundController() {
  const sound = useStore((s) => s.sound)
  const music = useStore((s) => s.music)
  useEffect(() => {
    if (!audio.ctx && !sound) return
    audio.setEnabled(sound)
  }, [sound])
  useEffect(() => {
    if (!audio.ctx) return
    audio.setMusic(sound && music)
  }, [sound, music])
  // Pause the score when the tab is hidden — the world outside is louder anyway.
  useEffect(() => {
    const v = () => {
      if (!audio.ctx) return
      if (document.hidden) audio.ctx.suspend?.()
      else if (sound) audio.ctx.resume?.()
    }
    document.addEventListener('visibilitychange', v)
    return () => document.removeEventListener('visibilitychange', v)
  }, [sound])
  return null
}
