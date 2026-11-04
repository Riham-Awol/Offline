import * as THREE from 'three'
import { seeded } from '../../lib/random'

export const CARD_W = 2.14
export const CARD_H = 3.4
export const CARD_T = 0.04
export const CHIP = { x: -0.5, y: 0.42, w: 0.3, h: 0.38 }

const TW = 1024
const TH = 1628

const px = (x) => (x / CARD_W + 0.5) * TW
const py = (y) => (0.5 - y / CARD_H) * TH

const DISPLAY = '"Archivo", "Arial Black", Helvetica, sans-serif'
const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace'
const SERIF = '"Instrument Serif", Georgia, serif'

function brushed(ctx, seed, base, rough) {
  const r = seeded(seed)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, TW, TH)
  if (!rough) {
    const g = ctx.createRadialGradient(TW * 0.15, TH * 0.08, 10, TW * 0.3, TH * 0.2, TH * 0.9)
    g.addColorStop(0, 'rgba(255,255,255,0.07)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, TW, TH)
  }
  // Fine horizontal brush strokes
  ctx.lineWidth = 1
  for (let i = 0; i < 7000; i++) {
    const y = r() * TH
    const x = r() * TW - 200
    const len = 80 + r() * 900
    const light = r() > 0.5
    const a = rough ? 0.04 + r() * 0.12 : 0.008 + r() * 0.04
    ctx.strokeStyle = light ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.6})`
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + len, y + (r() - 0.5) * 1.5)
    ctx.stroke()
  }
}

function setFont(ctx, weight, size, family, stretch = 'normal', spacing = 0) {
  ctx.font = `${weight} ${size}px ${family}`
  if ('fontStretch' in ctx) ctx.fontStretch = stretch
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`
}

function silver(ctx, y0, y1, rough) {
  if (rough) return '#262626' // polished print = low roughness
  const g = ctx.createLinearGradient(0, y0, 0, y1)
  g.addColorStop(0, '#f5f5f7')
  g.addColorStop(0.45, '#9aa0ac')
  g.addColorStop(0.55, '#c6c9d3')
  g.addColorStop(1, '#e8eaee')
  return g
}

function fiveLines(ctx, x, y, scale, rough) {
  const lens = [0.86, 1, 0.74, 0.93, 0.8]
  const alphas = [0.95, 1, 0.85, 0.9, 0.75]
  ctx.lineCap = 'round'
  lens.forEach((l, i) => {
    ctx.strokeStyle = rough ? '#222' : `rgba(220,223,230,${alphas[i]})`
    ctx.lineWidth = (5 + (i % 2) * 2) * scale
    ctx.beginPath()
    const yy = y + i * 22 * scale
    ctx.moveTo(x + (1 - l) * 90 * scale, yy)
    ctx.lineTo(x + 180 * scale - (1 - l) * 30 * scale, yy)
    ctx.stroke()
  })
}

function contactless(ctx, cx, cy, rough) {
  ctx.lineCap = 'round'
  ctx.strokeStyle = rough ? '#262626' : 'rgba(205,208,216,0.92)'
  ctx.lineWidth = 9
  for (let i = 0; i < 4; i++) {
    const rad = 20 + i * 19
    ctx.beginPath()
    ctx.arc(cx - 40, cy, rad, -Math.PI / 4, Math.PI / 4)
    ctx.stroke()
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function drawFront(ctx, rough) {
  brushed(ctx, 7, rough ? '#6e6e6e' : '#0b0c10', rough)

  // Wordmark
  setFont(ctx, 900, 118, DISPLAY, 'expanded', 2)
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = silver(ctx, 100, 210, rough)
  ctx.fillText('OFFLINE', 84, 205)
  const w = ctx.measureText('OFFLINE').width
  setFont(ctx, 700, 34, DISPLAY)
  ctx.fillText('®', 84 + w + 10, 130)

  setFont(ctx, 400, 24, MONO, 'normal', 7)
  ctx.fillStyle = rough ? '#3a3a3a' : '#777D8D'
  ctx.fillText('MEMBER — NO ROUTINE', 88, 262)

  // Chip recess
  const cx = px(CHIP.x)
  const cy = py(CHIP.y)
  const cw = (CHIP.w / CARD_W) * TW + 22
  const ch = (CHIP.h / CARD_H) * TH + 22
  roundRect(ctx, cx - cw / 2, cy - ch / 2, cw, ch, 26)
  ctx.fillStyle = rough ? '#9a9a9a' : '#050608'
  ctx.fill()

  contactless(ctx, px(0.25), cy, rough)

  // Card number
  setFont(ctx, 400, 58, MONO, 'normal', 6)
  ctx.fillStyle = silver(ctx, 1110, 1180, rough)
  ctx.fillText('0FF1  1NE0  ····  0001', 86, 1180)

  setFont(ctx, 400, 20, MONO, 'normal', 5)
  ctx.fillStyle = rough ? '#3a3a3a' : '#777D8D'
  ctx.fillText('CARDHOLDER', 88, 1290)
  ctx.fillText('VALID THRU', 600, 1290)
  setFont(ctx, 800, 40, DISPLAY, 'expanded', 3)
  ctx.fillStyle = silver(ctx, 1300, 1345, rough)
  ctx.fillText('THE VISITOR', 86, 1345)
  ctx.fillText('NOW', 598, 1345)

  fiveLines(ctx, 760, 1460, 1, rough)

  // Vertical tier text
  ctx.save()
  ctx.translate(965, 380)
  ctx.rotate(Math.PI / 2)
  setFont(ctx, 400, 20, MONO, 'normal', 9)
  ctx.fillStyle = rough ? '#3a3a3a' : 'rgba(198,201,211,0.55)'
  ctx.fillText('UNLIMITED · ACCESS TO ONE (1) LIFE', 0, 0)
  ctx.restore()
}

function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(/\s+/)
  let line = ''
  let yy = y
  words.forEach((w) => {
    const test = line ? line + ' ' + w : w
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy)
      line = w
      yy += lh
    } else line = test
  })
  if (line) ctx.fillText(line, x, yy)
}

