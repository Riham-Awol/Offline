import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Lenis from 'lenis'
import DestinationHeader from './DestinationHeader'
import ThoughtText from '../UI/ThoughtText'
import { THOUGHTS } from '../../lib/content'
import { bag } from '../../lib/random'
import { emit } from '../../lib/bus'
import { useBus } from '../../hooks/useBus'
import { audio } from '../../lib/audio'

const ease = [0.16, 1, 0.3, 1]

/** The archive scrolls with Lenis — the one place in OFFLINE where scrolling is allowed. */
function Archive({ onPick, onClose }) {
  const wrap = useRef()
  const content = useRef()
  useEffect(() => {
    const lenis = new Lenis({ wrapper: wrap.current, content: content.current, smoothWheel: true, lerp: 0.08 })
    let raf
    const loop = (t) => {
      lenis.raf(t)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      lenis.destroy()
    }
  }, [])
  return (
    <motion.div
      className="archive is-interactive"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ duration: 0.7, ease }}
    >
      <div className="archive-head mono">
        <span>THE ARCHIVE — {THOUGHTS.length} THOUGHTS</span>
        <button className="link-btn" onClick={onClose}>
          CLOSE
        </button>
      </div>
      <div className="archive-scroll" ref={wrap} data-lenis-prevent>
        <ol className="archive-list" ref={content}>
          {THOUGHTS.map((t, i) => (
            <li key={i}>
              <button className="archive-item" onClick={() => onPick(i)} data-cursor="READ">
                <span className="mono dim">{String(i + 1).padStart(2, '0')}</span>
                <span className="serif">{t}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </motion.div>
  )
}

export default function ThoughtsOverlay() {
  const next = useMemo(() => bag(THOUGHTS.map((_, i) => i)), [])
  const [idx, setIdx] = useState(() => next())
  const [archive, setArchive] = useState(false)
  const [sat, setSat] = useState(false)

  const show = useCallback((i) => {
    setIdx(i)
    setSat(false)
    emit('thought:change')
    audio.whoosh(0, 0.6)
  }, [])
  const randomize = useCallback(() => show(next()), [next, show])

  useBus('thought:pick', show)

  useEffect(() => {
    const k = (e) => {
      if (e.target.closest?.('input, textarea, button')) return
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        randomize()
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [randomize])

  // Sit with it: after twelve quiet seconds, a small acknowledgement.
  useEffect(() => {
    const t = setTimeout(() => setSat(true), 12000)
    return () => clearTimeout(t)
  }, [idx])

  return (
    <div className="dest-ui">
      <DestinationHeader index="03 / 04" title="RANDOM THOUGHTS" hint="CLICK THE LIGHTS · SPACE FOR ANOTHER" />
      <div className="thought-stage">
        <span className="thought-count mono">
          THOUGHT {String(idx + 1).padStart(2, '0')} / {THOUGHTS.length}
        </span>
        <AnimatePresence mode="wait">
          <ThoughtText key={idx} text={THOUGHTS[idx]} />
        </AnimatePresence>
        <AnimatePresence>
          {sat && (
            <motion.p className="thought-sat mono" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.5 }}>
              YOU SAT WITH THAT ONE FOR A WHILE. GOOD.
            </motion.p>
          )}
        </AnimatePresence>
        <div className="thought-actions">
          <button className="btn btn--solid" onClick={randomize} data-cursor="SHUFFLE">
            <span className="thought-spin">↻</span> RANDOMIZE
          </button>
          <button className="btn" onClick={() => setArchive(true)} data-cursor="OPEN">
            THE ARCHIVE
          </button>
        </div>
      </div>
      <AnimatePresence>
        {archive && (
          <Archive
            onClose={() => setArchive(false)}
            onPick={(i) => {
              show(i)
              setArchive(false)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
