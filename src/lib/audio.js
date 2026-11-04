/**
 * OFFLINE® audio engine — everything is synthesised live with WebAudio, no files.
 * Nothing plays until the visitor explicitly enables sound.
 * Spatial effects use HRTF PannerNodes: pass `pan` in [-1, 1] (screen x) and the
 * sound is placed around the listener's head.
 */
class AudioEngine {
  ctx = null
  master = null
  sfxBus = null
  musicBus = null
  reverb = null
  enabled = false
  musicOn = false
  noiseBuffer = null
  scrapeNodes = null
  ambient = null

  ensure() {
    if (this.ctx) return this.ctx
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    const ctx = new AC()
    this.ctx = ctx

    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -18
    comp.ratio.value = 3
    comp.connect(ctx.destination)

    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(comp)

    this.reverb = ctx.createConvolver()
    this.reverb.buffer = this.makeImpulse(3.6, 2.4)
    const revGain = ctx.createGain()
    revGain.gain.value = 0.55
    this.reverb.connect(revGain).connect(this.master)

    this.sfxBus = ctx.createGain()
    this.sfxBus.gain.value = 0.9
    this.sfxBus.connect(this.master)

    this.musicBus = ctx.createGain()
    this.musicBus.gain.value = 0
    this.musicBus.connect(this.master)
    this.musicBus.connect(this.reverb)

    this.noiseBuffer = this.makeNoise(2)
    return ctx
  }

  makeNoise(seconds) {
    const ctx = this.ctx
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    return buf
  }

