import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { seeded } from '../../lib/random'
import { useBus } from '../../hooks/useBus'

/**
 * Atmospheric dust that parts around the cursor like smoke around a hand.
 * Burst on demand (anomaly / portal entry).
 */
export default function ParticleField({ count = 2200, pointer, day, spread = [28, 16, 16], zOffset = -4, color = '#c6c9d3' }) {
  const { size, camera, gl } = useThree()
  const burst = useRef(0)
  const geo = useMemo(() => {
    const r = seeded(42)
    const pos = new Float32Array(count * 3)
    const rnd = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * spread[0]
      pos[i * 3 + 1] = (r() - 0.5) * spread[1]
      pos[i * 3 + 2] = (r() - 0.5) * spread[2] + zOffset
      rnd[i * 4] = r()
      rnd[i * 4 + 1] = r()
      rnd[i * 4 + 2] = r()
      rnd[i * 4 + 3] = r()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4))
    return g
  }, [count, spread, zOffset])

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uMouse: { value: new THREE.Vector2() },
          uCamZ: { value: 10 },
          uScale: { value: 600 },
          uBurst: { value: 0 },
          uDay: { value: 0 },
          uColor: { value: new THREE.Color(color) },
        },
        vertexShader: /* glsl */ `
          uniform float uTime, uCamZ, uScale, uBurst, uDay;
          uniform vec2 uMouse;
          attribute vec4 aRand;
          varying float vA;
          void main(){
            vec3 p = position;
            float t = uTime * (0.08 + aRand.x * 0.12);
            p.x += sin(t + aRand.y * 6.28) * 0.6;
            p.y += cos(t * 1.3 + aRand.z * 6.28) * 0.4 + sin(uTime * 0.05 + aRand.w * 6.28) * 0.3;
            p.z += sin(t * 0.7 + aRand.x * 6.28) * 0.4;
            // cursor repulsion, evaluated at each particle's depth
            float k = (uCamZ - p.z) / uCamZ;
            vec2 m = uMouse * k;
            vec2 d = p.xy - m;
            float dist = length(d);
            float push = smoothstep(2.2 * k, 0., dist);
            p.xy += normalize(d + 1e-4) * push * 1.1;
            // burst outward
            p += normalize(p + vec3(1e-3)) * uBurst * (2. + aRand.y * 6.);
            vec4 mv = modelViewMatrix * vec4(p, 1.);
            gl_Position = projectionMatrix * mv;
            float tw = 0.55 + 0.45 * sin(uTime * (1. + aRand.w * 3.) + aRand.x * 40.);
            gl_PointSize = (0.025 + aRand.z * 0.05) * (1. + push * 1.5) * uScale / -mv.z;
            vA = tw * (0.35 + push * 0.65);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor; uniform float uDay;
          varying float vA;
          void main(){
            float d = length(gl_PointCoord - .5);
            if (d > .5) discard;
            float a = smoothstep(.5, 0., d);
            vec3 col = mix(uColor, vec3(.08, .09, .12), uDay);
            gl_FragColor = vec4(col, a * vA * (1. - uDay * 0.3));
          }`,
      }),
    [color],
  )

  useBus('anomaly', () => (burst.current = 1))
  useBus('world:burst', () => (burst.current = 0.6))

  const mouseW = useRef(new THREE.Vector2())
  useFrame((state, dt) => {
    const u = mat.uniforms
    u.uTime.value = state.clock.elapsedTime
    const vh = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const vw = vh * (size.width / size.height)
    const p = pointer?.current || { x: 0, y: 0 }
    mouseW.current.set((p.x * vw) / 2 + camera.position.x, (p.y * vh) / 2 + camera.position.y)
    u.uMouse.value.lerp(mouseW.current, 0.15)
    u.uCamZ.value = camera.position.z
    u.uScale.value = size.height * gl.getPixelRatio() * 0.5 * camera.projectionMatrix.elements[5]
    burst.current = THREE.MathUtils.damp(burst.current, 0, 1.6, dt)
    u.uBurst.value = burst.current
    u.uDay.value = day ? day.current : 0
  })

  return <points geometry={geo} material={mat} frustumCulled={false} />
}
