import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, MeshDistortMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { setCursor } from '../../lib/bus'
import { audio } from '../../lib/audio'

const ringMat = new THREE.MeshStandardMaterial({ color: '#c6c9d3', metalness: 1, roughness: 0.18 })
const thinMat = new THREE.MeshStandardMaterial({ color: '#777d8d', metalness: 1, roughness: 0.4 })

const tunnelVS = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`
const tunnelFS = /* glsl */ `
  uniform float uHover, uTime, uFade, uDay;
  varying vec2 vUv;
  void main(){
    float r = length(vUv - .5) * 2.;
    float ring = exp(-pow((r - .93) * 30., 2.));
    float shimmer = 0.6 + 0.4 * sin(uTime * 3. + uFade * 20.);
    vec3 col = mix(vec3(.82, .86, .95), vec3(.12, .13, .17), uDay);
    gl_FragColor = vec4(col, ring * uFade * (0.35 + uHover * 0.65) * shimmer);
  }
`
const wellFS = /* glsl */ `
  uniform float uHover, uTime, uDay;
  varying vec2 vUv;
  void main(){
    vec2 c = vUv - .5;
    float r = length(c) * 2.;
    if (r > 1.) discard;
    float a = atan(c.y, c.x);
    float swirl = sin(a * 3. + log(r + .02) * 6. - uTime * (0.6 + uHover * 2.)) * .5 + .5;
    vec3 night = mix(vec3(.01, .012, .018), vec3(.09, .1, .13), swirl * (1. - r) * (0.4 + uHover));
    vec3 day = mix(vec3(.72, .74, .79), vec3(.9, .91, .94), swirl * (1. - r));
    vec3 col = mix(night, day, uDay);
    gl_FragColor = vec4(col, smoothstep(1., .9, r) * 0.96);
  }