  makeImpulse(seconds, decay) {
    const ctx = this.ctx
    const len = ctx.sampleRate * seconds
    const buf = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
    }
    return buf
  }

  async setEnabled(on) {
    const ctx = this.ensure()
    if (!ctx) return
    this.enabled = on
    if (on && ctx.state === 'suspended') await ctx.resume().catch(() => {})
    const t = ctx.currentTime
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.setTargetAtTime(on ? 0.85 : 0, t, 0.25)
    if (!on) this.scrape(0)
  }

  setMusic(on) {
    const ctx = this.ensure()
    if (!ctx) return
    this.musicOn = on
    if (on && !this.ambient) this.startAmbient()
    const t = ctx.currentTime
    this.musicBus.gain.cancelScheduledValues(t)
    this.musicBus.gain.setTargetAtTime(on ? 0.32 : 0, t, on ? 2.2 : 0.6)
  }

  /** Temporarily duck everything (used by the "10 seconds of nothing" ritual). */
  silence(seconds) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const g = this.master.gain
    g.cancelScheduledValues(t)
    g.setTargetAtTime(0, t, 0.3)
    g.setTargetAtTime(this.enabled ? 0.85 : 0, t + seconds, 1.2)
  }

  // ---------- routing helpers ----------
  out(pan = 0, wet = 0.3, depth = -1) {
    const ctx = this.ctx
    const gain = ctx.createGain()
    let node = gain
    if (ctx.createPanner) {
      const p = ctx.createPanner()
      p.panningModel = 'HRTF'
      p.distanceModel = 'inverse'
      p.refDistance = 1
      const x = Math.max(-1, Math.min(1, pan)) * 2.5
      if (p.positionX) {
        p.positionX.value = x
        p.positionY.value = 0
        p.positionZ.value = depth
      } else p.setPosition(x, 0, depth)
      gain.connect(p)
      node = p
    }
    node.connect(this.sfxBus)
    if (wet > 0) {
      const w = ctx.createGain()
      w.gain.value = wet
      node.connect(w).connect(this.reverb)
    }
    return gain
  }

  ready() {
    return this.ctx && this.enabled
  }

  tone({ freq = 440, type = 'sine', dur = 0.4, vol = 0.2, pan = 0, wet = 0.35, attack = 0.005, glide = 0, delay = 0 }) {
    if (!this.ready()) return
    const ctx = this.ctx
    const t = ctx.currentTime + delay
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * glide), t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(this.out(pan, wet))
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  noise({ dur = 0.5, vol = 0.2, pan = 0, freq = 1200, q = 1, type = 'bandpass', sweep = 1, wet = 0.4, attack = 0.02 }) {
    if (!this.ready()) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    src.loop = true
    const f = ctx.createBiquadFilter()
    f.type = type
    f.Q.value = q
    f.frequency.setValueAtTime(freq, t)
    f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f).connect(g).connect(this.out(pan, wet))
    src.start(t, Math.random())
    src.stop(t + dur + 0.05)
  }

  // ---------- vocabulary ----------
  tick(pan = 0) {
    this.tone({ freq: 2400, type: 'triangle', dur: 0.05, vol: 0.05, pan, wet: 0.1 })
  }
  hover(pan = 0) {
    this.tone({ freq: 1320, type: 'sine', dur: 0.18, vol: 0.035, pan, wet: 0.5 })
  }
  click(pan = 0) {
    this.tone({ freq: 660, type: 'sine', dur: 0.25, vol: 0.09, pan, wet: 0.4, glide: 0.5 })
    this.noise({ dur: 0.06, vol: 0.05, pan, freq: 4000, q: 0.8, wet: 0.1, attack: 0.002 })
  }
  whoosh(pan = 0, dur = 1.1) {
    this.noise({ dur, vol: 0.22, pan, freq: 300, q: 0.7, sweep: 12, wet: 0.6, attack: dur * 0.4 })
  }
  /** One of five pitches — the five lines each sing a different note. */
  chime(i = 0, pan = 0) {
    const scale = [392, 440, 523.25, 587.33, 659.25, 783.99]
    const f = scale[i % scale.length]
    this.tone({ freq: f, type: 'sine', dur: 2.4, vol: 0.11, pan, wet: 0.8 })
    this.tone({ freq: f * 2.005, type: 'sine', dur: 1.4, vol: 0.04, pan, wet: 0.8 })
  }
  drip(pan = 0) {
    this.tone({ freq: 900 + Math.random() * 500, type: 'sine', dur: 0.35, vol: 0.12, pan, wet: 0.7, glide: 0.35 })
  }
  pop(pan = 0) {
    this.tone({ freq: 220, type: 'sine', dur: 0.2, vol: 0.14, pan, wet: 0.2, glide: 2.4 })
  }
  boom() {
    this.tone({ freq: 70, type: 'sine', dur: 2.8, vol: 0.45, wet: 0.5, glide: 0.4 })
    this.noise({ dur: 2.2, vol: 0.2, freq: 180, q: 0.6, sweep: 0.3, wet: 0.9, attack: 0.01 })
  }
  shimmer() {
    ;[0, 0.12, 0.24, 0.36, 0.5].forEach((d, i) =>
      this.tone({ freq: [1046.5, 1318.5, 1568, 1975.5, 2093][i], type: 'sine', dur: 2.6, vol: 0.05, pan: (i - 2) / 2, wet: 0.95, delay: d }),
    )
  }
  glitch() {
    for (let i = 0; i < 6; i++)
      this.tone({ freq: 80 + Math.random() * 1600, type: 'square', dur: 0.08, vol: 0.05, pan: Math.random() * 2 - 1, wet: 0.1, delay: i * 0.07 })
    this.noise({ dur: 0.6, vol: 0.12, freq: 2500, q: 4, sweep: 0.2, wet: 0.2, attack: 0.01 })
  }
  swell() {
    this.noise({ dur: 3.2, vol: 0.25, freq: 120, q: 0.5, sweep: 20, wet: 0.8, attack: 2.6 })
    this.tone({ freq: 55, type: 'sawtooth', dur: 3.4, vol: 0.06, wet: 0.6, attack: 2.5, glide: 4 })
  }

  /** Continuous scrape for the card dragging over the lines. intensity 0..1 */
  scrape(intensity = 0, pan = 0) {
    if (!this.ctx) return
    if (!this.scrapeNodes && intensity > 0 && this.ready()) {
      const ctx = this.ctx
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuffer
      src.loop = true
      const f = ctx.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.value = 2600
      f.Q.value = 1.4
      const g = ctx.createGain()
      g.gain.value = 0
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain()
      src.connect(f).connect(g).connect(p).connect(this.sfxBus)
      src.start()
      this.scrapeNodes = { src, f, g, p }
    }
    if (!this.scrapeNodes) return
    const t = this.ctx.currentTime
    const { g, f, p } = this.scrapeNodes
    g.gain.setTargetAtTime(this.enabled ? intensity * 0.09 : 0, t, 0.05)
    f.frequency.setTargetAtTime(1800 + intensity * 3200, t, 0.08)
    if (p.pan) p.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.05)
  }

  // ---------- ambient score ----------
  startAmbient() {
    const ctx = this.ctx
    const bus = this.musicBus
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 700
    filter.Q.value = 0.7
    filter.connect(bus)

    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.05
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 380
    lfo.connect(lfoGain).connect(filter.frequency)
    lfo.start()

    // Slow chord progression — suspended, unresolved, curious.
    const chords = [
      [146.83, 220.0, 261.63, 329.63],
      [130.81, 196.0, 246.94, 293.66],
      [110.0, 164.81, 246.94, 277.18],
      [123.47, 185.0, 220.0, 329.63],
    ]
    const voices = chords[0].map((f, i) => {
      const o1 = ctx.createOscillator()
      const o2 = ctx.createOscillator()
      o1.type = 'sawtooth'
      o2.type = 'triangle'
      o1.frequency.value = f
      o2.frequency.value = f * 1.004
      const g = ctx.createGain()
      g.gain.value = 0.05 / (1 + i * 0.3)
      o1.connect(g)
      o2.connect(g)
      g.connect(filter)
      o1.start()
      o2.start()
      return { o1, o2 }
    })
    const sub = ctx.createOscillator()
    sub.frequency.value = 36.71
    const subG = ctx.createGain()
    subG.gain.value = 0.12
    sub.connect(subG).connect(bus)
    sub.start()

    let step = 0
    const advance = () => {
      step = (step + 1) % chords.length
      const t = ctx.currentTime
      chords[step].forEach((f, i) => {
        voices[i].o1.frequency.setTargetAtTime(f, t, 1.6)
        voices[i].o2.frequency.setTargetAtTime(f * 1.004, t, 1.6)
      })
      sub.frequency.setTargetAtTime(chords[step][0] / 4, t, 2)
    }
    const pings = () => {
      if (this.musicOn && this.enabled) {
        const notes = [587.33, 659.25, 783.99, 880, 987.77, 1174.66]
        const f = notes[Math.floor(Math.random() * notes.length)]
        const o = ctx.createOscillator()
        o.frequency.value = f
        const g = ctx.createGain()
        const t = ctx.currentTime
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(0.03, t + 0.01)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 3)
        const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain()
        if (p.pan) p.pan.value = Math.random() * 2 - 1
        o.connect(g).connect(p).connect(bus)
        o.start(t)
        o.stop(t + 3.1)
      }
    }
    this.ambient = {
      chord: setInterval(advance, 9000),
      ping: setInterval(pings, 3700),
    }
  }
}

export const audio = new AudioEngine()

/** Map a client x position to a [-1, 1] pan value. */
export const panFromX = (clientX) => (clientX / window.innerWidth) * 2 - 1
