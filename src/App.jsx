import { Suspense, lazy, useEffect, useState } from 'react'
import { setState, useStore } from './lib/store'
import { suggestLowQuality, webglSupported } from './lib/device'
import Stage from './components/Stage'
import IntroOverlay from './components/Intro/IntroOverlay'
import LoadingScreen from './components/UI/LoadingScreen'
import Transition from './components/UI/Transition'
import Flash from './components/UI/Flash'
import Hud from './components/UI/Hud'
import Toasts from './components/UI/Toasts'
import CustomCursor from './components/Interactions/CustomCursor'
import SoundController from './components/Interactions/SoundController'
import StillThere from './components/Interactions/StillThere'
import Anomaly from './components/Interactions/Anomaly'
import EasterEggs from './components/Interactions/EasterEggs'
import RandomAdventure from './components/Interactions/RandomAdventure'
import LifeChallenge from './components/Interactions/LifeChallenge'

const WorldOverlay = lazy(() => import('./components/World/WorldOverlay'))
const RealityOverlay = lazy(() => import('./components/Portals/RealityOverlay'))
const SpaceOverlay = lazy(() => import('./components/Portals/SpaceOverlay'))
const ThoughtsOverlay = lazy(() => import('./components/Portals/ThoughtsOverlay'))
const SecretOverlay = lazy(() => import('./components/Portals/SecretOverlay'))
const FallbackExperience = lazy(() => import('./components/Fallback/FallbackExperience'))

const OVERLAYS = {
  world: WorldOverlay,
  reality: RealityOverlay,
  space: SpaceOverlay,
  thoughts: ThoughtsOverlay,
  secret: SecretOverlay,
}

const webgl = webglSupported()
const forced = new URLSearchParams(window.location.search).get('quality')
if (!webgl) setState({ webgl: false })
else if (forced === 'low' || forced === 'high') setState({ quality: forced })
else if (suggestLowQuality()) setState({ quality: 'low' })

export default function App() {
  const booted = useStore((s) => s.booted)
  const scene = useStore((s) => s.scene)
  const mode = useStore((s) => s.mode)
  const Overlay = OVERLAYS[scene]
  const [loaderDone, setLoaderDone] = useState(false)

  // The intro and the secret room are always night: daylight never reaches them.
  const effectiveMode = mode === 'day' && !['intro', 'secret'].includes(scene) ? 'day' : 'night'
  useEffect(() => {
    document.documentElement.dataset.mode = effectiveMode
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', effectiveMode === 'day' ? '#d5d8df' : '#07080C')
  }, [effectiveMode])

  return (
    <>
      {webgl ? (
        <>
          <Stage />
          {booted && scene === 'intro' && <IntroOverlay />}
          <Suspense fallback={null}>{booted && Overlay && <Overlay key={scene} />}</Suspense>
        </>
      ) : (
        <Suspense fallback={null}>{booted && <FallbackExperience />}</Suspense>
      )}

      {booted && <Hud />}
      <RandomAdventure />
      <LifeChallenge />
      <Transition />
      <Flash />
      <Toasts />
      {booted && <StillThere />}
      <Anomaly />
      <EasterEggs />
      <SoundController />
      <CustomCursor />
      {!loaderDone && <LoadingScreen onDone={() => setLoaderDone(true)} />}
      <div className="vignette" />
      <div className="grain" />
    </>
  )
}
