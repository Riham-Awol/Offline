import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, MeshDistortMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { usePointer } from '../../hooks/usePointer'
import { useDayFactor, useSceneTone } from '../../hooks/useDayFactor'
import { useBus } from '../../hooks/useBus'
import { emit, setCursor } from '../../lib/bus'
import { audio } from '../../lib/audio'
import { seeded } from '../../lib/random'
import { THOUGHTS } from '../../lib/content'
import ParticleField from '../World/ParticleField'

function Orb({ index, base, onPick }) {
  const ref = useRef()
  const [hover, setHover] = useState(false)
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime * 0.12 + index
    if (!ref.current) return
    ref.current.position.set(base.x * Math.cos(t * 0.3) - base.z * Math.sin(t * 0.3), base.y + Math.sin(t * 2) * 0.25, base.x * Math.sin(t * 0.3) + base.z * Math.cos(t * 0.3))
    ref.current.scale.setScalar(THREE.MathUtils.damp(ref.current.scale.x, hover ? 1.8 : 1, 6, dt))
  })
  return (
    <mesh
      ref={ref}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHover(true)
        setCursor('THINK')
        audio.hover()
      }}
      onPointerOut={() => {
        setHover(false)
        setCursor('')
      }}
      onClick={(e) => {
        e.stopPropagation()
        onPick(index)
      }}
    >
      <sphereGeometry args={[0.12, 24, 24]} />
      <meshStandardMaterial color="#f5f5f7" emissive="#f5f5f7" emissiveIntensity={hover ? 2.2 : 0.9} />
    </mesh>
  )
}

function Shards({ count }) {
  const ref = useRef()
  const data = useMemo(() => {
    const r = seeded(77)
    return Array.from({ length: count }, () => ({
      p: new THREE.Vector3((r() - 0.5) * 22, (r() - 0.5) * 12, -2 - r() * 10),
      rot: new THREE.Euler(r() * 6, r() * 6, r() * 6),
      spd: 0.1 + r() * 0.4,
      s: 0.2 + r() * 0.6,
    }))
  }, [count])
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])
  useFrame((s, dt) => {
    if (!ref.current) return
    data.forEach((d, i) => {
      d.rot.x += dt * d.spd
      d.rot.y += dt * d.spd * 0.7
      d.p.y += Math.sin(s.clock.elapsedTime * 0.3 + i) * dt * 0.05
      q.setFromEuler(d.rot)
      sc.set(d.s, d.s * 1.6, d.s)
      m.compose(d.p, q, sc)
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[null, null, count]}>
      <planeGeometry args={[1, 1]} />
      <meshStandardMaterial color="#c6c9d3" metalness={1} roughness={0.15} side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

export default function ThoughtsPortal({ quality }) {
  const { camera, size } = useThree()
  const pointer = usePointer()
  const day = useDayFactor()
  useSceneTone(day)
  const mind = useRef()
  const mat = useRef()
  const pulse = useRef(0)
  const low = quality === 'low'
  const portrait = size.width / size.height < 0.8

  const orbs = useMemo(() => {
    const r = seeded(12)
    return Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2
      const rad = 3.2 + r() * 2.2
      return new THREE.Vector3(Math.cos(a) * rad, (r() - 0.5) * 4, Math.sin(a) * rad - 1)
    })
  }, [])

  useLayoutEffect(() => {
    camera.fov = 45
    camera.position.set(0, 0, portrait ? 14 : 10)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
  }, [camera, portrait])

  useBus('thought:change', () => (pulse.current = 1))

  useFrame((s, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const p = pointer.current
    pulse.current = THREE.MathUtils.damp(pulse.current, 0, 1.8, dt)
    if (mind.current) {
      mind.current.rotation.y += dt * 0.15
      mind.current.scale.setScalar(1.7 + pulse.current * 0.35)
    }
    if (mat.current) mat.current.distort = 0.3 + pulse.current * 0.5 + Math.abs(p.x) * 0.1
    camera.position.x = THREE.MathUtils.damp(camera.position.x, p.x * 0.8, 2, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, p.y * 0.5, 2, dt)
    camera.lookAt(0, 0, 0)
  })

  return (
    <>
      <color attach="background" args={['#07080C']} />
      <fog attach="fog" args={['#07080C', 8, 24]} />
      <ambientLight intensity={0.2} />
      <directionalLight position={[3, 5, 5]} intensity={1.8} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 5, 3]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={4} position={[-6, 0, 0]} rotation-y={Math.PI / 2} scale={[0.5, 10, 1]} />
        <Lightformer form="ring" intensity={2} position={[4, 1, 6]} scale={2} />
      </Environment>

      <group position={[0, 0, -2.5]}>
        <mesh ref={mind}>
          <sphereGeometry args={[1, 128, 128]} />
          <MeshDistortMaterial ref={mat} color="#1a1c23" metalness={0.9} roughness={0.2} distort={0.3} speed={1.4} />
        </mesh>
      </group>
      {orbs.map((b, i) => (
        <Orb
          key={i}
          index={i}
          base={b}
          onPick={(k) => {
            audio.chime(k % 6)
            emit('thought:pick', (k * 7 + 3) % THOUGHTS.length)
          }}
        />
      ))}
      <Shards count={low ? 18 : 40} />
      <ParticleField count={low ? 600 : 1400} pointer={pointer} day={day} spread={[24, 14, 12]} zOffset={-3} />
    </>
  )
}
