import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, MeshDistortMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { usePointer } from '../../hooks/usePointer'
import { useDayFactor, useSceneTone } from '../../hooks/useDayFactor'
import { emit, setCursor } from '../../lib/bus'
import { audio } from '../../lib/audio'
import { vibrate } from '../../lib/device'

const FLOOR_Y = -1.6
const MAX_RIPPLES = 10

const BODIES = [
  { type: 'blob', r: 0.95, home: [0, 0.65, 0] },
  { type: 'blob', r: 0.55, home: [-2.7, 1.0, -0.8] },
  { type: 'blob', r: 0.42, home: [2.5, 1.5, 0.4] },
  { type: 'torus', r: 0.55, home: [-1.7, -0.2, 1.3] },
  { type: 'octa', r: 0.45, home: [1.9, -0.1, 1.5] },
  { type: 'box', r: 0.42, home: [3.5, 0.3, -1.5] },
  { type: 'icosa', r: 0.42, home: [-3.7, 0.2, 0.4] },
  { type: 'cone', r: 0.4, home: [0.9, 2.1, -1.5] },
  { type: 'knot', r: 0.45, home: [-1.1, 2.2, -1.3] },
]

const mats = {
  chrome: new THREE.MeshStandardMaterial({ color: '#e3e6ec', metalness: 1, roughness: 0.04 }),
  satin: new THREE.MeshStandardMaterial({ color: '#9aa0ac', metalness: 1, roughness: 0.28 }),
  black: new THREE.MeshPhysicalMaterial({ color: '#0a0b0e', metalness: 0.7, roughness: 0.12, clearcoat: 1 }),
}

function BodyMesh({ type, r, distortRef }) {
  switch (type) {
    case 'blob':
      return (
        <mesh scale={r} castShadow>
          <sphereGeometry args={[1, 128, 128]} />
          <MeshDistortMaterial ref={distortRef} color="#e8eaef" metalness={1} roughness={0.03} distort={0.35} speed={2.4} />
        </mesh>
      )
    case 'torus':
      return <mesh scale={r} material={mats.chrome} castShadow geometry={GEOS.torus} />
    case 'octa':
      return <mesh scale={r} material={mats.black} castShadow geometry={GEOS.octa} />
    case 'box':
      return <mesh scale={r} material={mats.satin} castShadow geometry={GEOS.box} />
    case 'icosa':
      return <mesh scale={r} material={mats.chrome} castShadow geometry={GEOS.icosa} />
    case 'cone':
      return <mesh scale={r} material={mats.black} castShadow geometry={GEOS.cone} />
    default:
      return <mesh scale={r} material={mats.chrome} castShadow geometry={GEOS.knot} />
  }
}
const GEOS = {
  torus: new THREE.TorusGeometry(0.75, 0.3, 48, 96),
  octa: new THREE.OctahedronGeometry(1.05, 0),
  box: new THREE.BoxGeometry(1.3, 1.3, 1.3),
  icosa: new THREE.IcosahedronGeometry(1.05, 0),
  cone: new THREE.ConeGeometry(0.85, 1.6, 64),
  knot: new THREE.TorusKnotGeometry(0.62, 0.2, 200, 24),
}