function drawBack(ctx, rough, promise) {
  brushed(ctx, 13, rough ? '#6e6e6e' : '#0b0c10', rough)
  // Stripe
  ctx.fillStyle = rough ? '#d0d0d0' : '#040405'
  ctx.fillRect(0, 130, TW, 170)

  // Signature panel
  roundRect(ctx, 86, 390, 640, 104, 10)
  ctx.fillStyle = rough ? '#8a8a8a' : 'rgba(198,201,211,0.13)'
  ctx.fill()
  setFont(ctx, 400, 54, SERIF)
  ctx.font = `italic 400 54px ${SERIF}`
  ctx.fillStyle = rough ? '#333' : '#d9dbe1'
  ctx.fillText('No limit. No routine.', 112, 460)

  setFont(ctx, 400, 23, MONO, 'normal', 3)
  ctx.fillStyle = rough ? '#3a3a3a' : '#8b909d'
  const lines = [
    'THIS CARD GRANTS ACCESS TO ONE (1) LIFE.',
    'NON-TRANSFERABLE. NO REFUNDS. NO REPLAYS.',
    'EXPIRES WITHOUT WARNING — USE IT DAILY.',
    'IF FOUND: GO OUTSIDE.',
  ]
  lines.forEach((l, i) => ctx.fillText(l, 88, 590 + i * 42))

  if (promise) {
    setFont(ctx, 400, 20, MONO, 'normal', 8)
    ctx.fillStyle = rough ? '#3a3a3a' : '#777D8D'
    ctx.fillText('ENGRAVED PROMISE', 88, 900)
    ctx.font = `italic 400 76px ${SERIF}`
    ctx.fillStyle = silver(ctx, 920, 1200, rough)
    wrap(ctx, `“${promise}”`, 88, 1000, 840, 84)
  }

  setFont(ctx, 900, 52, DISPLAY, 'expanded', 2)
  ctx.fillStyle = silver(ctx, 1460, 1510, rough)
  ctx.fillText('OFFLINE®', 86, 1510)
  fiveLines(ctx, 760, 1440, 1, rough)
}

function drawChip(ctx, rough) {
  const W = 256
  const H = 324
  const g = ctx.createLinearGradient(0, 0, W, H)
  if (rough) {
    ctx.fillStyle = '#5a5a5a'
  } else {
    g.addColorStop(0, '#efe7d3')
    g.addColorStop(0.35, '#b7ab8f')
    g.addColorStop(0.6, '#e6dcc3')
    g.addColorStop(1, '#9d927a')
    ctx.fillStyle = g
  }
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = rough ? '#bbb' : 'rgba(70,62,46,0.85)'
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  // Pad grooves
  ctx.beginPath()
  roundRect(ctx, 78, 92, 100, 140, 22)
  ctx.stroke()
  ;[92, 162, 232].forEach((y) => {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(78, y)
    ctx.moveTo(178, y)
    ctx.lineTo(W, y)
    ctx.stroke()
  })
  ctx.beginPath()
  ctx.moveTo(128, 0)
  ctx.lineTo(128, 92)
  ctx.moveTo(128, 232)
  ctx.lineTo(128, H)
  ctx.stroke()
}

function canvasTex(w, h, draw, srgb) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  draw(ctx)
  const t = new THREE.CanvasTexture(c)
  t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.userData.redraw = (fn) => {
    ctx.clearRect(0, 0, w, h)
    fn(ctx)
    t.needsUpdate = true
  }
  return t
}

let fontsReady = null
export function whenFontsReady() {
  if (!fontsReady) {
    const loads = [
      `900 118px "Archivo"`,
      `400 58px "JetBrains Mono"`,
      `italic 400 54px "Instrument Serif"`,
    ].map((f) => document.fonts?.load(f).catch(() => null))
    fontsReady = Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 3000))])
  }
  return fontsReady
}

/** Build all card textures; they redraw themselves once webfonts land. */
export function createCardTextures(promise = '') {
  const front = canvasTex(TW, TH, (c) => drawFront(c, false), true)
  const frontRough = canvasTex(TW, TH, (c) => drawFront(c, true), false)
  const back = canvasTex(TW, TH, (c) => drawBack(c, false, promise), true)
  const backRough = canvasTex(TW, TH, (c) => drawBack(c, true, promise), false)
  const chip = canvasTex(256, 324, (c) => drawChip(c, false), true)
  const chipRough = canvasTex(256, 324, (c) => drawChip(c, true), false)
  let current = promise

  whenFontsReady().then(() => {
    front.userData.redraw((c) => drawFront(c, false))
    frontRough.userData.redraw((c) => drawFront(c, true))
    back.userData.redraw((c) => drawBack(c, false, current))
    backRough.userData.redraw((c) => drawBack(c, true, current))
  })

  return {
    front,
    frontRough,
    back,
    backRough,
    chip,
    chipRough,
    setPromise(text) {
      if (text === current) return
      current = text
      back.userData.redraw((c) => drawBack(c, false, text))
      backRough.userData.redraw((c) => drawBack(c, true, text))
    },
    dispose() {
      ;[front, frontRough, back, backRough, chip, chipRough].forEach((t) => t.dispose())
    },
  }
}
