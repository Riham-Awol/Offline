import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Billboard, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import { CONSTELLATIONS, PLANET_MESSAGES } from '../../lib/content'
import { emit, setCursor, toast } from '../../lib/bus'
import { audio } from '../../lib/audio'
import { seeded, gauss } from '../../lib/random'
import { unlockSecret } from '../../lib/navigation'
import { useDayFactor, useSceneTone } from '../../hooks/useDayFactor'
import { radialRing } from '../World/PortalGate'

/* ---------- textures ---------- */
function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.2, 'rgba(235,238,245,0.55)')
  g.addColorStop(0.5, 'rgba(198,201,211,0.12)')
  g.addColorStop(1, 'rgba(198,201,211,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}
function planetTexture(seed, style) {
  const r = seeded(seed)
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const ctx = c.getContext('2d')
  const base = 40 + r() * 90
  for (let y = 0; y < 256; y++) {
    const v =
      style === 'bands'
        ? Math.sin(y * 0.09 + r() * 0.2) * 0.5 + Math.sin(y * 0.31) * 0.3 + Math.sin(y * 0.021) * 0.4
        : Math.sin(y * 0.05) * 0.2
    const l = Math.max(10, Math.min(235, base + v * 60))
    ctx.fillStyle = `rgb(${l},${l + 2},${l + 8})`
    ctx.fillRect(0, y, 512, 1)
  }
  // craters / storms
  for (let i = 0; i < (style === 'bands' ? 18 : 140); i++) {
    const x = r() * 512
    const y = r() * 256
    const s = style === 'bands' ? 6 + r() * 26 : 2 + r() * 14
    const g = r() > 0.5 ? 255 : 0
    ctx.fillStyle = `rgba(${g},${g},${g},${0.04 + r() * 0.1})`
    ctx.beginPath()
    ctx.ellipse(x, y, s * (style === 'bands' ? 2.2 : 1), s, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
function ringBandTexture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 4
  const ctx = c.getContext('2d')
  for (let x = 0; x < 512; x++) {
    const a = Math.abs(Math.sin(x * 0.05) * Math.sin(x * 0.013 + 2)) * (x > 10 && x < 500 ? 1 : 0) * (x % 37 < 3 ? 0.2 : 1)
    ctx.fillStyle = `rgba(220,223,230,${a * 0.8})`
    ctx.fillRect(x, 0, 1, 4)
  }
  return new THREE.CanvasTexture(c)
}

/* ---------- starfield ---------- */
function Starfield({ count, day }) {
  const { size, camera, gl } = useThree()
  const { geo, mat } = useMemo(() => {
    const r = seeded(3)
    const pos = new Float32Array(count * 3)
    const rnd = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3(gauss(), gauss(), gauss()).normalize().multiplyScalar(70 + r() * 80)
      pos.set([v.x, v.y, v.z], i * 3)
      rnd[i * 2] = r()
      rnd[i * 2 + 1] = r()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 2))
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uDay: { value: 0 } },
      vertexShader: /* glsl */ `
        uniform float uTime, uScale; attribute vec2 aRnd; varying float vA;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * mv;
          float tw = 0.6 + 0.4 * sin(uTime * (0.5 + aRnd.y * 3.) + aRnd.x * 50.);
          gl_PointSize = (0.18 + pow(aRnd.x, 6.) * 0.9) * uScale / -mv.z;
          vA = tw * (0.4 + aRnd.x * 0.6);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uDay; varying float vA;
        void main(){
          float d = length(gl_PointCoord - .5); if (d > .5) discard;
          float a = smoothstep(.5, 0., d);
          vec3 col = mix(vec3(.96, .97, 1.), vec3(.07, .08, .1), uDay);
          gl_FragColor = vec4(col, a * vA);
        }`,
    })
    return { geo: g, mat: m }
  }, [count])
  useFrame((s) => {
    mat.uniforms.uTime.value = s.clock.elapsedTime
    mat.uniforms.uScale.value = size.height * gl.getPixelRatio() * 0.5 * camera.projectionMatrix.elements[5]
    mat.uniforms.uDay.value = day.current
  })
  return <points geometry={geo} material={mat} frustumCulled={false} />
}