function useLiquidFloor() {
  return useMemo(() => {
    const uniforms = {
      uTime: { value: 0 },
      uRipples: { value: Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0)) },
      uMouse: { value: new THREE.Vector3(0, 0, 0) },
    }
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#8f95a1',
      metalness: 1,
      roughness: 0.14,
      clearcoat: 0.6,
      clearcoatRoughness: 0.1,
    })
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `#include <common>
          uniform float uTime;
          uniform vec4 uRipples[${MAX_RIPPLES}];
          uniform vec3 uMouse;
          float heightAt(vec2 p){
            float h = sin(p.x * 0.55 + uTime * 0.6) * cos(p.y * 0.45 + uTime * 0.45) * 0.08;
            h += sin(p.x * 1.3 - uTime * 0.9 + p.y * 0.7) * 0.025;
            for (int i = 0; i < ${MAX_RIPPLES}; i++) {
              vec4 r = uRipples[i];
              float age = uTime - r.z;
              if (age < 0. || age > 7.) continue;
              float d = distance(p, r.xy);
              float front = age * 2.6;
              float env = exp(-pow((d - front) * 0.9, 2.)) + exp(-d * 1.5) * exp(-age * 3.);
              h += sin(d * 5. - age * 13.) * env * exp(-age * 0.55) * r.w * 0.32;
            }
            float md = distance(p, uMouse.xy);
            h -= exp(-md * md * 0.9) * 0.38 * uMouse.z;
            return h;
          }`,
        )
        .replace(
          '#include <beginnormal_vertex>',
          /* glsl */ `
          float e = 0.06;
          float h0 = heightAt(position.xz);
          float hx = heightAt(position.xz + vec2(e, 0.));
          float hz = heightAt(position.xz + vec2(0., e));
          vec3 objectNormal = normalize(vec3(-(hx - h0) / e, 1., -(hz - h0) / e));
          #ifdef USE_TANGENT
            vec3 objectTangent = vec3(tangent.xyz);
          #endif`,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); transformed.y += h0;')
    }
    const geo = new THREE.PlaneGeometry(44, 44, 220, 220)
    geo.rotateX(-Math.PI / 2)
    return { mat, geo, uniforms, head: 0 }
  }, [])
}

const _ray = new THREE.Raycaster()
const _ndc = new THREE.Vector2()
const _plane = new THREE.Plane()
const _v = new THREE.Vector3()
const _n = new THREE.Vector3()
const _cp = new THREE.Vector3()
const FLOOR_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR_Y)

