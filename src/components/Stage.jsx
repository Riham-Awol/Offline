import { Suspense, lazy, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { setState, useStore } from '../lib/store'
import IntroScene from './Intro/IntroScene'

const MainWorld = lazy(() => import('./World/MainWorld'))
const RealityPortal = lazy(() => import('./Portals/RealityPortal'))
const SpacePortal = lazy(() => import('./Portals/SpacePortal'))
const ThoughtsPortal = lazy(() => import('./Portals/ThoughtsPortal'))
const SecretPortal = lazy(() => import('./Portals/SecretPortal'))

const SCENES = {
  world: MainWorld,
  reality: RealityPortal,
  space: SpacePortal,
  thoughts: ThoughtsPortal,
  secret: SecretPortal,
}

/** One persistent WebGL canvas; scenes swap inside it. */
export default function Stage() {
  const scene = useStore((s) => s.scene)
  const quality = useStore((s) => s.quality)
  const mode = useStore((s) => s.mode)
  const [dpr, setDpr] = useState(quality === 'high' ? 1.75 : 1)
  const Scene = SCENES[scene]
  const maxDpr = quality === 'high' ? 1.75 : 1

  return (
    <div className="stage" aria-hidden="true">
      <Canvas
        dpr={Math.min(dpr, maxDpr)}
        shadows={quality === 'high'}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
        camera={{ fov: 40, near: 0.1, far: 200, position: [0, 6, 5] }}
        onCreated={(state) => {
          const { gl } = state
          if (import.meta.env.DEV) window.__r3f = state
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
          gl.outputColorSpace = THREE.SRGBColorSpace
        }}
      >
        <PerformanceMonitor
          onDecline={() => {
            setDpr(1)
          }}
          onFallback={() => setState({ quality: 'low' })}
          flipflops={3}
        />
        <Suspense fallback={null}>
          {scene === 'intro' ? <IntroScene quality={quality} /> : Scene ? <Scene quality={quality} mode={mode} /> : null}
        </Suspense>
      </Canvas>
    </div>
  )
}
