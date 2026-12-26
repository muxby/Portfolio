const soundtrack = ['/portal/media/audio/disrespectful.mp3', '/portal/media/audio/come-n-go.mp3']
const filterCutoffs = [480, 850, 1700, 520, 1300, 2400, 15e3]
function createSound({ button, context, signal, output } = {}) {
  let ctx = null
  let bus = null
  let enabled = false
  let playing = false
  let armed = true
  const triggers = {
    seam: true,
    lift: true,
    eyes: true,
    door: true,
  }
  const lastPlayed = {}
  let lastTime = 0
  function setup() {
    ctx = context || new (window.AudioContext || window.webkitAudioContext)()
    const e = ctx.createGain()
    e.gain.value = 0
    const r = ctx.createBiquadFilter()
    r.type = 'lowpass'
    r.frequency.value = 2e4
    r.Q.value = 0.3
    const i = ctx.createDynamicsCompressor()
    i.threshold.value = -20
    i.knee.value = 24
    i.ratio.value = 3
    i.attack.value = 0.05
    i.release.value = 0.4
    e.connect(r).connect(i).connect(output || ctx.destination)
    const a = ctx.createConvolver()
    a.buffer = impulseResponse(ctx, 4.2, 2.6)
    const o = ctx.createGain()
    o.gain.value = 0.55
    a.connect(o).connect(e)
    const s = ctx.createGain()
    s.gain.value = 0.7
    s.connect(e)
    const c = ctx.createGain()
    c.connect(s)
    c.connect(a)
    let l = 0
    const u = new Audio(soundtrack[0])
    u.preload = 'auto'
    u.crossOrigin = 'anonymous'
    u.addEventListener('ended', () => {
      l = (l + 1) % soundtrack.length
      u.src = soundtrack[l]
      u.play().catch(() => {})
    })
    const d = ctx.createBiquadFilter()
    d.type = 'lowpass'
    d.frequency.value = filterCutoffs[0]
    d.Q.value = 0.9
    const f = ctx.createGain()
    f.gain.value = 0.8
    const p = ctx.createGain()
    p.gain.value = 0.12
    const m = ctx.createBiquadFilter()
    m.type = 'peaking'
    m.frequency.value = 900
    m.Q.value = 1.6
    m.gain.value = 0
    ctx.createMediaElementSource(u).connect(d).connect(m).connect(f)
    f.connect(e)
    f.connect(p).connect(a)
    const h = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const g = h.getChannelData(0)
    let _ = 0
    let v = 0
    let y = 0
    for (let e = 0; e < g.length; e++) {
      const t = Math.random() * 2 - 1
      _ = 0.997 * _ + t * 0.029
      v = 0.985 * v + t * 0.032
      y = 0.95 * y + t * 0.048
      g[e] = (_ + v + y + t * 0.02) * 0.9
    }
    const b = () => {
      const e = ctx.createBufferSource()
      e.buffer = h
      e.loop = true
      e.start(0, Math.random() * 2.5)
      return e
    }
    const x = ctx.createBiquadFilter()
    x.type = 'lowpass'
    x.frequency.value = 300
    x.Q.value = 0.9
    const S = ctx.createGain()
    S.gain.value = 0
    b().connect(x).connect(S).connect(c)
    const C = ctx.createBiquadFilter()
    C.type = 'bandpass'
    C.frequency.value = 400
    C.Q.value = 0.8
    const w = ctx.createGain()
    w.gain.value = 0
    b().connect(C).connect(w).connect(c)
    const T = ctx.createBiquadFilter()
    T.type = 'lowpass'
    T.frequency.value = 120
    T.Q.value = 0.7
    const E = ctx.createGain()
    E.gain.value = 0
    b().connect(T).connect(E).connect(c)
    const D = ctx.createBiquadFilter()
    D.type = 'bandpass'
    D.frequency.value = 2600
    D.Q.value = 1.2
    const O = ctx.createGain()
    O.gain.value = 0
    const k = ctx.createOscillator()
    k.frequency.value = 5.3
    const A = ctx.createGain()
    A.gain.value = 0
    k.connect(A).connect(O.gain)
    k.start()
    b().connect(D).connect(O).connect(c)
    const j = ctx.createGain()
    j.gain.value = 0
    const M = ctx.createOscillator()
    M.type = 'sine'
    M.frequency.value = 41.2
    M.connect(j).connect(c)
    M.start()
    bus = {
      master: e,
      tone: r,
      el: u,
      songF: d,
      songG: f,
      peak: m,
      send: p,
      airF: x,
      airG: S,
      seamF: C,
      seamG: w,
      rumbleF: T,
      rumbleG: E,
      stressF: D,
      stressG: O,
      flutterG: A,
      subG: j,
      bus: c,
      noiseSrc: b,
    }
  }
  function fracture() {
    if (!ctx) return
    const e = ctx.currentTime
    const r = ctx.createOscillator()
    r.type = 'sine'
    r.frequency.setValueAtTime(78, e)
    r.frequency.exponentialRampToValueAtTime(36, e + 1.6)
    const i = ctx.createGain()
    i.gain.setValueAtTime(1e-4, e)
    i.gain.exponentialRampToValueAtTime(0.3, e + 0.04)
    i.gain.exponentialRampToValueAtTime(1e-4, e + 2.2)
    r.connect(i).connect(bus.bus)
    r.start(e)
    r.stop(e + 2.3)
    sweep({
      from: 260,
      to: 1700,
      back: 380,
      a: 0.5,
      d: 2.2,
      peak: 0.12,
      q: 0.8,
    })
    burst({
      n: 46,
      dur: 2.4,
      fMin: 2600,
      fMax: 8200,
      peak: 0.05,
      at: 0.05,
    })
  }
  function burst({
    n: e = 30,
    dur: r = 1.5,
    fMin: i = 2500,
    fMax: a = 8e3,
    peak: o = 0.04,
    at: s = 0,
  } = {}) {
    const c = ctx.currentTime + s
    for (let s = 0; s < e; s++) {
      const e = Math.random() ** 1.8
      const s = c + e * r
      const l = bus.noiseSrc()
      const u = ctx.createBiquadFilter()
      u.type = 'bandpass'
      u.Q.value = 9
      u.frequency.value = i * (a / i) ** +Math.random()
      const d = ctx.createGain()
      const f = 0.012 + Math.random() * 0.05
      envelope(d, s, 0.002, o * (1 - e * 0.8) * (0.4 + Math.random() * 0.6), f)
      l.connect(u).connect(d).connect(bus.bus)
      l.stop(s + f + 0.05)
    }
  }
  function crack(e) {
    const r = ctx.currentTime
    const i = bus.noiseSrc()
    const a = ctx.createBiquadFilter()
    a.type = 'bandpass'
    a.Q.value = 4 + Math.random() * 6
    a.frequency.value = 1400 * 4 ** Math.random()
    const o = ctx.createGain()
    const s = 0.008 + Math.random() * 0.03
    envelope(o, r, 0.001, (0.012 + Math.random() * 0.04) * e, s)
    i.connect(a).connect(o).connect(bus.bus)
    i.stop(r + s + 0.05)
    if (Math.random() < 0.18) {
      tone(160 + Math.random() * 90, {
        a: 0.002,
        d: 0.12,
        peak: 0.03 * e,
        to: 70,
      })
    }
  }
  const envelope = (e, t, n, r, i) => {
    e.gain.setValueAtTime(1e-4, t)
    e.gain.exponentialRampToValueAtTime(r, t + n)
    e.gain.exponentialRampToValueAtTime(1e-4, t + n + i)
  }
  function tone(
    e,
    { type: r = 'sine', a: i = 0.005, d: a = 0.25, peak: o = 0.08, to: s = null, at: c = 0 } = {},
  ) {
    const l = ctx.currentTime + c
    const u = ctx.createOscillator()
    u.type = r
    u.frequency.setValueAtTime(e, l)
    if (s) {
      u.frequency.exponentialRampToValueAtTime(s, l + i + a)
    }
    const d = ctx.createGain()
    envelope(d, l, i, o, a)
    u.connect(d).connect(bus.bus)
    u.start(l)
    u.stop(l + i + a + 0.05)
  }
  function sweep({
    from: e = 300,
    to: r = 2400,
    back: i = 400,
    a = 0.35,
    d: o = 0.9,
    peak: s = 0.2,
    q: c = 1.4,
  } = {}) {
    const l = ctx.currentTime
    const u = bus.noiseSrc()
    const d = ctx.createBiquadFilter()
    d.type = 'bandpass'
    d.Q.value = c
    d.frequency.setValueAtTime(e, l)
    d.frequency.exponentialRampToValueAtTime(r, l + a)
    d.frequency.exponentialRampToValueAtTime(i, l + a + o)
    const f = ctx.createGain()
    envelope(f, l, a, s, o)
    u.connect(d).connect(f).connect(bus.bus)
    u.stop(l + a + o + 0.1)
  }
  const sounds = {
    tag: (e = 0) => {
      const t = [880, 988, 1175, 1319, 1568][e % 5]
      tone(t, {
        d: 0.35,
        peak: 0.05,
      })
      tone(t * 2, {
        d: 0.12,
        peak: 0.015,
      })
    },
    card: () =>
      tone(1320, {
        type: 'triangle',
        d: 0.09,
        peak: 0.03,
      }),
    open: () => {
      tone(420, {
        d: 0.35,
        peak: 0.07,
        to: 840,
      })
      sweep({
        from: 500,
        to: 3e3,
        back: 900,
        a: 0.12,
        d: 0.35,
        peak: 0.07,
      })
    },
    close: () => {
      tone(760, {
        d: 0.3,
        peak: 0.05,
        to: 380,
      })
      sweep({
        from: 2600,
        to: 700,
        back: 300,
        a: 0.08,
        d: 0.3,
        peak: 0.05,
      })
    },
    seam: () =>
      sweep({
        from: 220,
        to: 2600,
        back: 260,
        a: 0.45,
        d: 1.1,
        peak: 0.16,
        q: 0.9,
      }),
    eyes: () => {
      tone(38, {
        a: 0.5,
        d: 1.6,
        peak: 0.16,
        to: 55,
      })
      sweep({
        from: 180,
        to: 2600,
        back: 900,
        a: 1.1,
        d: 0.9,
        peak: 0.1,
        q: 2.2,
      })
      ;[110, 164.8, 220].forEach((e, t) =>
        tone(e, {
          type: 'triangle',
          a: 0.45,
          d: 1.8,
          peak: 0.022 - t * 0.004,
          at: 0.5 + t * 0.05,
        }),
      )
    },
    release: () => {
      tone(48, {
        a: 0.01,
        d: 2,
        peak: 0.34,
        to: 28,
      })
      tone(96, {
        type: 'triangle',
        a: 0.01,
        d: 0.7,
        peak: 0.07,
        to: 48,
      })
      sweep({
        from: 2400,
        to: 600,
        back: 140,
        a: 0.04,
        d: 1.8,
        peak: 0.2,
        q: 0.7,
      })
      burst({
        n: 26,
        dur: 1.4,
        fMin: 3e3,
        fMax: 9e3,
        peak: 0.03,
        at: 0.04,
      })
    },
    hover: () =>
      tone(2100, {
        type: 'sine',
        d: 0.05,
        peak: 0.012,
      }),
    click: () => {
      tone(900, {
        d: 0.08,
        peak: 0.03,
        to: 600,
      })
    },
    title: () => {
      tone(523.3, {
        a: 0.02,
        d: 1.1,
        peak: 0.025,
      })
      tone(784, {
        a: 0.02,
        d: 1.3,
        peak: 0.018,
        at: 0.09,
      })
    },
    door: () => {
      tone(55, {
        a: 0.02,
        d: 1.6,
        peak: 0.3,
        to: 30,
      })
      sweep({
        from: 3e3,
        to: 400,
        back: 120,
        a: 0.2,
        d: 1.5,
        peak: 0.16,
        q: 0.8,
      })
    },
    aura: (e = 1) => {
      tone(92, {
        a: 0.03,
        d: 0.9,
        peak: 0.06 * e,
        to: 58,
      })
      tone(184, {
        type: 'triangle',
        a: 0.02,
        d: 0.45,
        peak: 0.012 * e,
        to: 116,
      })
      sweep({
        from: 720,
        to: 260,
        back: 140,
        a: 0.06,
        d: 0.8,
        peak: 0.045 * e,
        q: 1.1,
      })
    },
    lift: () => {
      tone(70, {
        a: 0.01,
        d: 0.6,
        peak: 0.25,
        to: 36,
      })
      sweep({
        from: 150,
        to: 1800,
        back: 500,
        a: 0.7,
        d: 1.4,
        peak: 0.18,
      })
    },
  }
  function playEffect(e, n) {
    if (!ctx || !playing || !sounds[e]) return
    const r = performance.now()
    if (!(r - (lastPlayed[e] || 0) < 60)) {
      lastPlayed[e] = r
      sounds[e](n)
    }
  }
  addEventListener('sfx', (e) => playEffect(e.detail?.name || e.detail, e.detail?.arg),{signal})
  let hovered = null
  addEventListener('pointerover', (e) => {
    const t = e.composedPath()[0]?.closest?.('a, button, .wl, .wm-thumb')
    if (t && t !== hovered) {
      playEffect('hover')
    }
    hovered = t
  }, {signal})
  addEventListener(
    'click',
    (e) => {
      if (e.composedPath()[0]?.closest?.('a, button')) {
        playEffect('click')
      }
    },
    {capture:true,signal},
  )
  function start() {
    if (enabled) {
      try {
        if (!ctx) setup()
      } catch {
        enabled = false
        ctx = null
        sync()
        return
      }
      if (ctx.state === 'suspended') {
        ctx.resume()
      }
      playing = true
      bus.el.play().catch(() => {})
      bus.master.gain.setTargetAtTime(0.9, ctx.currentTime, 1.6)
      sync()
    }
  }
  function stop() {
    if (!ctx) {
      sync()
      return
    }
    bus.master.gain.setTargetAtTime(0, ctx.currentTime, 0.25)
    setTimeout(() => {
      if (!playing) {
        bus.el.pause()
        if (!context) ctx.suspend()
      }
    }, 900)
    playing = false
    sync()
  }
  function toggle() {
    enabled = !enabled || !playing
    if (enabled) {
      start()
    } else {
      stop()
    }
  }
  function sync() {
    if (!button) return
    const t = playing && enabled
    button.setAttribute('aria-pressed', String(t))
    button.classList.toggle('on', t)
    const n = button.querySelector('span')
    if (n) {
      n.textContent = t ? 'on' : 'off'
    }
  }
  if (button) {
    button.addEventListener('click', (e) => {
      e.stopPropagation()
      toggle()
    })
  }
  document.addEventListener('visibilitychange', () => {
    if (ctx && !context) {
      if (document.hidden) {
        if (!context) ctx.suspend()
        bus.el.pause()
      } else {
        if (playing) {
          ctx.resume()
          bus.el.play().catch(() => {})
        }
      }
    }
  }, {signal})
  signal?.addEventListener('abort', () => {
    if (!bus) return
    bus.el.pause()
    bus.el.removeAttribute('src')
    bus.el.load()
  })
  sync()
  function update({
    scrollV: e = 0,
    sceneF: r = 0,
    fly: s = 0,
    speed: l = 0,
    seam: d = 0,
    crack: p = 0,
    shatter: m = 0,
    awake: h = 0,
    footer: g = 0,
    modal: v = false,
    flash: y = 0,
  }) {
    if (!ctx || !playing) return
    const b = ctx.currentTime
    const x = filterCutoffs.length - 1
    const S = Math.floor(Math.max(0, Math.min(x, r)))
    const C = Math.min(x, S + 1)
    const w = Math.max(0, Math.min(1, r - S))
    let T = Math.exp(Math.log(filterCutoffs[S]) * (1 - w) + Math.log(filterCutoffs[C]) * w)
    const E = Math.max(0, Math.min(1, p)) * (1 - Math.min(1, m * 1.4))
    T *= 1 - E * 0.55
    T *= 1 + Math.min(1, m) * (1 - h) * 1.5
    T *= 1 + s * 0.25
    T *= 1 - Math.min(1, Math.max(0, (l - 25) / 90)) * 0.55 * (1 - s)
    const D = Math.min(1, e * 1.6)
    T *= 1 - D * 0.6
    bus.send.gain.setTargetAtTime(0.12 + D * 0.9, b, 0.15)
    bus.peak.gain.setTargetAtTime(D * 9, b, 0.12)
    bus.peak.frequency.setTargetAtTime(500 + D * 2200, b, 0.15)
    T *= 1 - Math.min(1, d) * 0.88
    const O = v ? 0.3 : 1
    if (v) {
      T = Math.min(T, 420)
    }
    T = Math.min(T, 2e4 - g * 19300)
    bus.songF.frequency.setTargetAtTime(Math.max(120, Math.min(19e3, T)), b, 0.18)
    bus.songF.Q.value = 0.9 + d * 3
    bus.songG.gain.setTargetAtTime(0.8 * O * (1 - g * 0.3), b, 0.4)
    const k = Math.min(1, l / 60)
    bus.airG.gain.setTargetAtTime((s * 0.13 + k * 0.09) * O, b, 0.35)
    bus.airF.frequency.setTargetAtTime(260 + s * 240 + k * 900, b, 0.3)
    bus.seamG.gain.setTargetAtTime(d * 0.3 * O, b, 0.12)
    bus.seamF.frequency.setTargetAtTime(280 + d * 1300, b, 0.12)
    const A = Math.max(0, Math.min(1, p)) * (1 - Math.min(1, m * 1.6))
    bus.rumbleG.gain.setTargetAtTime(A * 0.22 * O, b, 0.5)
    bus.rumbleF.frequency.setTargetAtTime(90 + A * 260, b, 0.5)
    bus.stressG.gain.setTargetAtTime(A * A * 0.012 * O, b, 0.4)
    bus.flutterG.gain.setTargetAtTime(A * A * 0.008 * O, b, 0.4)
    bus.stressF.frequency.setTargetAtTime(1800 + A * 1800, b, 0.6)
    const j = Math.min(0.1, Math.max(0, b - lastTime))
    lastTime = b
    if (A > 0.04 && Math.random() < (1.5 + 16 * A * A) * j) {
      crack(O * (0.5 + A))
    }
    bus.subG.gain.setTargetAtTime(h * (1 - s) * 0.04 * O, b, 0.6)
    if (m > 0.02 && armed) {
      armed = false
      fracture()
    }
    if (d > 0.7 && triggers.seam) {
      triggers.seam = false
      playEffect('seam')
    } else {
      if (d < 0.3) {
        triggers.seam = true
      }
    }
    if (y > 0.4 && triggers.door) {
      triggers.door = false
      playEffect('door')
    } else {
      if (y < 0.1) {
        triggers.door = true
      }
    }
    if (h > 0.55 && triggers.eyes) {
      triggers.eyes = false
      playEffect('eyes')
    } else {
      if (h < 0.3) {
        triggers.eyes = true
      }
    }
    if (s > 0.05 && s < 0.9 && triggers.lift) {
      triggers.lift = false
      playEffect('lift')
    } else {
      if (s <= 0.001) {
        triggers.lift = true
      }
    }
    if (m <= 0.001) {
      armed = true
    }
  }
  function enter(e) {
    enabled = e
    if (enabled) {
      start()
    } else {
      stop()
    }
  }
  return {
    update: update,
    toggle: toggle,
    sfx: playEffect,
    enter: enter,
    get on() {
      return playing && enabled
    },
  }
}
function impulseResponse(context, duration, decay) {
  const frames = Math.floor(context.sampleRate * duration)
  const buffer = context.createBuffer(2, frames, context.sampleRate)
  for (let e = 0; e < 2; e++) {
    const t = buffer.getChannelData(e)
    for (let e = 0; e < frames; e++) t[e] = (Math.random() * 2 - 1) * (1 - e / frames) ** decay
  }
  return buffer
}
export { createSound }
