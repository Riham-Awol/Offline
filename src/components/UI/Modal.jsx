import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { audio } from '../../lib/audio'

const ease = [0.16, 1, 0.3, 1]

/** Cinematic modal: letterbox bars slide in, the backdrop blurs the world behind. */
export default function Modal({ open, onClose, label, children, className = '' }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`modal ${className}`}
          role="dialog"
          aria-modal="true"
          aria-label={label}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.5, delay: 0.1 } }}
          transition={{ duration: 0.5 }}
        >
          <motion.div className="modal-bar modal-bar--top" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} exit={{ scaleY: 0 }} transition={{ duration: 0.8, ease }} />
          <motion.div className="modal-bar modal-bar--bottom" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} exit={{ scaleY: 0 }} transition={{ duration: 0.8, ease }} />
          <div className="modal-backdrop" onClick={onClose} />
          <div className="modal-head mono">
            <span>{label}</span>
            <button
              className="link-btn modal-close"
              data-cursor="CLOSE"
              onClick={() => {
                audio.tick()
                onClose?.()
              }}
            >
              CLOSE [ESC]
            </button>
          </div>
          <motion.div
            className="modal-body"
            initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -20, filter: 'blur(10px)' }}
            transition={{ duration: 0.8, delay: 0.15, ease }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