/* ---------- spiral galaxy ---------- */
function Galaxy({ count, position, rotation, scale = 1, seed = 1, day }) {
  const ref = useRef()
  const { size, camera, gl } = useThree()
  const { geo, mat } = useMemo(() => {
    const r = seeded(seed)
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const R = 6
    const arms = 2 + Math.floor(r() * 3)
    for (let i = 0; i < count; i++) {
      const rad = Math.pow(r(), 1.6) * R
      const arm = (i % arms) * ((Math.PI * 2) / arms)
      const spin = rad * 0.9
      const sc = 0.35 / (rad * 0.4 + 0.3)
      const a = arm + spin + gauss() * sc
      pos[i * 3] = Math.cos(a) * rad + gauss() * 0.15
      pos[i * 3 + 1] = gauss() * 0.12 * (1 - rad / R)
      pos[i * 3 + 2] = Math.sin(a) * rad + gauss() * 0.15
      const k = 1 - rad / R
      col[i * 3] = 0.6 + k * 0.4
      col[i * 3 + 1] = 0.62 + k * 0.38
      col[i * 3 + 2] = 0.7 + k * 0.3
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: { uScale: { value: 600 }, uDay: { value: 0 } },
      vertexShader: /* glsl */ `
        uniform float uScale; varying vec3 vC;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = 0.12 * uScale / -mv.z;
          vC = color;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uDay; varying vec3 vC;
        void main(){
          float d = length(gl_PointCoord - .5); if (d > .5) discard;
          gl_FragColor = vec4(vC * (1. - uDay * 0.8), smoothstep(.5, 0., d) * 0.6);
        }`,
    })
    return { geo: g, mat: m }
  }, [count, seed])
  useFrame((s, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.03
    mat.uniforms.uScale.value = size.height * gl.getPixelRatio() * 0.5 * camera.projectionMatrix.elements[5]
    mat.uniforms.uDay.value = day.current
  })
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />
    </group>
  )
}

/* ---------- planets ---------- */
const PLANETS = [
  { orbit: 4.2, size: 0.42, speed: 0.32, style: 'rock', seed: 11 },
  { orbit: 6.6, size: 0.7, speed: 0.2, style: 'bands', seed: 23, ring: true },
  { orbit: 9.2, size: 0.55, speed: 0.15, style: 'rock', seed: 37, moon: true },
  { orbit: 12.4, size: 1.05, speed: 0.1, style: 'bands', seed: 41 },
  { orbit: 15.6, size: 0.48, speed: 0.07, style: 'rock', seed: 53, ring: true },
]

function OrbitLine({ radius, opacity = 0.12 }) {
  const geo = useMemo(() => {
    const pts = []
    for (let i = 0; i <= 256; i++) {
      const a = (i / 256) * Math.PI * 2
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius))
    }
    return new THREE.BufferGeometry().setFromPoints(pts)
  }, [radius])
  return (
    <line geometry={geo}>
      <lineBasicMaterial color="#c6c9d3" transparent opacity={opacity} />
    </line>
  )
}

function Planet({ cfg, index, ringTex, onReveal }) {
  const ref = useRef()
  const body = useRef()
  const moon = useRef()
  const halo = useRef()
  const [hover, setHover] = useState(false)
  const [found, setFound] = useState(false)
  const tex = useMemo(() => planetTexture(cfg.seed, cfg.style), [cfg])
  const ringGeo = useMemo(() => radialRing(cfg.size * 1.4, cfg.size * 2.3), [cfg])
  const offset = useMemo(() => cfg.seed * 0.37, [cfg])
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime * cfg.speed + offset
    if (ref.current) ref.current.position.set(Math.cos(t) * cfg.orbit, Math.sin(t * 0.7) * 0.3, Math.sin(t) * cfg.orbit)
    if (body.current) {
      body.current.rotation.y += dt * 0.3
      const sc = THREE.MathUtils.damp(body.current.scale.x, hover ? 1.18 : 1, 6, dt)
      body.current.scale.setScalar(sc)
    }
    if (moon.current) moon.current.rotation.y += dt * 1.2
    if (halo.current) halo.current.material.opacity = THREE.MathUtils.damp(halo.current.material.opacity, hover || found ? 0.55 : 0, 4, dt)
  })
  return (
    <group ref={ref}>
      <group
        ref={body}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
          setCursor('LISTEN')
          audio.hover()
        }}
        onPointerOut={() => {
          setHover(false)
          setCursor('')
        }}
        onClick={(e) => {
          e.stopPropagation()
          setFound(true)
          audio.chime(index)
          onReveal({ kind: 'PLANET', ...PLANET_MESSAGES[index] })
        }}
      >
        <mesh>
          <sphereGeometry args={[cfg.size, 64, 64]} />
          <meshStandardMaterial map={tex} roughness={0.85} metalness={0.1} />
        </mesh>
        {cfg.ring && (
          <mesh geometry={ringGeo} rotation={[-Math.PI / 2 + 0.35, 0.2, 0]}>
            <meshStandardMaterial map={ringTex} transparent side={THREE.DoubleSide} depthWrite={false} roughness={0.6} />
          </mesh>
        )}
        <mesh ref={halo} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[cfg.size * 2.6, cfg.size * 2.66, 96]} />
          <meshBasicMaterial color="#f5f5f7" transparent opacity={0} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {cfg.moon && (
        <group ref={moon}>
          <mesh position={[cfg.size * 2.2, 0.1, 0]}>
            <sphereGeometry args={[cfg.size * 0.22, 24, 24]} />
            <meshStandardMaterial color="#9aa0ab" roughness={0.9} />
          </mesh>
        </group>
      )}
    </group>
  )
}

