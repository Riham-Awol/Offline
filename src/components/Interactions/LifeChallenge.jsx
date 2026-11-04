import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Modal from '../UI/Modal'
import { setState, useStore } from '../../lib/store'
import { bag } from '../../lib/random'
import { CHALLENGES } from '../../lib/content'
import { audio } from '../../lib/audio'
import { loadJSON, saveJSON } from '../../lib/persist'
import { toast } from '../../lib/bus'
import ThoughtText from '../UI/ThoughtText'
import './experiences/experiences.css'

/** Small, real-world dares. The point is to close the tab. */
export default function LifeChallenge() {
  const open = useStore((s) => s.modal === 'challenge')
  const next = useMemo(() => bag(CHALLENGES.map((_, i) => i)), [])
  const [idx, setIdx] = useState(null)
  const [accepted, setAccepted] = useState(() => loadJSON('offline.accepted', []))
  const [justAccepted, setJustAccepted] = useState(false)

  const another = () => {
    setIdx(next())
    setJustAccepted(false)
    audio.whoosh(0.3, 0.6)
  }
  useEffect(() => {
    if (open) another()
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const c = idx != null ? CHALLENGES[idx] : null
  const accept = () => {
    if (idx == null) return
    const list = accepted.includes(idx) ? accepted : [...accepted, idx]
    setAccepted(list)
    saveJSON('offline.accepted', list)
    setJustAccepted(true)
    audio.shimmer()
    if (list.length === 5) toast('FIVE CHALLENGES ACCEPTED. YOU ARE OFFICIALLY OFF AUTOPILOT.')
  }
  const sunset = new Date()
  sunset.setHours(19, 0, 0, 0)
  const validUntil = new Date() > sunset ? 'TOMORROW’S SUNSET' : 'TONIGHT’S SUNSET'

  return (
    <Modal open={open} onClose={() => setState({ modal: null })} label={`LIFE CHALLENGE Nº ${idx != null ? String(idx + 1).padStart(3, '0') : '…'}`} className="modal--challenge">
      {c && (
        <div className="xp challenge">
          <span className="xp-kicker mono">YOUR MISSION, SHOULD YOU CHOOSE TO LIVE IT</span>
          <AnimatePresence mode="wait">
            <ThoughtText key={idx} text={c.text} className="xp-big challenge-text" />
          </AnimatePresence>
          <dl className="challenge-meta mono">
            <div>
              <dt className="dim">DIFFICULTY</dt>
              <dd>
                {[1, 2, 3].map((d) => (
                  <i key={d} className={d <= c.level ? 'on' : ''} />
                ))}
              </dd>
            </div>
            <div>
              <dt className="dim">TIME</dt>
              <dd>{c.time}</dd>
            </div>
            <div>
              <dt className="dim">LOCATION</dt>
              <dd>{c.where}</dd>
            </div>
            <div>
              <dt className="dim">VALID UNTIL</dt>
              <dd>{validUntil}</dd>
            </div>
          </dl>
          <AnimatePresence mode="wait">
            {justAccepted ? (
              <motion.div key="acc" className="challenge-accepted" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <p className="serif">Accepted. This tab will still be here later. This moment won’t.</p>
                <p className="mono dim">CHALLENGES ACCEPTED: {String(accepted.length).padStart(2, '0')}</p>
              </motion.div>
            ) : (
              <motion.div key="act" className="xp-footer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <button className="btn btn--solid" onClick={accept} data-cursor="ACCEPT">
                  I’LL DO IT
                </button>
                <button className="btn" onClick={another} data-cursor="AGAIN">
                  GIVE ME ANOTHER
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          {justAccepted && (
            <button className="link-btn" onClick={another}>
              ANOTHER CHALLENGE →
            </button>
          )}
        </div>
      )}
    </Modal>
  )
}
