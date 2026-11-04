import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * Small CPU particle system (additive motes). Imperative API via ref:
 *   ref.current.emit({ x, y, z, vx, vy, vz, life, size })
 */
const Sparks = forwardRef(function Sparks({ capacity = 2500, color = '#f5f5f7', buoyancy = 0.35, drag = 1.6, sizeMul = 1 }, ref) {
  const pts = useRef()
  const { size, camera, gl } = useThree()
  const data = useMemo(() => {
    const pos = new Float32Array(capacity * 3)
    const vel = new Float32Array(capacity * 3)
    const life = new Float32Array(capacity)
    const max = new Float32Array(capacity).fill(1)
    const sz = new Float32Array(capacity)
    const alpha = new Float32Array(capacity)
    for (let i = 0; i < capacity; i++) pos[i * 3 + 1] = -9999
    return { pos, vel, life, max, sz, alpha, head: 0 }
  }, [capacity])

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(data.pos, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aSize', new THREE.BufferAttribute(data.sz, 1).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aAlpha', new THREE.BufferAttribute(data.alpha, 1).setUsage(THREE.DynamicDrawUsage))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5)
    return g
  }, [data])

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uScale: { value: 600 }, uSizeMul: { value: 1 }, uColor: { value: new THREE.Color(color) } },
        vertexShader: /* glsl */ `
          attribute float aSize; attribute float aAlpha;
          uniform float uScale, uSizeMul; varying float vA;
          void main(){
            vec4 mv = modelViewMatrix * vec4(position,1.);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = aSize * uSizeMul * uScale / -mv.z;
            vA = aAlpha;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor; varying float vA;
          void main(){
            float d = length(gl_PointCoord - .5);
            if (d > .5) discard;
            float a = smoothstep(.5, 0., d);
            gl_FragColor = vec4(uColor * (0.6 + a), a * vA);
          }`,
      }),
    [color],
  )

  useImperativeHandle(ref, () => ({
    emit({ x = 0, y = 0, z = 0, vx = 0, vy = 0, vz = 0, life = 1.2, size = 0.04 }) {
      const i = data.head
      data.head = (data.head + 1) % capacity
      data.pos[i * 3] = x
      data.pos[i * 3 + 1] = y
      data.pos[i * 3 + 2] = z
      data.vel[i * 3] = vx
      data.vel[i * 3 + 1] = vy
      data.vel[i * 3 + 2] = vz
      data.life[i] = life
      data.max[i] = life
      data.sz[i] = size
    },
  }))

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const { pos, vel, life, max, sz, alpha } = data
    const damp = Math.exp(-drag * dt)
    for (let i = 0; i < capacity; i++) {
      if (life[i] <= 0) {
        alpha[i] = 0
        continue
      }
      life[i] -= dt
      vel[i * 3] *= damp
      vel[i * 3 + 1] = vel[i * 3 + 1] * damp + buoyancy * dt
      vel[i * 3 + 2] *= damp
      pos[i * 3] += vel[i * 3] * dt
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt
      const t = Math.max(0, life[i] / max[i])
      alpha[i] = t * t * (1 + Math.sin(i * 12.9 + life[i] * 30) * 0.25)
    }
    geo.attributes.position.needsUpdate = true
    geo.attributes.aAlpha.needsUpdate = true
    geo.attributes.aSize.needsUpdate = true
    mat.uniforms.uSizeMul.value = sizeMul
    mat.uniforms.uScale.value = size.height * gl.getPixelRatio() * 0.5 * camera.projectionMatrix.elements[5]
  })

  return <points ref={pts} geometry={geo} material={mat} frustumCulled={false} />
})

export default Sparks
