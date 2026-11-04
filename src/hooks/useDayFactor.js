import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getState } from '../lib/store'

/** Smoothly animated 0 (night) → 1 (day) value for 3D scenes. */
export function useDayFactor() {
  const v = useRef(getState().mode === 'day' ? 1 : 0)
  useFrame((_, dt) => {
    const target = getState().mode === 'day' ? 1 : 0
    v.current = THREE.MathUtils.damp(v.current, target, 2.2, Math.min(dt, 0.05))
  })
  return v
}

/** Lerp background + fog colours by day factor. */
export function useSceneTone(dayRef, night = '#07080C', day = '#d5d8df') {
  const a = useRef(new THREE.Color(night))
  const b = useRef(new THREE.Color(day))
  const c = useRef(new THREE.Color())
  useFrame(({ scene }) => {
    c.current.copy(a.current).lerp(b.current, dayRef.current)
    if (scene.background?.isColor) scene.background.copy(c.current)
    if (scene.fog) scene.fog.color.copy(c.current)
  })
}
