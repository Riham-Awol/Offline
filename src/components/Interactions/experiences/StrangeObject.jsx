import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Float, Lightformer, MeshDistortMaterial, PresentationControls, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { OBJECT_NAMES } from '../../../lib/content'
import { pick, rand, seeded } from '../../../lib/random'
import { webglSupported } from '../../../lib/device'

const GEOS = [
  () => new THREE.TorusKnotGeometry(0.8, 0.28, 220, 32, Math.floor(rand(2, 5)), Math.floor(rand(3, 7))),
  () => new THREE.IcosahedronGeometry(1.1, 12),
  () => new THREE.TorusGeometry(0.9, 0.38, 64, 128),
  () => new THREE.OctahedronGeometry(1.1, 8),
  () => new THREE.CapsuleGeometry(0.55, 1, 24, 48),
]

function Thing({ cfg }) {
  const ref = useRef()
  useFrame((s, dt) => {
    if (ref.current) {
      ref.current.rotation.y += dt * cfg.spin
      ref.current.rotation.x = Math.sin(s.clock.elapsedTime * 0.5) * 0.4
    }
  })
  return (
    <mesh ref={ref} geometry={cfg.geo}>
      <MeshDistortMaterial color={cfg.color} metalness={cfg.metal} roughness={cfg.rough} distort={cfg.distort} speed={cfg.speed} />
    </mesh>
  )
}

function rockGeo(seed) {
  const g = new THREE.IcosahedronGeometry(1.4, 5)
  const r = seeded(seed)
  const pos = g.attributes.position
  const v = new THREE.Vector3()
  const offs = Array.from({ length: 6 }, () => new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize())
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const n = v.clone().normalize()
    let k = 1
    offs.forEach((o, j) => (k += Math.pow(Math.max(0, n.dot(o)), 3) * (0.25 - j * 0.03)))
    if (v.y > 0.25) v.y = 0.25 + (v.y - 0.25) * 0.15 // flat top
    else v.y *= 1.5 // long hanging root
    v.multiplyScalar(k)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

function FloatingWorld({ seed }) {
  const g = useMemo(() => rockGeo(seed), [seed])
  const moons = useRef()
  useFrame((_, dt) => moons.current && (moons.current.rotation.y += dt * 0.4))
  return (
    <group position={[0, -0.2, 0]}>
      <mesh geometry={g}>
        <meshStandardMaterial color="#2a2d35" roughness={0.85} metalness={0.2} flatShading />
      </mesh>
      <mesh position={[0.2, 0.75, 0.1]}>
        <boxGeometry args={[0.16, 0.9, 0.05]} />
        <meshStandardMaterial color="#f5f5f7" emissive="#f5f5f7" emissiveIntensity={1.4} />
      </mesh>
      <mesh rotation={[Math.PI / 2.2, 0, 0]}>
        <torusGeometry args={[2.3, 0.006, 8, 200]} />
        <meshStandardMaterial color="#c6c9d3" metalness={1} roughness={0.2} />
      </mesh>
      <group ref={moons}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.cos(i * 2.1) * 2.3, Math.sin(i * 1.3) * 0.4, Math.sin(i * 2.1) * 2.3]}>
            <icosahedronGeometry args={[0.12 + i * 0.05, 1]} />
            <meshStandardMaterial color="#9aa0ab" roughness={0.7} flatShading />
          </mesh>
        ))}
      </group>
      <Sparkles count={60} scale={[4, 3, 4]} size={2} speed={0.3} color="#f5f5f7" />
    </group>
  )
}

export default function StrangeObject({ variant = 'object' }) {
  const cfg = useMemo(
    () => ({
      geo: pick(GEOS)(),
      color: pick(['#e6e8ee', '#c6c9d3', '#1b1e27', '#f5f5f7', '#777d8d']),
      metal: rand(0.6, 1),
      rough: rand(0, 0.35),
      distort: rand(0.15, 0.55),
      speed: rand(0.8, 3),
      spin: rand(0.1, 0.5),
      name: pick(OBJECT_NAMES),
      no: Math.floor(rand(1000, 9999)),
      seed: Math.floor(rand(1, 999)),
    }),
    [],
  )
  const ok = useMemo(() => webglSupported(), [])
  return (
    <div className="xp xp--wide">
      <span className="xp-kicker mono">{variant === 'world' ? `A MYSTERIOUS FLOATING WORLD — Nº ${cfg.no}` : `STRANGE OBJECT Nº ${cfg.no} — “${cfg.name}”`}</span>
      <div className="xp-canvas">
        {ok ? (
          <Canvas dpr={[1, 1.6]} camera={{ position: [0, 0.6, 5.2], fov: 40 }} gl={{ antialias: true }}>
            <color attach="background" args={[document.documentElement.dataset.mode === 'day' ? '#d5d8df' : '#07080C']} />
            <ambientLight intensity={0.3} />
            <directionalLight position={[3, 4, 3]} intensity={2} />
            <Environment resolution={128} frames={1}>
              <Lightformer form="rect" intensity={3} position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[8, 3, 1]} />
              <Lightformer form="rect" intensity={4} position={[-5, 0, 0]} rotation-y={Math.PI / 2} scale={[0.5, 8, 1]} />
              <Lightformer form="ring" intensity={2} position={[3, 1, 5]} scale={2} />
            </Environment>
            <PresentationControls global snap={false} rotation={[0, 0, 0]} polar={[-0.6, 0.6]} azimuth={[-Infinity, Infinity]}>
              <Float speed={1.4} floatIntensity={0.6}>{variant === 'world' ? <FloatingWorld seed={cfg.seed} /> : <Thing cfg={cfg} />}</Float>
            </PresentationControls>
          </Canvas>
        ) : (
          <p className="serif">This object exists only in a browser with WebGL. Which is a little like most things — better seen in person.</p>
        )}
      </div>
      <p className="xp-note mono dim">{variant === 'world' ? 'DRAG TO TURN IT. SOMEWHERE, A REAL PLACE LOOKS LIKE THIS.' : 'DRAG TO TURN IT. IT HAS NO PURPOSE. NEITHER DOES A GOOD AFTERNOON.'}</p>
    </div>
  )
}
