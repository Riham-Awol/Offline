import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { gauss, seeded } from '../../lib/random'
import { audio } from '../../lib/audio'
import { emit } from '../../lib/bus'
import { vibrate } from '../../lib/device'

/** Five lines of fine white powder. Slightly different lengths, spacing and brightness. */
export const LINES = [
  { len: 5.5, z: -1.12, x: -0.12, width: 0.075, height: 0.05, bright: 0.93 },
  { len: 6.3, z: -0.56, x: 0.16, width: 0.088, height: 0.06, bright: 1.0 },
  { len: 4.9, z: 0.02, x: -0.22, width: 0.07, height: 0.045, bright: 0.84 },
  { len: 5.9, z: 0.6, x: 0.06, width: 0.092, height: 0.062, bright: 0.95 },
  { len: 5.2, z: 1.1, x: 0.12, width: 0.072, height: 0.05, bright: 0.78 },
]
export const BINS = 192
const MARGIN = 0.35

const vertexShader = /* glsl */ `
  uniform float uTime, uScale, uSize, uGroupScale;
  uniform sampler2D uEnergy;
  uniform vec2 uRange;
  uniform float uCardX, uCardVel, uLineIndex, uLineZ;
  uniform float uSpread, uPortal, uPortalRadius;
  uniform vec3 uPortalCenter, uPortalRight, uPortalUp;
  attribute vec4 aRand;
  attribute vec2 aPortal;
  attribute float aShade;
  varying float vShade;
  varying float vGlow;
  varying float vAlpha;

  float hash(float n){ return fract(sin(n) * 43758.5453123); }

  void main(){
    vec3 p = position;
    float u = clamp((p.x - uRange.x) / (uRange.y - uRange.x), 0., 1.);
    vec4 e = texture2D(uEnergy, vec2(u, .5));
    float en = e.r;
    float vis = e.g;
    float dx = p.x - uCardX;
    float glow = 0.;
    float alpha = 1.;

    // The card's edge physically shoves the powder along its direction of travel.
    p.x += clamp(uCardVel, -4., 4.) * 0.02 * en * aRand.y;

  #if TYPE == 0
    // 01 — light distortion: heat-haze shimmer and a lingering wobble
    float n = sin(p.x * 16. + uTime * 10. + aRand.x * 6.2831) * cos(p.z * 40. - uTime * 6.);
    p.z += n * 0.05 * en + sin(p.x * 2.6 + uTime * 1.7) * 0.022 * vis;
    p.y += abs(n) * 0.05 * en;
    p.x += sin(uTime * 13. + aRand.y * 6.2831) * 0.035 * en;
    glow = en * (0.55 + 0.45 * sin(uTime * 25. + p.x * 30.)) + vis * 0.14 * (0.5 + 0.5 * sin(uTime * 3. + p.x * 4.));
  #elif TYPE == 1
    // 02 — ripple: concentric waves spreading out from the card
    float d = abs(dx);
    float rip = sin(d * 8. - uTime * 11.) * exp(-d * 0.7);
    float act = clamp(en * 1.4, 0., 1.);
    p.y += rip * 0.085 * act + sin(p.x * 4. - uTime * 2.2) * 0.012 * vis;
    p.z += rip * 0.04 * act;
    glow = act * max(rip, 0.) * 0.8 + vis * 0.05;
  #elif TYPE == 2
    // 03 — particles: grains lift off (the motes themselves are emitted on the CPU)
    float lift = en * step(0.55, aRand.w);
    p.y += lift * (0.05 + aRand.z * 0.28) + vis * 0.012 * sin(uTime * 2. + aRand.x * 6.28);
    p.x += lift * (aRand.y - 0.5) * 0.18;
    glow = en * 0.5 + vis * 0.06;
    alpha = 1. - lift * 0.5 * aRand.z;
  #elif TYPE == 3
    // 04 — fragments: the line permanently breaks into rotated, separated shards
    float segW = 0.44;
    float seg = floor((p.x - uRange.x) / segW);
    float sc = uRange.x + (seg + .5) * segW;
    float h1 = hash(seg * 12.9898 + 3.1);
    float h2 = hash(seg * 78.233 + 1.7);
    float h3 = hash(seg * 3.17 + 5.3);
    float b = vis;
    float lx = (p.x - sc) * (1. - 0.34 * b);
    float lz = p.z;
    float ang = (h3 - .5) * 0.95 * b;
    float ca = cos(ang), sa = sin(ang);
    p.x = sc + lx * ca - lz * sa + (h1 - .5) * 0.12 * b;
    p.z = lx * sa + lz * ca + (h2 - .5) * 0.46 * b;
    p.y += h1 * 0.05 * b + en * 0.07 * aRand.z;
    p.x += sin(uTime * 30. + seg) * 0.012 * en;
    glow = en * 0.45 + b * 0.06 * h2;
  #else
    // 05 — glowing wave: a luminous pulse travels the length of the line
    float wave = sin(p.x * 2.4 - uTime * 4.2);
    float pw = pow(max(wave, 0.), 3.);
    p.y += 0.05 * vis * pw + 0.06 * en * max(sin(abs(dx) * 6. - uTime * 9.), 0.);
    glow = vis * (0.25 + 1.15 * pw) + en * 0.9;
  #endif

    // ---- Cinematic: spread sideways, then converge into the portal ----
    p.x *= 1. + uSpread * 1.25;
    p.z = p.z * (1. + uSpread * 0.35) + uLineZ * uSpread * 0.6;
    p.y += uSpread * aRand.z * 0.35;
    float dir = mod(uLineIndex, 2.) * 2. - 1.;
    float a2 = aPortal.x + uTime * (0.55 + aRand.y * 0.25) * dir;
    float rad = uPortalRadius * aPortal.y;
    vec3 portalPos = uPortalCenter - vec3(0., 0., uLineZ) + uPortalRight * cos(a2) * rad + uPortalUp * sin(a2) * rad;
    float k = clamp(uPortal * 1.5 - aRand.w * 0.5, 0., 1.);
    k = k * k * (3. - 2. * k);
    p = mix(p, portalPos, k);
    glow += k * 0.6;

    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uGroupScale * (0.55 + aRand.x * 0.9) * (1. + glow * 0.35) * uScale / -mv.z;
    vShade = aShade;
    vGlow = glow;
    vAlpha = alpha;
  }
`

