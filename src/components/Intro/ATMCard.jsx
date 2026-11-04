import { forwardRef, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { CARD_H, CARD_T, CARD_W, CHIP, createCardTextures } from './cardTexture'

function roundedRect(w, h, r) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x + w, y + h - r)
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
  s.lineTo(x + r, y + h)
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(x, y + r)
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}

/** Planar UVs from the xy footprint so canvas textures map 1:1 onto the card. */
function planarUV(geo, w, h) {
  const pos = geo.attributes.position
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / w + 0.5
    uv[i * 2 + 1] = pos.getY(i) / h + 0.5
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return geo
}

const BEVEL = 0.012
const RADIUS = 0.16

export function useCardAssets(promise) {
  const geo = useMemo(() => {
    const body = new THREE.ExtrudeGeometry(roundedRect(CARD_W - BEVEL * 2, CARD_H - BEVEL * 2, RADIUS - BEVEL), {
      depth: CARD_T - BEVEL * 2,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 4,
      curveSegments: 14,
    })
    body.center()
    const inset = BEVEL * 2 + 0.012
    const face = planarUV(
      new THREE.ShapeGeometry(roundedRect(CARD_W - inset, CARD_H - inset, RADIUS - inset / 2), 14),
      CARD_W - inset,
      CARD_H - inset,
    )
    const chip = new THREE.ExtrudeGeometry(roundedRect(CHIP.w, CHIP.h, 0.035), {
      depth: 0.004,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
      curveSegments: 6,
    })
    chip.center()
    planarUV(chip, CHIP.w, CHIP.h)
    return { body, face, chip }
  }, [])

  const tex = useMemo(() => createCardTextures(promise), []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (promise != null) tex.setPromise(promise)
  }, [promise, tex])

  const mats = useMemo(() => {
    const edge = new THREE.MeshPhysicalMaterial({
      color: '#c6c9d3',
      metalness: 1,
      roughness: 0.2,
      clearcoat: 0.5,
      clearcoatRoughness: 0.15,
    })
    const faceProps = {
      metalness: 0.9,
      roughness: 1,
      clearcoat: 0.45,
      clearcoatRoughness: 0.28,
      anisotropy: 0.55,
      envMapIntensity: 1.25,
    }
    const front = new THREE.MeshPhysicalMaterial({ ...faceProps, map: tex.front, roughnessMap: tex.frontRough })
    const back = new THREE.MeshPhysicalMaterial({ ...faceProps, map: tex.back, roughnessMap: tex.backRough })
    const chip = new THREE.MeshPhysicalMaterial({
      map: tex.chip,
      roughnessMap: tex.chipRough,
      metalness: 1,
      roughness: 0.75,
      clearcoat: 0.3,
    })
    return { edge, front, back, chip }
  }, [tex])

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose())
      Object.values(mats).forEach((m) => m.dispose())
      tex.dispose()
    },
    [geo, mats, tex],
  )

  return { geo, mats }
}

/**
 * A physical black-metal card: brushed anisotropic faces, polished silver edge,
 * raised contact chip. Local space: width = X, height = Y, front face = +Z.
 */
const ATMCard = forwardRef(function ATMCard({ promise = null, castShadow = true, ...props }, ref) {
  const { geo, mats } = useCardAssets(promise)
  const z = CARD_T / 2 + 0.0006
  return (
    <group ref={ref} {...props}>
      <mesh geometry={geo.body} material={mats.edge} castShadow={castShadow} receiveShadow />
      <mesh geometry={geo.face} material={mats.front} position={[0, 0, z]} receiveShadow />
      <mesh geometry={geo.face} material={mats.back} position={[0, 0, -z]} rotation={[0, Math.PI, 0]} />
      <mesh geometry={geo.chip} material={mats.chip} position={[CHIP.x, CHIP.y, z + 0.003]} />
    </group>
  )
})

export default ATMCard
