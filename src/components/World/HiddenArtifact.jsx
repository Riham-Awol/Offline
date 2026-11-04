import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { setCursor } from '../../lib/bus'
import { unlockSecret } from '../../lib/navigation'
import { audio } from '../../lib/audio'

/**
 * A barely visible tetrahedron drifting in a corner. It looks like set dressing.
 * It is a door.
 */
export default function HiddenArtifact({ position }) {
  const ref = useRef()
  const mat = useRef()
  const [hover, setHover] = useState(false)
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime
    if (ref.current) {
      ref.current.rotation.x += dt * 0.4
      ref.current.rotation.y += dt * 0.25
      ref.current.position.set(position[0] + Math.sin(t * 0.2) * 0.15, position[1] + Math.cos(t * 0.27) * 0.12, position[2])
      ref.current.scale.setScalar(THREE.MathUtils.damp(ref.current.scale.x, hover ? 0.24 : 0.14, 6, dt))
    }
    if (mat.current) {
      // A faint heartbeat every ~7 seconds — only noticed by those who look.
      const beat = Math.pow(Math.max(0, Math.sin(t * 0.9)), 40)
      mat.current.emissiveIntensity = (hover ? 0.8 : 0.03) + beat * 0.45
    }
  })
  return (
    <mesh
      ref={ref}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHover(true)
        setCursor('?')
        audio.hover(0.9)
      }}
      onPointerOut={() => {
        setHover(false)
        setCursor('')
      }}
      onClick={(e) => {
        e.stopPropagation()
        setCursor('')
        unlockSecret('THE OBJECT')
      }}
    >
      <tetrahedronGeometry args={[1, 0]} />
      <meshStandardMaterial ref={mat} color="#191b22" metalness={0.9} roughness={0.35} emissive="#c6c9d3" emissiveIntensity={0.03} />
    </mesh>
  )
}
