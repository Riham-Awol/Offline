<div align="center">

# OFFLINE®

**Disconnect from routine. Reconnect with life. An immersive 3D experience-brand website.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_Site-2ea44f?style=for-the-badge&logo=googlechrome&logoColor=white)](https://offline-ten-mu.vercel.app)

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=white) ![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white) ![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=flat-square&logo=framer&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white) ![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

🔗 **Live:** [offline-ten-mu.vercel.app](https://offline-ten-mu.vercel.app)

</div>

---
> Disconnect from routine. Reconnect with life.

An immersive 3D web experience built around one idea: *life is happening right now — stop existing on autopilot.*

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the production build
```

Add `?quality=low` or `?quality=high` to the URL to force a render tier (otherwise it is chosen from the device, and lowered automatically if the frame rate drops).

## What is in it

**The opening.** A dark mirror table, five lines of fine white powder and a floating black-metal card (brushed anisotropic faces, polished silver edge, raised contact chip, contactless mark — all drawn procedurally). Drag the card across the lines, by mouse, finger or arrow keys:

1. line one shimmers with a light distortion,
2. line two ripples outward from the card,
3. line three throws off small particles,
4. line four breaks into rotated fragments and stays broken,
5. line five carries a glowing wave.

Break all five and the lines spread, burst, and converge into five concentric portal rings. The card spins into the vortex and the camera flies through. **ENTER THE UNKNOWN** does the sweep for you.

**The world.** "GO OFFLINE." and floating chrome sculptures that react to the cursor, dust that parts around your hand, and portals with real depth:

- **01 — Alter Reality**: a liquid chrome floor with physically propagating ripples, plus throwable, spinning, colliding chrome bodies and reflections that bend with the cursor.
- **02 — Lost in Space**: an orbitable system of planets (each hides a message), rings, three spiral galaxies, constellations that light up, and shooting stars you can catch.
- **03 — Random Thoughts**: thoughts that resolve word by word; click the floating lights or press space. Includes a Lenis-scrolled archive.
- **04 — The Secret Room**: not in any menu. You have to find it.

**Generators.** *Take me somewhere random* (journeys, mini games, a decrypting transmission, a flocking visual experiment, strange 3D objects, floating worlds, questions, a coin for decisions, a breathing pause). *Give me a life challenge* (small real-world dares you can accept).

**Also:** a custom cursor, day/night mode, a WebAudio score and spatial (HRTF) sound effects that are entirely synthesised and never autoplay, a simulation-style loading screen, "are you still there?", a button you should not press, a DOM-only fallback for devices without WebGL, and a few things that are deliberately undocumented.

## Stack

React 18 · Vite · Three.js · React Three Fiber · Drei · GSAP · Framer Motion · Lenis · plain CSS.

```
src/
  components/
    Intro/        IntroScene, ATMCard, cardTexture, FiveLines, PortalTransition, Sparks, IntroOverlay
    World/        MainWorld, FloatingObjects, ParticleField, PortalGate, HiddenArtifact, WorldOverlay
    Portals/      Reality / Space / Thoughts / Secret scenes + their overlays
    Interactions/ RandomAdventure, LifeChallenge, CustomCursor, SoundController, StillThere,
                  Anomaly, EasterEggs, experiences/*
    UI/           LoadingScreen, Modal, Settings, Hud, Transition, Flash, Toasts, ThoughtText
    Fallback/     FallbackExperience (no-WebGL path)
    Stage.jsx     the single persistent <Canvas>
  hooks/          usePointer, useBus, useDayFactor
  lib/            store, bus, audio, content, navigation, device, random, persist
  styles/         global.css, ui.css
```

---

## 👩‍💻 Author

**Riham Awol**: Full-Stack Developer

[![GitHub](https://img.shields.io/badge/GitHub-Riham--Awol-181717?style=flat-square&logo=github)](https://github.com/Riham-Awol) [![Portfolio](https://img.shields.io/badge/Portfolio-Visit-E11D48?style=flat-square&logo=googlechrome&logoColor=white)](https://portfolio-psi-five-pybfliaesh.vercel.app)