export default function RealityPortal({ quality }) {
  const { camera, gl, size } = useThree()
  const pointer = usePointer()
  const day = useDayFactor()
  useSceneTone(day, '#06070a', '#cdd0d7')
  const floor = useLiquidFloor()
  const low = quality === 'low'
  const portrait = size.width / size.height < 0.8
  const envGroup = useRef()

  const bodies = useMemo(
    () =>
      BODIES.map((b) => {
        const home = new THREE.Vector3(b.home[0] * (portrait ? 0.5 : 1), b.home[1], b.home[2])
        return {
          ...b,
          home,
          pos: home.clone().add(new THREE.Vector3(0, 3.5 + Math.random() * 2, 0)), // they fall into place
          vel: new THREE.Vector3(),
          ang: new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0),
          ref: { current: null },
          distort: { current: null },
          pulse: 0,
          phase: Math.random() * 10,
        }
      }),
    [portrait],
  )
  const drag = useRef({ idx: -1, target: new THREE.Vector3(), downAt: 0, downX: 0, downY: 0, moved: false, last: new THREE.Vector3() })

  useLayoutEffect(() => {
    camera.fov = 45
    camera.position.set(0, 1.7, portrait ? 12 : 8.6)
    camera.lookAt(0, 0.4, 0)
    camera.updateProjectionMatrix()
  }, [camera, portrait])

  const addRipple = (x, z, amp = 1) => {
    const r = floor.uniforms.uRipples.value[floor.head % MAX_RIPPLES]
    r.set(x, z, floor.uniforms.uTime.value, amp)
    floor.head++
    audio.drip(THREE.MathUtils.clamp(x / 5, -1, 1))
    emit('reality:ripple')
  }

  // Window-level drag tracking so throws keep working when the pointer leaves the object.
  useEffect(() => {
    const ndc = (e) => {
      const rect = gl.domElement.getBoundingClientRect()
      _ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      _ray.setFromCamera(_ndc, camera)
    }
    const move = (e) => {
      const d = drag.current
      if (d.idx < 0) return
      if (Math.hypot(e.clientX - d.downX, e.clientY - d.downY) > 5) d.moved = true
      ndc(e)
      if (_ray.ray.intersectPlane(_plane, _v)) d.target.copy(_v)
    }
    const up = () => {
      const d = drag.current
      if (d.idx < 0) return
      const b = bodies[d.idx]
      if (!d.moved && performance.now() - d.downAt < 350) {
        // A tap: the object shivers and the floor answers.
        b.pulse = 1
        b.ang.add(new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, 0))
        addRipple(b.pos.x, b.pos.z, 1.2)
      } else {
        audio.whoosh(THREE.MathUtils.clamp(b.pos.x / 5, -1, 1), 0.5)
      }
      b.vel.clampLength(0, 14)
      d.idx = -1
      setCursor('')
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [bodies, camera, gl]) // eslint-disable-line react-hooks/exhaustive-deps

  const startDrag = (i) => (e) => {
    e.stopPropagation()
    const b = bodies[i]
    const d = drag.current
    d.idx = i
    d.moved = false
    d.downAt = performance.now()
    d.downX = e.clientX
    d.downY = e.clientY
    camera.getWorldDirection(_n)
    _plane.setFromNormalAndCoplanarPoint(_n.negate(), b.pos)
    d.target.copy(b.pos)
    d.last.copy(b.pos)
    setCursor('THROW')
    audio.tick(THREE.MathUtils.clamp(b.pos.x / 5, -1, 1))
    vibrate(8)
  }

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 30)
    const t = state.clock.elapsedTime
    floor.uniforms.uTime.value = t

    // Cursor ray for repulsion & floor dent.
    const p = pointer.current
    _ndc.set(p.x, p.y)
    _ray.setFromCamera(_ndc, camera)
    const ray = _ray.ray
    if (ray.intersectPlane(FLOOR_PLANE, _v) && p.active) {
      floor.uniforms.uMouse.value.x = THREE.MathUtils.damp(floor.uniforms.uMouse.value.x, _v.x, 8, dt)
      floor.uniforms.uMouse.value.y = THREE.MathUtils.damp(floor.uniforms.uMouse.value.y, _v.z, 8, dt)
      floor.uniforms.uMouse.value.z = THREE.MathUtils.damp(floor.uniforms.uMouse.value.z, 1, 3, dt)
    } else floor.uniforms.uMouse.value.z = THREE.MathUtils.damp(floor.uniforms.uMouse.value.z, 0, 3, dt)

    const d = drag.current
    bodies.forEach((b, i) => {
      if (i === d.idx) {
        const prev = _cp.copy(b.pos)
        b.pos.lerp(d.target, 1 - Math.exp(-18 * dt))
        b.vel.copy(b.pos).sub(prev).divideScalar(Math.max(dt, 1e-3))
        b.ang.y += b.vel.x * dt * 2
        b.ang.x -= b.vel.y * dt * 2
      } else {
        // Spring home + gentle bob
        _v.copy(b.home)
        _v.y += Math.sin(t * 0.8 + b.phase) * 0.15
        b.vel.addScaledVector(_v.sub(b.pos), 2.4 * dt)
        b.vel.y -= 1.2 * dt * (b.pos.y > b.home.y + 1 ? 1 : 0)
        // Cursor repulsion (distance to the pointer ray)
        ray.closestPointToPoint(b.pos, _cp)
        const dist = _cp.distanceTo(b.pos)
        const reach = 1.4 + b.r
        if (dist < reach && p.active) {
          _n.copy(b.pos).sub(_cp).normalize()
          b.vel.addScaledVector(_n, (reach - dist) * 7 * dt)
        }
        b.vel.multiplyScalar(Math.exp(-1.3 * dt))
        b.pos.addScaledVector(b.vel, dt)
      }
      // Floor
      const floorTop = FLOOR_Y + b.r * 0.9
      if (b.pos.y < floorTop) {
        const impact = -b.vel.y
        b.pos.y = floorTop
        if (impact > 0) b.vel.y = impact * 0.45
        if (impact > 1.6) {
          addRipple(b.pos.x, b.pos.z, Math.min(1.6, impact * 0.25))
          vibrate(10)
        }
      }
      b.ang.multiplyScalar(Math.exp(-0.9 * dt))
      b.pulse = THREE.MathUtils.damp(b.pulse, 0, 2.5, dt)
    })

    // Sphere collisions
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i]
        const b = bodies[j]
        _n.copy(b.pos).sub(a.pos)
        const dist = _n.length()
        const min = (a.r + b.r) * 0.92
        if (dist < min && dist > 1e-4) {
          _n.divideScalar(dist)
          const overlap = (min - dist) / 2
          if (i !== d.idx) a.pos.addScaledVector(_n, -overlap)
          if (j !== d.idx) b.pos.addScaledVector(_n, overlap)
          const rel = _v.copy(b.vel).sub(a.vel).dot(_n)
          if (rel < 0) {
            const imp = -rel * 0.8
            if (i !== d.idx) a.vel.addScaledVector(_n, -imp)
            if (j !== d.idx) b.vel.addScaledVector(_n, imp)
            if (imp > 2.5) audio.pop(THREE.MathUtils.clamp(a.pos.x / 5, -1, 1))
          }
        }
      }
    }

    bodies.forEach((b) => {
      const o = b.ref.current
      if (!o) return
      o.position.copy(b.pos)
      o.rotation.x += (b.ang.x + 0.1) * dt
      o.rotation.y += (b.ang.y + 0.15) * dt
      o.scale.setScalar(1 + b.pulse * 0.18)
      if (b.distort.current) {
        ray.closestPointToPoint(b.pos, _cp)
        const near = THREE.MathUtils.clamp(1 - (_cp.distanceTo(b.pos) - b.r) / 2.5, 0, 1)
        b.distort.current.distort = 0.28 + near * 0.35 + b.pulse * 0.4
      }
    })

    // The environment itself bends with the cursor (reflections slide across every surface).
    if (envGroup.current) {
      envGroup.current.rotation.y = THREE.MathUtils.damp(envGroup.current.rotation.y, p.x * 1.2, 2, dt)
      envGroup.current.rotation.x = THREE.MathUtils.damp(envGroup.current.rotation.x, -p.y * 0.5, 2, dt)
    }
    // Parallax
    const base = portrait ? 12 : 8.6
    camera.position.x = THREE.MathUtils.damp(camera.position.x, d.idx < 0 ? p.x * 0.6 : camera.position.x, 2, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.7 + p.y * 0.3, 2, dt)
    camera.position.z = base
    camera.lookAt(0, 0.4, 0)
  })

  return (
    <>
      <color attach="background" args={['#06070a']} />
      <fog attach="fog" args={['#06070a', 10, 30]} />
      <ambientLight intensity={0.2} />
      <directionalLight position={[3, 8, 4]} intensity={2.4} castShadow={!low} shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <Environment resolution={low ? 128 : 192} frames={low ? 1 : Infinity}>
        <group ref={envGroup}>
          <Lightformer form="rect" intensity={3} position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
          <Lightformer form="rect" intensity={5} position={[-7, 1, -2]} rotation-y={Math.PI / 2} scale={[1, 12, 1]} />
          <Lightformer form="rect" intensity={4} position={[7, 2, 2]} rotation-y={-Math.PI / 2} scale={[0.6, 12, 1]} />
          <Lightformer form="rect" intensity={2} position={[0, 2, -9]} scale={[16, 1.2, 1]} />
          <Lightformer form="ring" intensity={3} position={[3, 3, 8]} scale={2.5} />
        </group>
      </Environment>

      <mesh
        geometry={floor.geo}
        material={floor.mat}
        position={[0, FLOOR_Y, 0]}
        receiveShadow
        onPointerDown={(e) => {
          e.stopPropagation()
          addRipple(e.point.x, e.point.z, 1.3)
        }}
        onPointerOver={() => setCursor('RIPPLE')}
        onPointerOut={() => setCursor('')}
      />
      {/* sky catcher: clicks in the void ripple the far floor */}
      <mesh position={[0, 3, -10]} onPointerDown={(e) => addRipple(e.point.x * 0.6, -6, 1.6)}>
        <planeGeometry args={[80, 30]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {bodies.map((b, i) => (
        <group
          key={i}
          ref={(o) => (b.ref.current = o)}
          position={b.pos}
          onPointerDown={startDrag(i)}
          onPointerOver={(e) => {
            e.stopPropagation()
            if (drag.current.idx < 0) setCursor('DRAG')
          }}
          onPointerOut={() => drag.current.idx < 0 && setCursor('')}
        >
          <BodyMesh type={b.type} r={b.r} distortRef={b.distort} />
        </group>
      ))}
    </>
  )
}
