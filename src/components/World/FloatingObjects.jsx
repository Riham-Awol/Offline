import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'
import { seeded } from '../../lib/random'
import { useBus } from '../../hooks/useBus'

const chrome = new THREE.MeshStandardMaterial({ color: '#d9dce3', metalness: 1, roughness: 0.06 })
const satin = new THREE.MeshStandardMaterial({ color: '#8e939f', metalness: 1, roughness: 0.32 })
const ink = new THREE.MeshStandardMaterial({ color: '#15171d', metalness: 0.4, roughness: 0.55 })
const glossBlack = new THREE.MeshPhysicalMaterial({ color: '#08090c', metalness: 0.6, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 })

const SHAPES = [
  { geo: new THREE.TorusGeometry(0.5, 0.16, 48, 96), mat: chrome },
  { geo: new THREE.CapsuleGeometry(0.22, 0.8, 12, 24), mat: satin },
  { geo: new THREE.SphereGeometry(0.4, 48, 48), mat: glossBlack },
  { geo: new THREE.OctahedronGeometry(0.42, 0), mat: chrome },
  { geo: new THREE.TorusGeometry(0.7, 0.012, 8, 160), mat: satin },
  { geo: new THREE.IcosahedronGeometry(0.34, 0), mat: ink },
  { geo: new THREE.SphereGeometry(0.18, 32, 32), mat: chrome },
  { geo: new THREE.BoxGeometry(0.5, 0.5, 0.5), mat: glossBlack },
  { geo: new THREE.TorusKnotGeometry(0.28, 0.07, 160, 20), mat: chrome },
  { geo: new THREE.ConeGeometry(0.28, 0.6, 48), mat: satin },
]

function Drifter({ shape, home, depth, pointer, burst, seed }) {
  const g = useRef()
  const vel = useRef(new THREE.Vector3())
  const off = useRef(new THREE.Vector3())
  const dir = useMemo(() => new THREE.Vector3(...home).normalize(), [home])
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    if (!g.current) return
    // Spring back after any impulse.
    if (burst.current.fired !== g.current.userData.fired) {
      g.current.userData.fired = burst.current.fired
      vel.current.addScaledVector(dir, 10 + seed * 8).add(new THREE.Vector3(0, 0, 4))
    }
    vel.current.addScaledVector(off.current, -14 * dt)
    vel.current.multiplyScalar(Math.exp(-2.6 * dt))
    off.current.addScaledVector(vel.current, dt)
    const p = pointer.current
    const k = 1 / (1 + depth * 0.25)
    g.current.position.set(home[0] + off.current.x - p.x * 0.4 * depth * 0.2, home[1] + off.current.y - p.y * 0.3 * depth * 0.2, home[2] + off.current.z)
    // Objects turn slightly to "look" at the cursor.
    g.current.rotation.y = THREE.MathUtils.damp(g.current.rotation.y, p.x * 0.6 * k, 2, dt)
    g.current.rotation.x = THREE.MathUtils.damp(g.current.rotation.x, -p.y * 0.4 * k, 2, dt)
  })
  return (
    <group ref={g} position={home}>
      <Float speed={0.8 + seed} rotationIntensity={0.8} floatIntensity={0.8}>
        <mesh geometry={shape.geo} material={shape.mat} scale={0.7 + seed * 0.8} />
      </Float>
    </group>
  )
}

/** Decorative drifting sculpture garden behind the main typography. */
export default function FloatingObjects({ pointer, viewport, count = 10 }) {
  const burst = useRef({ fired: 0 })
  useBus('anomaly', () => (burst.current.fired += 1))
  const items = useMemo(() => {
    const r = seeded(9)
    const w = Math.max(viewport.width, 6)
    const h = Math.max(viewport.height, 6)
    return Array.from({ length: count }, (_, i) => {
      const z = -2 - r() * 7
      const spreadK = 1 + (-z / 10) * 0.9
      const side = i % 2 ? 1 : -1
      return {
        shape: SHAPES[i % SHAPES.length],
        home: [side * (0.22 + r() * 0.3) * w * spreadK, (r() - 0.5) * h * 0.9 * spreadK, z],
        depth: -z,
        seed: r(),
      }
    })
  }, [viewport.width, viewport.height, count])

  return items.map((it, i) => <Drifter key={i} {...it} pointer={pointer} burst={burst} />)
}