/** A planet almost nobody notices — a long way out, nearly black. */
function NinthPlanet() {
  const ref = useRef()
  const [hover, setHover] = useState(false)
  useFrame((s) => {
    const t = s.clock.elapsedTime * 0.02 + 2
    if (ref.current) {
      ref.current.position.set(Math.cos(t) * 27, 3.5, Math.sin(t) * 27)
      ref.current.scale.setScalar(hover ? 1.6 : 1)
    }
  })
  return (
    <mesh
      ref={ref}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHover(true)
        setCursor('?')
      }}
      onPointerOut={() => {
        setHover(false)
        setCursor('')
      }}
      onClick={(e) => {
        e.stopPropagation()
        setCursor('')
        unlockSecret('THE NINTH PLANET')
      }}
    >
      <sphereGeometry args={[0.32, 32, 32]} />
      <meshStandardMaterial color="#1a1c22" roughness={0.9} emissive="#c6c9d3" emissiveIntensity={hover ? 0.5 : 0.02} />
    </mesh>
  )
}

/* ---------- constellations ---------- */
const SHAPES = [
  // The Wanderer — a meandering path
  [
    [-3, 1.2],
    [-1.8, 2],
    [-0.4, 1.4],
    [0.8, 2.4],
    [2.2, 1.8],
    [3.2, 2.9],
  ],
  // The Open Door — a rectangle with a step
  [
    [-1.4, -1.6],
    [-1.4, 1.6],
    [1.2, 1.6],
    [1.2, -1.6],
    [2.4, -1.6],
  ],
  // The Long Way — a loop
  [
    [-2.4, 0],
    [-1.2, 1.6],
    [0.6, 1.8],
    [2.2, 0.6],
    [1.4, -1.2],
    [-0.4, -1.4],
    [-2.0, -0.6],
  ],
]
const C_DIRS = [
  [-0.6, 0.45, -0.66],
  [0.7, 0.25, -0.67],
  [0.05, 0.75, 0.66],
]