const fragmentShader = /* glsl */ `
  uniform float uBright;
  varying float vShade;
  varying float vGlow;
  varying float vAlpha;
  void main(){
    float d = length(gl_PointCoord - .5);
    if (d > .5) discard;
    float a = smoothstep(.5, .2, d);
    vec3 col = vec3(vShade) * uBright + vGlow * vec3(.82, .88, 1.);
    gl_FragColor = vec4(col, a * vAlpha);
  }
`

const ribbonVS = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`
const ribbonFS = /* glsl */ `
  uniform sampler2D uEnergy;
  uniform float uTime, uType, uPortal, uLen;
  varying vec2 vUv;
  void main(){
    vec4 e = texture2D(uEnergy, vec2(vUv.x, .5));
    float across = (vUv.y - .5) * 2.;
    float x = (vUv.x - .5) * uLen;
    float wave = pow(max(sin(x * 2.4 - uTime * 4.2), 0.), 3.);
    float ends = smoothstep(0., .08, vUv.x) * smoothstep(1., .92, vUv.x);
    float k = 0.05 + e.r * 0.45;
    if (uType > 3.5) k += e.g * (0.18 + 0.9 * wave) + e.r * 0.5;
    if (uType < 0.5) k += e.r * 0.25 * (0.5 + 0.5 * sin(uTime * 40. + x * 20.));
    float fall = exp(-across * across * 7.);
    gl_FragColor = vec4(vec3(.85, .9, 1.), fall * k * ends * (1. - uPortal));
  }
