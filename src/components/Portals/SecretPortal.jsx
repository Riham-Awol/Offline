import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, MeshReflectorMaterial, Sparkles, SpotLight } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import ATMCard from '../Intro/ATMCard'
import { usePointer } from '../../hooks/usePointer'
import { useBus } from '../../hooks/useBus'
import { setCursor, emit } from '../../lib/bus'
import { audio } from '../../lib/audio'
import { loadJSON } from '../../lib/persist'
import { seeded } from '../../lib/random'

function MirrorShards({ on }) {
  const ref = useRef()
  const count = 60
  const data = useMemo(() => {
    const r = seeded(31)
    return Array.from({ length: count }, () => ({ a: r() * Math.PI * 2, rad: 2.2 + r() * 3.5, y: 0.4 + r() * 4, s: 0.08 + r() * 0.2, sp: 0.1 + r() * 0.3 }))
  }, [])
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])
  const k = useRef(0)
  useFrame((s, dt) => {
    k.current = THREE.MathUtils.damp(k.current, on ? 1 : 0, 2, dt)
    if (!ref.current) return
    ref.current.visible = k.current > 0.01
    const t = s.clock.elapsedTime
    data.forEach((d, i) => {
      const a = d.a + t * d.sp
      v.set(Math.cos(a) * d.rad, d.y + Math.sin(t + i) * 0.1, Math.sin(a) * d.rad)
      e.set(t * d.sp * 3, t * d.sp * 2, 0)
      q.setFromEuler(e)
      sc.setScalar(d.s * k.current)
      m.compose(v, q, sc)
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[null, null, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#e6e8ee" metalness={1} roughness={0.02} />
    </instancedMesh>
  )
}

export default function SecretPortal({ quality }) {
  const { camera, size, viewport } = useThree()
  const pointer = usePointer()
  const low = quality === 'low'
  const [lights, setLights] = useState(false)
  const [promise, setPromise] = useState(() => loadJSON('offline.promise', ''))
  const card = useRef()
  const flip = useRef({ y: 0 })
  const torch = useRef()
  const amb = useRef()
  const portrait = size.width / size.height < 0.8

  useLayoutEffect(() => {
    camera.fov = 42
    camera.position.set(0, 2.4, portrait ? 11 : 7.5)
    camera.lookAt(0, 1.5, 0)
    camera.updateProjectionMatrix()
  }, [camera, portrait])

  const doFlip = () => {
    gsap.to(flip.current, { y: flip.current.y + Math.PI, duration: 1.4, ease: 'power3.inOut' })
    audio.whoosh(0, 0.8)
    emit('secret:flip')
  }

  useBus('secret:lights', (v) => setLights(v))
  useBus('secret:promise', (text) => {
    setPromise(text)
    // Show the back, where it is engraved.
    const back = Math.round((flip.current.y - Math.PI) / (Math.PI * 2)) * Math.PI * 2 + Math.PI
    gsap.to(flip.current, { y: back + Math.PI * 2, duration: 1.8, ease: 'power3.inOut' })
  })

  useFrame((s, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const t = s.clock.elapsedTime
    const p = pointer.current
    if (card.current) {
      card.current.position.y = 2.05 + Math.sin(t * 1.1) * 0.07
      card.current.rotation.y = flip.current.y + Math.sin(t * 0.4) * 0.25
      card.current.rotation.x = Math.sin(t * 0.7) * 0.05
    }
    // The cursor is a flashlight.
    if (torch.current) {
      torch.current.position.set((p.x * viewport.width) / 2, 1.5 + (p.y * viewport.height) / 2, 2.5)
      torch.current.intensity = THREE.MathUtils.damp(torch.current.intensity, lights ? 2 : 9, 3, dt)
    }
    if (amb.current) amb.current.intensity = THREE.MathUtils.damp(amb.current.intensity, lights ? 0.9 : 0.03, 2, dt)
    camera.position.x = THREE.MathUtils.damp(camera.position.x, p.x * 0.5, 2, dt)
    camera.lookAt(0, 1.5, 0)
  })

  return (
    <>
      <color attach="background" args={['#020203']} />
      <fog attach="fog" args={['#020203', 6, 18]} />
      <ambientLight ref={amb} intensity={0.03} />
      <pointLight ref={torch} intensity={9} distance={7} decay={2} color="#eef0f6" />
      <SpotLight
        position={[0, 6.5, 0.3]}
        angle={0.36}
        penumbra={0.7}
        intensity={lights ? 40 : 120}
        distance={10}
        attenuation={6.5}
        anglePower={4}
        radiusTop={0.06}
        radiusBottom={2.4}
        opacity={lights ? 0.15 : 0.4}
        castShadow={!low}
        color="#f1f3f8"
      />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.5} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[3, 3, 1]} />
        <Lightformer form="rect" intensity={1} position={[-5, 2, 2]} rotation-y={Math.PI / 2} scale={[0.3, 6, 1]} />
        <Lightformer form="ring" intensity={1.5} position={[0, 2, 6]} scale={1.5} />
      </Environment>

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        {low ? (
          <meshStandardMaterial color="#060608" roughness={0.3} metalness={0.5} />
        ) : (
          <MeshReflectorMaterial
            blur={[300, 80]}
            resolution={512}
            mixBlur={1}
            mixStrength={3}
            roughness={0.9}
            depthScale={1}
            minDepthThreshold={0.5}
            maxDepthThreshold={1.4}
            color="#050507"
            metalness={0.6}
            mirror={0.6}
          />
        )}
      </mesh>

      {/* Pedestal */}
      <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.72, 1.3, 64]} />
        <meshPhysicalMaterial color="#0c0d10" roughness={0.25} metalness={0.4} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      <mesh position={[0, 1.31, 0]}>
        <torusGeometry args={[0.62, 0.008, 8, 96]} />
        <meshStandardMaterial color="#c6c9d3" metalness={1} roughness={0.2} />
      </mesh>

      <group
        ref={card}
        position={[0, 2.05, 0]}
        scale={0.6}
        onPointerOver={(e) => {
          e.stopPropagation()
          setCursor('FLIP')
        }}
        onPointerOut={() => setCursor('')}
        onClick={(e) => {
          e.stopPropagation()
          doFlip()
        }}
      >
        <ATMCard promise={promise} />
      </group>

      <MirrorShards on={lights} />
      <Sparkles count={low ? 40 : 90} scale={[2.6, 5, 2.6]} position={[0, 2.5, 0]} size={2} speed={0.25} opacity={0.5} color="#f5f5f7" />
    </>
  )
}