function Constellation({ index, onReveal, onFound }) {
  const [hover, setHover] = useState(false)
  const [found, setFound] = useState(false)
  const lineMat = useRef()
  const { pts, geo, quat, pos } = useMemo(() => {
    const dir = new THREE.Vector3(...C_DIRS[index]).normalize()
    const p = dir.clone().multiplyScalar(48)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().negate())
    const points = SHAPES[index].map(([x, y]) => new THREE.Vector3(x * 2.2, y * 2.2, 0))
    const g = new THREE.BufferGeometry().setFromPoints(points)
    return { pts: points, geo: g, quat: q, pos: p }
  }, [index])
  useFrame((_, dt) => {
    if (lineMat.current) lineMat.current.opacity = THREE.MathUtils.damp(lineMat.current.opacity, found ? 0.55 : hover ? 0.4 : 0.0, 4, dt)
  })
  const over = (e) => {
    e.stopPropagation()
    setHover(true)
    setCursor('CONNECT')
  }
  const out = () => {
    setHover(false)
    setCursor('')
  }
  const click = (e) => {
    e.stopPropagation()
    if (!found) {
      setFound(true)
      onFound()
    }
    audio.shimmer()
    onReveal({ kind: 'CONSTELLATION', ...CONSTELLATIONS[index] })
  }
  return (
    <group position={pos} quaternion={quat}>
      <line geometry={geo}>
        <lineBasicMaterial ref={lineMat} color="#f5f5f7" transparent opacity={0} />
      </line>
      {pts.map((p, i) => (
        <group key={i} position={p}>
          <mesh>
            <sphereGeometry args={[0.16 + (i % 3) * 0.05, 12, 12]} />
            <meshBasicMaterial color="#f5f5f7" />
          </mesh>
          <mesh onPointerOver={over} onPointerOut={out} onClick={click}>
            <sphereGeometry args={[1.1, 8, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ---------- shooting star ---------- */
function ShootingStar({ onReveal }) {
  const ref = useRef()
  const st = useRef({ active: false, t: 0, next: 4, from: new THREE.Vector3(), dir: new THREE.Vector3() })
  useFrame((_, dt) => {
    const s = st.current
    s.next -= dt
    if (!s.active && s.next <= 0) {
      s.active = true
      s.t = 0
      s.from.set((Math.random() - 0.5) * 60, 14 + Math.random() * 12, -20 - Math.random() * 20)
      s.dir.set(Math.random() > 0.5 ? 1 : -1, -0.35, 0.1).normalize()
    }
    if (ref.current) {
      ref.current.visible = s.active
      if (s.active) {
        s.t += dt
        ref.current.position.copy(s.from).addScaledVector(s.dir, s.t * 26)
        ref.current.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), s.dir)
        ref.current.children[0].material.opacity = Math.sin(Math.min(1, s.t / 1.6) * Math.PI)
        if (s.t > 1.6) {
          s.active = false
          s.next = 6 + Math.random() * 8
        }
      }
    }
  })
  return (
    <group ref={ref} visible={false}>
      <mesh position={[-2.5, 0, 0]}>
        <planeGeometry args={[5, 0.06]} />
        <meshBasicMaterial color="#f5f5f7" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh
        onPointerOver={() => setCursor('WISH')}
        onPointerOut={() => setCursor('')}
        onClick={(e) => {
          e.stopPropagation()
          audio.shimmer()
          onReveal({ kind: 'SHOOTING STAR', name: 'A WISH', msg: 'You caught it. Make a wish — then make a plan.' })
        }}
      >
        <sphereGeometry args={[2.4, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

/* ---------- scene ---------- */
export default function SpacePortal({ quality }) {
  const { camera, size } = useThree()
  const controls = useRef()
  const day = useDayFactor()
  useSceneTone(day, '#030305', '#cfd2d9')
  const low = quality === 'low'
  const glow = useMemo(() => glowTexture(), [])
  const ringTex = useMemo(() => ringBandTexture(), [])
  const sun = useRef()
  const [ready, setReady] = useState(false)
  const found = useRef(0)
  const portrait = size.width / size.height < 0.8

  useLayoutEffect(() => {
    camera.fov = 50
    camera.near = 0.1
    camera.far = 400
    camera.position.set(0, 40, 80)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    const end = portrait ? { x: 0, y: 9, z: 34 } : { x: 0, y: 6, z: 23 }
    gsap.to(camera.position, {
      ...end,
      duration: 3,
      ease: 'power3.out',
      onUpdate: () => camera.lookAt(0, 0, 0),
      onComplete: () => setReady(true),
    })
  }, [camera, portrait])

  const reveal = (data) => emit('space:reveal', data)
  const onFound = () => {
    found.current += 1
    if (found.current === 3) toast('ALL THREE CONSTELLATIONS FOUND. YOU LOOK UP MORE THAN MOST.')
  }

  useEffect(() => {
    const stop = () => controls.current && (controls.current.autoRotate = false)
    window.addEventListener('pointerdown', stop)
    return () => window.removeEventListener('pointerdown', stop)
  }, [])

  useFrame((s, dt) => {
    if (sun.current) sun.current.rotation.y += dt * 0.05
  })

  return (
    <>
      <color attach="background" args={['#030305']} />
      <ambientLight intensity={0.06} />
      <pointLight position={[0, 0, 0]} intensity={420} decay={2} color="#f2f3f7" />
      <directionalLight position={[10, 20, 10]} intensity={0.25} />

      <Starfield count={low ? 2200 : 5200} day={day} />
      <Galaxy count={low ? 2500 : 7000} position={[-55, 22, -80]} rotation={[0.9, 0.3, 0.2]} scale={2.6} seed={5} day={day} />
      <Galaxy count={low ? 1500 : 4000} position={[70, -18, -60]} rotation={[-0.4, 0.2, 1.1]} scale={1.7} seed={9} day={day} />
      <Galaxy count={low ? 1000 : 2600} position={[10, 40, 90]} rotation={[1.4, 0, 0.4]} scale={1.4} seed={17} day={day} />

      {/* the white dwarf at the centre */}
      <mesh ref={sun}>
        <sphereGeometry args={[1.25, 64, 64]} />
        <meshBasicMaterial color="#f5f5f7" />
      </mesh>
      <Billboard>
        <mesh scale={9}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </Billboard>

      {PLANETS.map((p, i) => (
        <group key={i}>
          <OrbitLine radius={p.orbit} />
          <Planet cfg={p} index={i} ringTex={ringTex} onReveal={reveal} />
        </group>
      ))}
      <OrbitLine radius={27} opacity={0.04} />
      <NinthPlanet />
      {CONSTELLATIONS.map((_, i) => (
        <Constellation key={i} index={i} onReveal={reveal} onFound={onFound} />
      ))}
      <ShootingStar onReveal={reveal} />

      <OrbitControls
        ref={controls}
        enabled={ready}
        enableDamping
        dampingFactor={0.06}
        enablePan={false}
        minDistance={6}
        maxDistance={60}
        rotateSpeed={0.55}
        zoomSpeed={0.7}
        autoRotate
        autoRotateSpeed={0.35}
      />
    </>
  )
}