`

function buildLine(cfg, index, count) {
  const r = seeded(1000 + index * 77)
  const pos = new Float32Array(count * 3)
  const rnd = new Float32Array(count * 4)
  const prt = new Float32Array(count * 2)
  const shade = new Float32Array(count)
  const half = cfg.len / 2
  const phase = r() * 10
  for (let i = 0; i < count; i++) {
    const lx = (r() * 2 - 1) * half
    const t = Math.abs(lx) / half
    const taper = Math.pow(1 - Math.pow(t, 5), 0.6)
    const zc = Math.sin(lx * 1.3 + phase) * 0.014 + Math.sin(lx * 4.1 + phase * 2) * 0.006
    const stray = r() < 0.05
    let z
    let y
    if (stray) {
      z = zc + gauss() * cfg.width * 1.6
      y = 0.003
    } else {
      const g = Math.max(-1, Math.min(1, gauss() * 0.42))
      z = zc + g * cfg.width * taper
      y = cfg.height * taper * (1 - g * g) * Math.pow(r(), 0.6)
    }
    pos[i * 3] = cfg.x + lx
    pos[i * 3 + 1] = y + 0.002
    pos[i * 3 + 2] = z
    rnd[i * 4] = r()
    rnd[i * 4 + 1] = r()
    rnd[i * 4 + 2] = r()
    rnd[i * 4 + 3] = r()
    prt[i * 2] = ((lx + half) / cfg.len) * Math.PI * 2 + (r() - 0.5) * 0.08
    prt[i * 2 + 1] = 0.82 + index * 0.075 + gauss() * 0.012
    shade[i] = stray ? 0.55 + r() * 0.2 : 0.72 + 0.28 * (y / (cfg.height + 1e-4)) * (0.8 + r() * 0.2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4))
  g.setAttribute('aPortal', new THREE.BufferAttribute(prt, 2))
  g.setAttribute('aShade', new THREE.BufferAttribute(shade, 1))
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50)
  return g
}

/**
 * sim: shared mutable intro state (card position, velocity, sequence uniforms…)
 * shared: uniforms shared by all five materials
 */
export default function FiveLines({ sim, shared, sparks, density = 1, groupScale = 1 }) {
  const { size, camera, gl } = useThree()
  const count = Math.round(7000 * density)

  const lines = useMemo(
    () =>
      LINES.map((cfg, i) => {
        const data = new Uint8Array(BINS * 4)
        const tex = new THREE.DataTexture(data, BINS, 1, THREE.RGBAFormat)
        tex.magFilter = THREE.LinearFilter
        tex.minFilter = THREE.LinearFilter
        tex.needsUpdate = true
        const range = [cfg.x - cfg.len / 2 - MARGIN, cfg.x + cfg.len / 2 + MARGIN]
        const geo = buildLine(cfg, i, count)
        const mat = new THREE.ShaderMaterial({
          defines: { TYPE: i },
          transparent: true,
          depthWrite: false,
          vertexShader,
          fragmentShader,
          uniforms: {
            ...shared,
            uEnergy: { value: tex },
            uRange: { value: new THREE.Vector2(range[0], range[1]) },
            uBright: { value: cfg.bright },
            uLineIndex: { value: i },
            uLineZ: { value: cfg.z },
          },
        })
        const ribbonMat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          vertexShader: ribbonVS,
          fragmentShader: ribbonFS,
          uniforms: {
            uEnergy: { value: tex },
            uTime: shared.uTime,
            uPortal: shared.uPortal,
            uType: { value: i },
            uLen: { value: range[1] - range[0] },
          },
        })
        return { cfg, data, tex, range, geo, mat, ribbonMat, broken: false }
      }),
    [shared, count],
  )

  useEffect(
    () => () =>
      lines.forEach((l) => {
        l.geo.dispose()
        l.mat.dispose()
        l.ribbonMat.dispose()
        l.tex.dispose()
      }),
    [lines],
  )

  // Expose a reset hook for "drag again" etc.
  useEffect(() => {
    sim.resetLines = () =>
      lines.forEach((l) => {
        l.data.fill(0)
        l.tex.needsUpdate = true
        l.broken = false
      })
  }, [lines, sim])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    shared.uScale.value = size.height * gl.getPixelRatio() * 0.5 * camera.projectionMatrix.elements[5]
    shared.uGroupScale.value = groupScale
    const decay = Math.exp(-dt * 1.7)
    const active = sim.active && !sim.locked
    const speed = Math.abs(sim.cardVel)
    const hw = sim.halfW
    let brokenCount = 0
    let scrape = 0

    lines.forEach((l, i) => {
      const { data, range, cfg } = l
      const span = range[1] - range[0]
      const x0 = cfg.x - cfg.len / 2
      const x1 = cfg.x + cfg.len / 2
      let inside = 0
      let visited = 0
      for (let b = 0; b < BINS; b++) {
        const bx = range[0] + ((b + 0.5) / BINS) * span
        let en = (data[b * 4] / 255) * decay
        if (active) {
          const d = (bx - sim.cardX) / (hw * 1.15)
          const f = Math.exp(-d * d * 1.6) * Math.min(1, 0.4 + speed * 0.3)
          if (f > en) en = f
          if (Math.abs(bx - sim.cardX) < hw * 0.92) data[b * 4 + 1] = 255
        }
        data[b * 4] = en * 255
        if (bx >= x0 && bx <= x1) {
          inside++
          if (data[b * 4 + 1] > 128) visited++
        }
      }
      l.tex.needsUpdate = true
      const prog = visited / Math.max(1, inside)
      sim.progress[i] = prog

      const over = active && sim.cardX + hw > x0 && sim.cardX - hw < x1
      if (over) scrape += 0.2

      // Line 03 emits motes from the card edges.
      if (i === 2 && over && sparks.current) {
        const n = Math.min(6, Math.floor(1 + speed * 2.2))
        for (let k = 0; k < n; k++) {
          const edge = Math.random() < 0.5 ? -1 : 1
          sparks.current.emit({
            x: sim.cardX + edge * hw * (0.9 + Math.random() * 0.3),
            y: 0.04 + Math.random() * 0.05,
            z: cfg.z + (Math.random() - 0.5) * 0.12,
            vx: (Math.random() - 0.5) * 0.8 + sim.cardVel * 0.15,
            vy: 0.4 + Math.random() * 1.1,
            vz: (Math.random() - 0.5) * 0.6,
            life: 0.9 + Math.random() * 1.4,
            size: 0.02 + Math.random() * 0.035,
          })
        }
      }

      if (!l.broken && prog > 0.9) {
        l.broken = true
        const pan = Math.max(-1, Math.min(1, sim.cardX / 4))
        audio.chime(i, pan)
        vibrate(12)
        if (sparks.current)
          for (let k = 0; k < 40; k++)
            sparks.current.emit({
              x: x0 + Math.random() * cfg.len,
              y: 0.05,
              z: cfg.z,
              vx: (Math.random() - 0.5) * 0.4,
              vy: 0.3 + Math.random() * 0.9,
              vz: (Math.random() - 0.5) * 0.3,
              life: 1 + Math.random(),
              size: 0.02 + Math.random() * 0.03,
            })
      }
      if (l.broken) brokenCount++
    })

    if (brokenCount !== sim.brokenCount) {
      sim.brokenCount = brokenCount
      emit('intro:progress', brokenCount)
      if (brokenCount === 5) sim.onComplete?.()
    }
    audio.scrape(active ? Math.min(1, scrape * Math.min(1, speed * 0.4)) : 0, sim.cardX / 4)
  })

  return (
    <group>
      {lines.map((l, i) => (
        <group key={i} position={[0, 0, l.cfg.z]}>
          <points geometry={l.geo} material={l.mat} frustumCulled={false} />
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[(l.range[0] + l.range[1]) / 2, 0.004, 0]}
            material={l.ribbonMat}
          >
            <planeGeometry args={[l.range[1] - l.range[0], 0.9]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
