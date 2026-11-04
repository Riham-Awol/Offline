import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, MeshReflectorMaterial, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import ATMCard from './ATMCard'
import FiveLines, { LINES } from './FiveLines'
import PortalTransition from './PortalTransition'
import Sparks from './Sparks'
import { CARD_W } from './cardTexture'
import { emit, on, setCursor } from '../../lib/bus'
import { audio } from '../../lib/audio'
import { cut } from '../../lib/navigation'
import { vibrate } from '../../lib/device'

const CARD_SCALE = 0.66
const HALF_W = (CARD_W * CARD_SCALE) / 2
const MIN_X = Math.min(...LINES.map((l) => l.x - l.len / 2))
const MAX_X = Math.max(...LINES.map((l) => l.x + l.len / 2))
const START_X = MIN_X - HALF_W * 0.15
const END_X = MAX_X + HALF_W + 0.25
const REQUIRED_W = END_X - START_X + HALF_W * 2 + 0.6

const _v = new THREE.Vector3()
const _q = new THREE.Quaternion()
const _qa = new THREE.Quaternion()
const _qb = new THREE.Quaternion()
const _e = new THREE.Euler()
const _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const _ray = new THREE.Raycaster()
const _ndc = new THREE.Vector2()
const Y_AXIS = new THREE.Vector3(0, 1, 0)

