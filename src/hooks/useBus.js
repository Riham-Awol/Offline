import { useEffect, useRef } from 'react'
import { on } from '../lib/bus'

/** Subscribe to a bus event for the lifetime of the component. */
export function useBus(type, fn) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => on(type, (p) => ref.current(p)), [type])
}
