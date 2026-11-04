import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { getState } from '../../lib/store'
import { audio } from '../../lib/audio'

const IDLE_MS = 45000

/** "Are you still there?" — appears when the visitor goes quiet, or comes back after a while away. */
export default function StillThere() {
  const [state, setStateLocal] = useState(null) // null | 'ask' | 'yes' | 'no' | 'back'
  const [away, setAway] = useState(0)
  const timer = useRef()
  const hiddenAt = useRef(0)

  useEffect(() => {
    const reset = () => {
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        const s = getState()
        if (!s.modal && !s.transitioning && s.scene !== 'intro') {
          setStateLocal((cur) => cur || 'ask')
          audio.hover()
        }
      }, IDLE_MS)
    }
    const evs = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    reset()
    const vis = () => {
      if (document.hidden) hiddenAt.current = Date.now()
      else if (hiddenAt.current) {
        const secs = Math.round((Date.now() - hiddenAt.current) / 1000)
        hiddenAt.current = 0
        if (secs > 90) {
          setAway(secs)
          setStateLocal('back')
        }
      }
    }
    document.addEventListener('visibilitychange', vis)
    return () => {
      clearTimeout(timer.current)
      evs.forEach((e) => window.removeEventListener(e, reset))
      document.removeEventListener('visibilitychange', vis)
    }
  }, [])

  useEffect(() => {
    if (state === 'yes' || state === 'no') {
      const t = setTimeout(() => setStateLocal(null), 4200)
      return () => clearTimeout(t)
    }
  }, [state])

  const mins = Math.max(1, Math.round(away / 60))

  return (
    <AnimatePresence>
      {state && (
        <motion.div
          className="still"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 1 } }}
          transition={{ duration: 1.4 }}
          role="dialog"
          aria-label="Are you still there?"
        >
          <div className="still-eye" aria-hidden>
            <i />
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={state}
              className="still-body"
              initial={{ opacity: 0, y: 10, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(8px)' }}
              transition={{ duration: 0.7 }}
            >
              {state === 'ask' && (
                <>
                  <h2 className="still-q">Are you still there?</h2>
                  <p className="mono dim">THE SCREEN WENT QUIET. WE GOT CURIOUS.</p>
                  <div className="still-actions">
                    <button className="btn" onClick={() => setStateLocal('yes')} autoFocus>
                      YES, I’M HERE
                    </button>
                    <button className="btn btn--ghost" onClick={() => setStateLocal('no')}>
                      NO — I WENT OUTSIDE
                    </button>
                  </div>
                </>
              )}
              {state === 'yes' && (
                <>
                  <h2 className="still-q">Good. Then be here. Fully.</h2>
                  <p className="mono dim">OR DON’T. THE WINDOW IS ALSO VERY GOOD TODAY.</p>
                </>
              )}
              {state === 'no' && (
                <>
                  <h2 className="still-q">Then who clicked that?</h2>
                  <p className="mono dim">GO ON. WE’LL KEEP THE LIGHTS ON.</p>
                </>
              )}
              {state === 'back' && (
                <>
                  <h2 className="still-q">
                    You were gone {mins} minute{mins > 1 ? 's' : ''}.
                  </h2>
                  <p className="mono dim">WE HOPE YOU SPENT THEM SOMEWHERE REAL.</p>
                  <div className="still-actions">
                    <button className="btn" onClick={() => setStateLocal(null)} autoFocus>
                      I DID
                    </button>
                    <button className="btn btn--ghost" onClick={() => setStateLocal(null)}>
                      ANOTHER TAB, HONESTLY
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