export default function IntroScene({ quality = 'high' }) {
  const { camera, gl, size } = useThree()
  const group = useRef()
  const card = useRef()
  const sparks = useRef()
  // Locked at mount: rebuilding the lines mid-drag would erase the visitor's progress.
  const [low] = useState(quality === 'low')
  const portrait = size.width / size.height < 0.85

  // Camera rig: steeper on portrait screens so the stack of lines reads taller.
  const rig = useMemo(
    () =>
      portrait
        ? { pos: new THREE.Vector3(0, 8.6, 3.1), target: new THREE.Vector3(0, 0, -0.55) }
        : { pos: new THREE.Vector3(0, 6.1, 4.9), target: new THREE.Vector3(0, 0, -0.95) },
    [portrait],
  )

  // Responsive scale: the card's full journey must fit on screen.
  const scale = useMemo(() => {
    const dist = rig.pos.distanceTo(rig.target)
    const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(40) / 2)
    const visW = visH * (size.width / size.height)
    // On portrait screens let the card start half off-screen so the lines can be larger.
    return Math.min(1, (visW * (portrait ? 1.22 : 0.98)) / REQUIRED_W)
  }, [rig, size.width, size.height, portrait])

  const sim = useMemo(
    () => ({
      cardX: START_X,
      targetX: START_X,
      cardVel: 0,
      halfW: HALF_W,
      dragging: false,
      keyActive: 0,
      auto: false,
      active: false,
      locked: false,
      hasDragged: false,
      grabOffset: 0,
      progress: [0, 0, 0, 0, 0],
      brokenCount: 0,
      y: 0.95,
      tilt: 0.55,
      roll: 0,
      // sequence values
      lift: 0,
      spin: 0,
      toPortal: 0,
      idleT: 0,
    }),
    [],
  )

  const shared = useMemo(
    () => ({
      uTime: { value: 0 },
      uScale: { value: 600 },
      uSize: { value: 0.024 },
      uGroupScale: { value: 1 },
      uCardX: { value: START_X },
      uCardVel: { value: 0 },
      uSpread: { value: 0 },
      uPortal: { value: 0 },
      uPortalRadius: { value: 1.5 },
      uPortalCenter: { value: new THREE.Vector3(0, 2, 0) },
      uPortalRight: { value: new THREE.Vector3(1, 0, 0) },
      uPortalUp: { value: new THREE.Vector3(0, 1, 0) },
    }),
    [],
  )

  const seq = useMemo(
    () => ({
      ready: false,
      disc: 0,
      open: 0,
      fly: 0,
      fov: 40,
      center: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
      radius: 1,
      camFrom: new THREE.Vector3(),
      camTo: new THREE.Vector3(),
    }),
    [],
  )

  useLayoutEffect(() => {
    camera.fov = 40
    camera.near = 0.1
    camera.far = 120
    camera.position.copy(rig.pos)
    camera.lookAt(rig.target)
    camera.updateProjectionMatrix()
  }, [camera, rig])

  // ---------- pointer → local x on the table ----------
  const pointerX = (clientX, clientY) => {
    const rect = gl.domElement.getBoundingClientRect()
    _ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    _ray.setFromCamera(_ndc, camera)
    _plane.constant = -0.4 * scale
    if (!_ray.ray.intersectPlane(_plane, _v)) return null
    return _v.x / scale
  }

  useEffect(() => {
    const el = gl.domElement
    const clamp = (x) => THREE.MathUtils.clamp(x, START_X - 0.2, END_X + 0.2)
    const down = (e) => {
      if (sim.locked) return
      const x = pointerX(e.clientX, e.clientY)
      if (x == null) return
      sim.dragging = true
      sim.hasDragged = true
      sim.grabOffset = Math.abs(x - sim.cardX) < HALF_W * 1.4 ? sim.cardX - x : 0
      sim.targetX = clamp(x + sim.grabOffset)
      el.setPointerCapture?.(e.pointerId)
      setCursor('BREAK IT')
      audio.tick(sim.cardX / 4)
      vibrate(8)
      emit('intro:dragstart')
    }
    const move = (e) => {
      if (!sim.dragging || sim.locked) return
      const x = pointerX(e.clientX, e.clientY)
      if (x != null) sim.targetX = clamp(x + sim.grabOffset)
    }
    const up = () => {
      if (!sim.dragging) return
      sim.dragging = false
      setCursor('')
    }
    const key = (e) => {
      if (sim.locked) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        sim.targetX = clamp(sim.targetX + (e.key === 'ArrowRight' ? 0.7 : -0.7))
        sim.keyActive = 0.5
        sim.hasDragged = true
      }
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', key)
    }
  }, [gl, camera, scale]) // eslint-disable-line react-hooks/exhaustive-deps

  // "ENTER THE UNKNOWN": the card sweeps across by itself.
  useEffect(
    () =>
      on('intro:auto', () => {
        if (sim.locked || sim.auto) return
        sim.auto = true
        sim.hasDragged = true
        const tw = { x: sim.cardX < (START_X + END_X) / 2 ? sim.cardX : START_X }
        gsap.to(tw, {
          x: END_X,
          duration: 1.9,
          ease: 'power2.inOut',
          onUpdate: () => (sim.targetX = tw.x),
        })
      }),
    [sim],
  )

  // ---------- the cinematic sequence ----------
  useEffect(() => {
    sim.onComplete = () => {
      if (sim.locked) return
      sim.locked = true
      sim.dragging = false
      emit('intro:sequence')
      setCursor('')

      // Portal placement: straight ahead of the camera.
      const dir = new THREE.Vector3()
      camera.getWorldDirection(dir)
      const D = 5.4
      seq.center.copy(camera.position).addScaledVector(dir, D)
      seq.quat.copy(camera.quaternion)
      const visH = 2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)
      const visW = visH * camera.aspect
      const R = Math.min(visH, visW) * 0.33
      seq.radius = R * 0.78
      seq.camFrom.copy(camera.position)
      seq.camTo.copy(seq.center).addScaledVector(dir, 2.5)
      seq.ready = true
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
      shared.uPortalCenter.value.copy(seq.center).divideScalar(scale)
      shared.uPortalRight.value.copy(right)
      shared.uPortalUp.value.copy(up)
      shared.uPortalRadius.value = R / scale
      sim.portalLocal = seq.center.clone().divideScalar(scale)

      audio.scrape(0)
      audio.swell()
      const tl = gsap.timeline()
      tl.to(shared.uSpread, { value: 1, duration: 0.9, ease: 'power2.out' }, 0)
      tl.call(
        () => {
          // White particles burst outward from every line.
          if (!sparks.current) return
          LINES.forEach((l) => {
            for (let k = 0; k < (low ? 120 : 260); k++) {
              const x = l.x + (Math.random() - 0.5) * l.len
              const ang = Math.random() * Math.PI * 2
              const sp = 1 + Math.random() * 3.5
              sparks.current.emit({
                x,
                y: 0.05,
                z: l.z,
                vx: Math.cos(ang) * sp + x * 0.4,
                vy: 0.5 + Math.random() * 3,
                vz: Math.sin(ang) * sp,
                life: 1.2 + Math.random() * 1.6,
                size: 0.025 + Math.random() * 0.05,
              })
            }
          })
          audio.shimmer()
        },
        null,
        0.08,
      )
      tl.to(sim, { lift: 1, duration: 1.2, ease: 'power3.inOut' }, 0)
      tl.to(sim, { spin: Math.PI * 4, duration: 2.6, ease: 'power2.inOut' }, 0.1)
      tl.to(shared.uPortal, { value: 1, duration: 1.6, ease: 'power2.inOut' }, 0.75)
      tl.to(seq, { disc: 1, duration: 1.1, ease: 'power2.out' }, 1.5)
      tl.to(sim, { toPortal: 1, duration: 0.9, ease: 'power3.in' }, 2.1)
      tl.to(seq, { open: 1, duration: 0.9, ease: 'power2.in' }, 2.5)
      tl.call(() => audio.boom(), null, 2.7)
      tl.to(seq, { fly: 1, duration: 1.45, ease: 'power3.in' }, 2.65)
      tl.to(seq, { fov: 88, duration: 1.45, ease: 'power3.in' }, 2.65)
      tl.call(() => emit('flash', { hold: 0.5 }), null, 3.75)
      tl.call(() => cut('world'), null, 4.2)
    }
  }, [sim, seq, shared, camera, scale, low])

  // ---------- frame loop ----------
  const mouse = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const mv = (e) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', mv)
    return () => window.removeEventListener('pointermove', mv)
  }, [])

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const t = state.clock.elapsedTime
    shared.uTime.value = t

    // Card spring (critically damped) toward the target x.
    if (!sim.locked) {
      sim.keyActive = Math.max(0, sim.keyActive - dt)
      sim.active = sim.dragging || sim.keyActive > 0 || sim.auto
      let target = sim.targetX
      if (!sim.hasDragged) {
        // A tiny nudge: "drag me".
        sim.idleT += dt
        const ph = sim.idleT % 3.2
        if (sim.idleT > 1.6 && ph < 0.9) target += Math.sin((ph / 0.9) * Math.PI) * 0.35
      }
      const k = 140
      const c = 2 * Math.sqrt(k) * 0.95
      const acc = (target - sim.cardX) * k - sim.cardVel * c
      sim.cardVel += acc * dt
      sim.cardX += sim.cardVel * dt
    } else {
      sim.cardVel *= 0.9
      sim.active = false
    }
    shared.uCardX.value = sim.cardX
    shared.uCardVel.value = sim.cardVel

    // Pose: lowered & leaning into the motion while active, floating & presenting its face when idle.
    const down = sim.active ? 1 : 0
    const targetY = down ? 0.3 : 0.95 + Math.sin(t * 1.3) * 0.06
    sim.y = THREE.MathUtils.damp(sim.y, targetY, 7, dt)
    sim.tilt = THREE.MathUtils.damp(sim.tilt, down ? 0.1 : 0.55 + Math.sin(t * 0.9) * 0.03, 6, dt)
    sim.roll = THREE.MathUtils.damp(sim.roll, THREE.MathUtils.clamp(-sim.cardVel * 0.07, -0.45, 0.45), 10, dt)

    if (card.current) {
      // Base orientation: lying flat (face up), tilted toward the camera, rolled by velocity.
      _qa.setFromEuler(_e.set(-Math.PI / 2 + sim.tilt, 0, 0))
      _qb.setFromEuler(_e.set(0, Math.sin(t * 0.7) * 0.03 * (1 - down), sim.roll))
      _q.copy(_qb).multiply(_qa)
      const p = card.current.position
      p.set(sim.cardX, sim.y, 0.05)
      if (sim.lift > 0) {
        // Rise, face the camera, spin.
        _qa.copy(camera.quaternion)
        _qb.setFromAxisAngle(Y_AXIS, sim.spin)
        _qa.multiply(_qb)
        _q.slerp(_qa, sim.lift)
        const liftPos = _v.set(0, 1.9, 0.9)
        p.lerp(liftPos, sim.lift)
        if (sim.toPortal > 0 && sim.portalLocal) p.lerp(sim.portalLocal, sim.toPortal)
        card.current.scale.setScalar(CARD_SCALE * (1 - sim.toPortal * 0.85))
      }
      card.current.quaternion.copy(_q)
    }

    // Camera: gentle parallax, then the fly-through.
    if (!sim.locked || seq.fly === 0) {
      const m = mouse.current
      const px = sim.dragging ? 0 : m.x * 0.25
      const py = sim.dragging ? 0 : m.y * 0.15
      camera.position.x = THREE.MathUtils.damp(camera.position.x, rig.pos.x + px, 2.5, dt)
      camera.position.y = THREE.MathUtils.damp(camera.position.y, rig.pos.y - py, 2.5, dt)
      camera.position.z = rig.pos.z
      if (!sim.locked) camera.lookAt(rig.target)
    } else {
      camera.position.lerpVectors(seq.camFrom, seq.camTo, seq.fly)
    }
    if (Math.abs(camera.fov - seq.fov) > 0.01) {
      camera.fov = seq.fov
      camera.updateProjectionMatrix()
    }
  })

  return (
    <>
      <color attach="background" args={['#07080C']} />
      <fog attach="fog" args={['#07080C', 8, 20]} />
      <ambientLight intensity={0.12} />
      <spotLight
        position={[2.5, 7.5, 3]}
        angle={0.55}
        penumbra={1}
        intensity={140}
        decay={2}
        castShadow={!low}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0002}
        color="#e9ecf5"
      />
      <pointLight position={[-7, 1.2, -7]} intensity={3} color="#9aa3b8" />

      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 6, -1]} rotation-x={Math.PI / 2} scale={[12, 3, 1]} />
        <Lightformer form="rect" intensity={4} position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[0.5, 9, 1]} />
        <Lightformer form="rect" intensity={3} position={[6, 2, 1]} rotation-y={-Math.PI / 2} scale={[0.4, 9, 1]} />
        <Lightformer form="ring" intensity={2.5} position={[0, 3, 8]} scale={3} />
        <Lightformer form="rect" intensity={1} color="#8a93a8" position={[0, -3, -6]} scale={[14, 2, 1]} />
      </Environment>

      {/* The dark mirror table */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 0]}>
        <planeGeometry args={[60, 60]} />
        {low ? (
          <meshStandardMaterial color="#0a0b0f" metalness={0.6} roughness={0.35} />
        ) : (
          <MeshReflectorMaterial
            blur={[400, 120]}
            resolution={512}
            mixBlur={1}
            mixStrength={2.4}
            mixContrast={1}
            roughness={0.85}
            depthScale={1}
            minDepthThreshold={0.6}
            maxDepthThreshold={1.3}
            color="#0b0c10"
            metalness={0.6}
            mirror={0.75}
          />
        )}
      </mesh>

      <group ref={group} scale={scale}>
        <FiveLines sim={sim} shared={shared} sparks={sparks} density={low ? 0.55 : 1} groupScale={scale} />
        <Sparks ref={sparks} capacity={low ? 1400 : 2600} sizeMul={scale} />
        <group ref={card} scale={CARD_SCALE}>
          <ATMCard />
        </group>
      </group>

      <PortalTransition seq={seq} />
      <Sparkles count={low ? 30 : 70} scale={[12, 4, 8]} position={[0, 2, 0]} size={1.6} speed={0.2} opacity={0.35} color="#c6c9d3" />
    </>
  )
}

