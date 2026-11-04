import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import FloatingObjects from './FloatingObjects'
import ParticleField from './ParticleField'
import PortalGate, { ChromeCore, MonolithCore, PlanetCore, ThoughtCore } from './PortalGate'
import HiddenArtifact from './HiddenArtifact'
import { usePointer } from '../../hooks/usePointer'
import { useDayFactor, useSceneTone } from '../../hooks/useDayFactor'
import { useStore } from '../../lib/store'
import { go } from '../../lib/navigation'
import { emit } from '../../lib/bus'
import { useBus } from '../../hooks/useBus'

const CAM_Z = 10

function layout(aspect, vw, vh) {
  if (aspect < 0.8) {
    // Portrait: a 2×2 constellation of portals around the title.
    const r = Math.min(0.6, vw * 0.15, vh * 0.075)
    return {
      r,
      reality: [-vw * 0.25, vh * 0.31, 0],
      space: [vw * 0.25, vh * 0.31, 0],
      thoughts: [-vw * 0.25, -vh * 0.17, 0],
      secret: [vw * 0.25, -vh * 0.17, 0],
      artifact: [vw * 0.43, vh * 0.05, 1],
    }
  }
  const r = THREE.MathUtils.clamp(Math.min(vw, vh) * 0.13, 0.6, 1.05)
  return {
    r,
    reality: [-vw * 0.36, -vh * 0.17, 0],
    space: [vw * 0.36, vh * 0.2, 0],
    thoughts: [-vw * 0.29, vh * 0.29, -0.4],
    secret: [vw * 0.33, -vh * 0.24, -0.3],
    artifact: [vw * 0.47, -vh * 0.36, 1.2],
  }
}

export default function MainWorld({ quality }) {
  const { camera, size } = useThree()
  const pointer = usePointer()
  const day = useDayFactor()
  useSceneTone(day)
  const secret = useStore((s) => s.secretUnlocked)
  const low = quality === 'low'
  const rig = useRef({ z: 2.2, fly: null })
  const [entering, setEntering] = useState(null)

  const aspect = size.width / size.height
  const vh = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(42 / 2))
  const vw = vh * aspect
  const L = useMemo(() => layout(aspect, vw, vh), [aspect, vw, vh])

  useLayoutEffect(() => {
    camera.fov = 42
    camera.near = 0.1
    camera.far = 200
    camera.position.set(0, 0, rig.current.z)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    // Arrival: pull back out of the portal and reveal the world.
    gsap.to(rig.current, { z: CAM_Z, duration: 2.6, ease: 'power3.out', delay: 0.1 })
  }, [camera])

  useEffect(() => emit('world:burst'), [])

  const enter = (scene, pos) => {
    if (entering) return
    setEntering(scene)
    const target = { x: pos[0], y: pos[1], z: pos[2] + 1.2 }
    rig.current.fly = { x: camera.position.x, y: camera.position.y, z: camera.position.z }
    gsap.to(rig.current.fly, { ...target, duration: 1.2, ease: 'power3.in' })
    setTimeout(() => go(scene), 250)
  }
  useBus('world:enter', (scene) => {
    const pos = L[scene]
    if (pos) enter(scene, pos)
  })

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const p = pointer.current
    if (rig.current.fly) {
      camera.position.set(rig.current.fly.x, rig.current.fly.y, rig.current.fly.z)
      camera.lookAt(rig.current.fly.x, rig.current.fly.y, rig.current.fly.z - 5)
      return
    }
    // Parallax drift
    const tx = p.x * 0.7
    const ty = p.y * 0.45
    camera.position.x = THREE.MathUtils.damp(camera.position.x, tx, 2.2, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, ty, 2.2, dt)
    camera.position.z = rig.current.z
    camera.lookAt(0, 0, 0)
  })

  const lightRef = useRef()
  const ambRef = useRef()
  useFrame(() => {
    if (lightRef.current) lightRef.current.intensity = 2.2 + day.current * 1.2
    if (ambRef.current) ambRef.current.intensity = 0.15 + day.current * 0.9
  })

  return (
    <>
      <color attach="background" args={['#07080C']} />
      <fog attach="fog" args={['#07080C', 9, 26]} />
      <ambientLight ref={ambRef} intensity={0.15} />
      <directionalLight ref={lightRef} position={[4, 6, 6]} intensity={2.2} color="#eef0f6" />
      <pointLight position={[-6, -2, 2]} intensity={10} color="#8d96ad" />

      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.5} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[14, 4, 1]} />
        <Lightformer form="rect" intensity={3.5} position={[-8, 0, 2]} rotation-y={Math.PI / 2} scale={[0.6, 12, 1]} />
        <Lightformer form="rect" intensity={2.5} position={[8, 1, -2]} rotation-y={-Math.PI / 2} scale={[0.5, 12, 1]} />
        <Lightformer form="ring" intensity={2} position={[0, 0, 10]} scale={4} />
        <Lightformer form="rect" intensity={0.6} color="#7d8699" position={[0, -6, 0]} rotation-x={-Math.PI / 2} scale={[20, 6, 1]} />
      </Environment>

      <ParticleField count={low ? 900 : 2200} pointer={pointer} day={day} />
      <FloatingObjects pointer={pointer} viewport={{ width: vw, height: vh }} count={low ? 6 : 10} />

      <PortalGate
        position={L.reality}
        radius={L.r}
        index="01"
        title="ALTER REALITY"
        sub="bend what feels solid"
        day={day}
        core={<ChromeCore r={L.r} />}
        onEnter={() => enter('reality', L.reality)}
      />
      <PortalGate
        position={L.space}
        radius={L.r}
        index="02"
        title="LOST IN SPACE"
        sub="get beautifully lost"
        day={day}
        core={<PlanetCore r={L.r} />}
        onEnter={() => enter('space', L.space)}
      />
      <PortalGate
        position={L.thoughts}
        radius={L.r * 0.82}
        index="03"
        title="RANDOM THOUGHTS"
        sub="questions worth carrying"
        day={day}
        core={<ThoughtCore r={L.r * 0.82} quality={quality} />}
        onEnter={() => enter('thoughts', L.thoughts)}
        labelSide={aspect < 0.8 ? 'top' : 'bottom'}
      />
      {secret && (
        <PortalGate
          position={L.secret}
          radius={L.r * 0.7}
          index="04"
          title="THE SECRET ROOM"
          sub="you found it once"
          day={day}
          core={<MonolithCore r={L.r * 0.7} />}
          onEnter={() => enter('secret', L.secret)}
          labelSide={aspect < 0.8 ? 'top' : 'bottom'}
        />
      )}

      <HiddenArtifact position={L.artifact} />
    </>
  )
}
