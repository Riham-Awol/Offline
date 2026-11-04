import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const discVS = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`
const discFS = /* glsl */ `
  uniform float uTime, uPortal, uOpen;
  varying vec2 vUv;
  void main(){
    vec2 c = vUv - .5;
    float r = length(c) * 2.;
    float a = atan(c.y, c.x);
    // Spiral vortex with logarithmic depth — the eye reads it as a tunnel.
    float depth = log(max(r, 0.001));
    float s1 = sin(a * 5. + depth * 9. - uTime * 3.);
    float s2 = sin(a * 9. - depth * 14. + uTime * 4.7);
    float streak = pow(max(s1 * s2, 0.), 3.);
    float rim = smoothstep(1., .82, r) * smoothstep(.55, .98, r);
    float core = smoothstep(.45, 0., r) * uOpen;
    float body = smoothstep(1., .2, r);
    vec3 col = vec3(.78, .82, .9) * (streak * body * 0.9 + rim * 1.4) + vec3(1.) * core * 1.5;
    float alpha = (body * 0.85 + rim) * uPortal;
    if (r > 1.) discard;
    gl_FragColor = vec4(col * uPortal, alpha);
  }
`
const ringFS = /* glsl */ `
  uniform float uPortal, uFade;
  varying vec2 vUv;
  void main(){
    vec2 c = vUv - .5;
    float r = length(c) * 2.;
    float ring = exp(-pow((r - .92) * 28., 2.));
    gl_FragColor = vec4(vec3(.85, .88, .95), ring * uPortal * uFade);
  }
`

/**
 * The portal the five lines converge into: a swirling vortex disc plus
 * receding rings that give it real depth as the camera flies through.
 * `seq` holds world-space center / basis and the animated progress values.
 */
export default function PortalTransition({ seq }) {
  const group = useRef()
  const disc = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: discVS,
        fragmentShader: discFS,
        uniforms: { uTime: { value: 0 }, uPortal: { value: 0 }, uOpen: { value: 0 } },
      }),
    [],
  )
  const rings = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        mat: new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          vertexShader: discVS,
          fragmentShader: ringFS,
          uniforms: { uPortal: { value: 0 }, uFade: { value: 1 - i / 15 } },
        }),
        depth: 0.55 + i * 0.75,
        scale: 1 - i * 0.045,
      })),
    [],
  )

  useFrame((_, dt) => {
    disc.uniforms.uTime.value += dt
    disc.uniforms.uPortal.value = seq.disc
    disc.uniforms.uOpen.value = seq.open
    rings.forEach((r) => (r.mat.uniforms.uPortal.value = seq.disc))
    if (group.current && seq.ready) {
      group.current.position.copy(seq.center)
      group.current.quaternion.copy(seq.quat)
      group.current.scale.setScalar(seq.radius)
      group.current.visible = seq.disc > 0.001
    }
    if (group.current) {
      group.current.children.forEach((c, i) => {
        if (i > 0) c.rotation.z += dt * (i % 2 ? 0.3 : -0.2)
      })
    }
  })

  return (
    <group ref={group} visible={false}>
      <mesh material={disc} scale={2.15}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {rings.map((r, i) => (
        <mesh key={i} material={r.mat} position={[0, 0, -r.depth]} scale={2.3 * r.scale}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  )
}