`

/** A portal: polished ring frame, a swirling well, real receding rings behind it, and a floating core. */
export default function PortalGate({ position, radius = 1, index, title, sub, onEnter, day, core, labelSide = 'bottom', hidden = false }) {
  const group = useRef()
  const frame = useRef()
  const coreRef = useRef()
  const [hover, setHover] = useState(false)
  const h = useRef(0)

  const mats = useMemo(() => {
    const well = new THREE.ShaderMaterial({
      transparent: true,
      vertexShader: tunnelVS,
      fragmentShader: wellFS,
      uniforms: { uHover: { value: 0 }, uTime: { value: 0 }, uDay: { value: 0 } },
    })
    const rings = Array.from({ length: 7 }, (_, i) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: tunnelVS,
        fragmentShader: tunnelFS,
        uniforms: { uHover: { value: 0 }, uTime: { value: 0 }, uFade: { value: 1 - i / 8 }, uDay: { value: 0 } },
      }),
    )
    return { well, rings }
  }, [])

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    h.current = THREE.MathUtils.damp(h.current, hover ? 1 : 0, 6, dt)
    const t = state.clock.elapsedTime
    mats.well.uniforms.uTime.value = t
    mats.well.uniforms.uHover.value = h.current
    mats.well.uniforms.uDay.value = day?.current || 0
    mats.rings.forEach((m) => {
      m.uniforms.uTime.value = t
      m.uniforms.uHover.value = h.current
      m.uniforms.uDay.value = day?.current || 0
    })
    if (frame.current) {
      frame.current.rotation.z += dt * (0.15 + h.current * 1.2)
      frame.current.children[1].rotation.x = Math.sin(t * 0.6 + index) * 0.5
      frame.current.children[1].rotation.y = Math.cos(t * 0.4 + index) * 0.5
    }
    if (group.current) {
      const s = 1 + h.current * 0.07
      group.current.scale.setScalar(s)
      group.current.position.y = Math.sin(t * 0.8 + index * 2) * 0.08
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += dt * (0.3 + h.current * 1.5)
      coreRef.current.position.z = 0.25 + h.current * 0.35
    }
  })

  const enter = (e) => {
    e?.stopPropagation?.()
    setCursor('')
    audio.click((position[0] / 6) * 1)
    onEnter?.()
  }

  const labelPos = labelSide === 'bottom' ? [0, -radius - 0.32, 0] : [0, radius + 0.32, 0]

  return (
    <group position={position} visible={!hidden}>
      <group ref={group}>
        <group ref={frame}>
          <mesh material={ringMat} castShadow>
            <torusGeometry args={[radius, radius * 0.028, 24, 160]} />
          </mesh>
          <mesh material={thinMat}>
            <torusGeometry args={[radius * 1.08, radius * 0.005, 8, 160]} />
          </mesh>
        </group>
        <mesh material={mats.well} position={[0, 0, -2.6 * radius]} scale={radius * 2 * 0.55}>
          <planeGeometry args={[1, 1]} />
        </mesh>
        {mats.rings.map((m, i) => (
          <mesh key={i} material={m} position={[0, 0, -(i + 1) * 0.36 * radius]} scale={radius * 2 * (0.97 - i * 0.06)}>
            <planeGeometry args={[1, 1]} />
          </mesh>
        ))}
        <group ref={coreRef}>{core}</group>
        {/* invisible hit target */}
        <mesh
          onPointerOver={(e) => {
            e.stopPropagation()
            setHover(true)
            setCursor('ENTER')
            audio.hover(position[0] / 6)
          }}
          onPointerOut={() => {
            setHover(false)
            setCursor('')
          }}
          onClick={enter}
        >
          <circleGeometry args={[radius * 1.1, 32]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      {!hidden && (
        <Html position={labelPos} center zIndexRange={[20, 10]} className="portal-label-wrap">
          <button className={`portal-label ${hover ? 'is-hover' : ''}`} onClick={enter} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} data-cursor="ENTER">
            <span className="portal-label-index mono">{index}</span>
            <span className="portal-label-title">{title}</span>
            {sub && <span className="portal-label-sub serif">{sub}</span>}
          </button>
        </Html>
      )}
    </group>
  )
}

/* ---------- Cores ---------- */

export function ChromeCore({ r }) {
  return (
    <mesh scale={r * 0.42} castShadow>
      <sphereGeometry args={[1, 96, 96]} />
      <MeshDistortMaterial color="#e6e8ee" metalness={1} roughness={0.04} distort={0.42} speed={2.2} />
    </mesh>
  )
}

function bandTexture() {
  const c = document.createElement('canvas')
  c.width = 32
  c.height = 256
  const ctx = c.getContext('2d')
  for (let y = 0; y < 256; y++) {
    const v = 0.5 + 0.25 * Math.sin(y * 0.11) + 0.15 * Math.sin(y * 0.37 + 2) + 0.1 * Math.sin(y * 1.3)
    const l = Math.floor(40 + v * 150)
    ctx.fillStyle = `rgb(${l},${l + 3},${l + 10})`
    ctx.fillRect(0, y, 32, 1)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
function ringTexture() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 4
  const ctx = c.getContext('2d')
  for (let x = 0; x < 256; x++) {
    const a = (0.3 + 0.7 * Math.abs(Math.sin(x * 0.09) * Math.sin(x * 0.023 + 1))) * (x > 20 && x < 240 ? 1 : 0)
    ctx.fillStyle = `rgba(214,217,225,${a * 0.85})`
    ctx.fillRect(x, 0, 1, 4)
  }
  return new THREE.CanvasTexture(c)
}

/** Ring geometry whose UV.x runs radially (so a 1D texture paints bands). */
export function radialRing(inner, outer, seg = 128) {
  const g = new THREE.RingGeometry(inner, outer, seg, 1)
  const pos = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i))
    uv.setXY(i, (r - inner) / (outer - inner), 0.5)
  }
  return g
}

export function PlanetCore({ r }) {
  const ref = useRef()
  const tex = useMemo(() => ({ band: bandTexture(), ring: ringTexture() }), [])
  const ringGeo = useMemo(() => radialRing(1.35, 2.2), [])
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.z += dt * 0.6
  })
  return (
    <group scale={r * 0.3} rotation={[0.4, 0, 0.3]}>
      <mesh castShadow>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial map={tex.band} roughness={0.7} metalness={0.2} />
      </mesh>
      <mesh geometry={ringGeo} rotation={[-Math.PI / 2 + 0.2, 0, 0]}>
        <meshStandardMaterial map={tex.ring} transparent side={THREE.DoubleSide} roughness={0.5} metalness={0.4} depthWrite={false} />
      </mesh>
      <group ref={ref}>
        <mesh position={[2.6, 0.3, 0]} scale={0.2}>
          <sphereGeometry args={[1, 24, 24]} />
          <meshStandardMaterial color="#c6c9d3" roughness={0.6} />
        </mesh>
      </group>
    </group>
  )
}

export function ThoughtCore({ r, quality }) {
  const inner = useRef()
  useFrame((s) => {
    if (inner.current) {
      inner.current.rotation.x = s.clock.elapsedTime * 0.7
      inner.current.scale.setScalar(0.32 + Math.sin(s.clock.elapsedTime * 2) * 0.04)
    }
  })
  return (
    <group scale={r * 0.42}>
      <mesh>
        <icosahedronGeometry args={[1, 0]} />
        {quality === 'high' ? (
          <meshPhysicalMaterial transmission={1} thickness={0.6} roughness={0.08} ior={1.45} color="#e9ecf3" />
        ) : (
          <meshStandardMaterial color="#c6c9d3" metalness={1} roughness={0.2} wireframe />
        )}
      </mesh>
      <mesh ref={inner}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#f5f5f7" emissive="#f5f5f7" emissiveIntensity={1.4} />
      </mesh>
    </group>
  )
}

export function MonolithCore({ r }) {
  return (
    <mesh scale={r * 0.5} rotation={[0, 0.4, 0]}>
      <boxGeometry args={[0.55, 1.4, 0.08]} />
      <meshPhysicalMaterial color="#050507" metalness={0.8} roughness={0.05} clearcoat={1} />
    </mesh>
  )
}
