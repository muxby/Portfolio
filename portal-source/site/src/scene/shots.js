import { Vector3 } from 'three'
const worldCoordinates = {
  w: (e, t, n) => (Array.isArray(e) ? new Vector3(...e) : new Vector3(e, t, n)),
  dir: (e, t, n) => new Vector3(e, t, n),
}
const between = (e, t, n, r = 0) =>
  e.origin
    .clone()
    .lerp(t.origin, n)
    .add(new Vector3(0, r, 0))
    .toArray()
function composeShots(shot, chapters, flight) {
  const [origin, memory, refraction, work, threshold, network] = chapters
  shot(origin, [0, 0.4, 38], [0, 0, 0], {
    fov: 28,
    par: 0.9,
  })
  shot(origin, [5, 1.2, 26], [0, 0.2, 0], {
    fov: 32,
    par: 0.8,
  })
  shot(origin, [-5.5, 2.4, 18], [0, 0, 0], {
    fov: 36,
    roll: -2,
  })
  shot(origin, [-2, 7.5, 11], [0, -1.5, 0], {
    fov: 40,
    roll: 1,
  })
  shot(origin, [1.5, 2, 5.5], [0, -9, -2], {
    fov: 46,
    roll: 4,
    dwell: false,
    f: 0.2,
  })
  shot(origin, [1.2, -16, -1], [0, -40, -18], {
    fov: 54,
    dwell: false,
    f: 0.4,
    roll: -3,
  })
  shot(worldCoordinates, between(origin, memory, 0.62, 18), memory.w(0, 2, 0).toArray(), {
    fov: 50,
    dwell: false,
    f: 0.7,
    roll: 2,
  })
  shot(memory, [9, 7, 17], [0, 1.4, 0], {
    fov: 38,
    f: 0.95,
  })
  shot(memory, [4.5, 2.4, 10], [-0.6, 1.7, -0.4], {
    fov: 34,
  })
  shot(memory, [-1.2, 1.7, 7.8], [-1.6, 1.9, -1.2], {
    fov: 32,
    roll: -1,
  })
  shot(memory, [-6.8, 2.5, 6.4], [-4.2, 2.4, 0.9], {
    fov: 34,
    roll: 1,
  })
  shot(memory, [-4, 6, -2], [8, 4, -24], {
    fov: 42,
    dwell: false,
    f: 1.25,
  })
  shot(worldCoordinates, between(memory, refraction, 0.55, 14), refraction.w(0, 3, 0).toArray(), {
    fov: 46,
    dwell: false,
    f: 1.55,
    roll: -3,
  })
  shot(refraction, [15, 4.5, 30], [0, 3.5, 0], {
    fov: 34,
    f: 1.85,
  })
  shot(refraction, [7, 2.1, 15], [0, 3.4, 0], {
    fov: 34,
  })
  shot(refraction, [2.2, 1.4, 10], [0, 3.3, 0], {
    fov: 32,
    roll: -1,
  })
  shot(refraction, [-4.8, 2.5, 8.8], [0, 3.9, 0], {
    fov: 34,
    roll: 1,
  })
  shot(refraction, refraction.throughPoint(6).toArray(), refraction.throughPoint(-4).toArray(), {
    fov: 38,
  })
  shot(refraction, refraction.throughPoint(1.4).toArray(), refraction.throughPoint(-6).toArray(), {
    fov: 44,
    dwell: false,
    f: 2.2,
    par: 0.25,
  })
  shot(
    refraction,
    refraction.throughPoint(-2.5).toArray(),
    refraction.throughPoint(-12).toArray(),
    {
      fov: 52,
      dwell: false,
      f: 2.55,
      par: 0.25,
    },
  )
  shot(refraction, refraction.throughPoint(-14).toArray(), refraction.throughPoint(-30).toArray(), {
    fov: 46,
    dwell: false,
    f: 2.8,
  })
  shot(work, [15, 10, 27], [0, 3.6, 0], {
    fov: 40,
    f: 3,
    flash: 0.08,
  })
  shot(work, [7.8, 5.4, 12.6], [0, 3.5, 0], {
    fov: 34,
    par: 0.8,
  })
  ;[
    work.panelShot(0),
    work.orbitShot(1.73, 7.6, 0.25),
    work.panelShot(1),
    work.orbitShot(3.3, 4.7, 0.5),
    work.panelShot(2),
    work.orbitShot(4.87, 7.8, 0.1),
    work.panelShot(3),
  ].forEach((t, n) => {
    const r = shot(work, t.pos, t.look, {
      focus: t.focus,
      fov: n % 2 ? (n === 3 ? 30 : 32) : 33,
      par: n % 2 ? 0.55 : 0.7,
      roll: n % 2 ? 0 : n % 4 ? 1 : -1,
    })
    if (t.k !== undefined) {
      work.shotS[t.k] = r
    }
  })
  const offsets = []
  let total = 0
  for (let e = 0; e < 6; e++) {
    offsets.push(total)
    total += Math.max(1, chapters[e].thread.length)
  }
  const arc = (e, t) => flight.atPoint(offsets[e.index] + t)
  const interpolate = (e, t, n) => e + (t - e) * n
  const segment = (e) => {
    const t = total - 1 + Math.floor(e)
    const r = e % 1
    return interpolate(flight.atPoint(t), flight.atPoint(t + 1), r)
  }
  const angle = -0.19
  const focus = shot(work, [Math.sin(angle) * 7.4, 4.3, Math.cos(angle) * 7.4], [0, 3.5, 0], {
    fov: 34,
    par: 0.5,
  })
  const approach = shot(work, [-0.85, 3.9, 5.3], [0, 3.55, 0], {
    fov: 38,
    par: 0.2,
    flash: 0.06,
    flashColor: '#e6d8ff',
  })
  const emerge = shot(work, [-0.4, 2.2, 1.7], [0, 3.3, 0], {
    fov: 84,
    par: 0.15,
    roll: -2,
    focus: [0, 2.6, 0.2],
  })
  shot(work, [-0.3, 3.55, 1.45], [0, 4.2, 0], {
    fov: 72,
    par: 0.12,
    roll: 1,
    focus: [0, 3.8, 0.2],
  })
  shot(work, [-0.15, 4.85, 1.3], [0, 4.85, 0], {
    fov: 58,
    par: 0.1,
    focus: [0, 4.85, 0.25],
    L: arc(work, work.threadTouch) - 1.5,
  })
  work.eggS = {
    crack: [focus - 0.5, approach - 0.2],
    shatter: [approach - 0.3, approach + 0.6],
    awake: [approach + 0.1, emerge + 0.5],
    lead: [emerge - 0.2, emerge + 0.95],
  }
  const fly = (t, r, i = {}) => {
    const a = flight.chase(
      r,
      {
        back: i.back,
        lift: i.lift,
        side: i.side,
        ahead: i.ahead,
        hover: i.hover,
        flat: i.flat,
      },
      flight.makeChase(),
    )
    return shot(
      {
        index: t.index,
        w: worldCoordinates.w,
        dir: worldCoordinates.dir,
      },
      a.pos.toArray(),
      a.look.toArray(),
      {
        fov: 52,
        par: 0.3,
        ...i,
        L: r,
        fly: 1,
        focus: a.rider.toArray(),
        up: a.up.toArray(),
      },
    )
  }
  const follow = (e) => ({
    back: 1.05,
    lift: 0.78,
    side: e * 1.55,
    ahead: 10,
  })
  const touch = arc(work, work.threadTouch)
  fly(work, touch + 2, {
    f: 3.2,
    fov: 54,
    back: 2.4,
    lift: 1.1,
    side: 0.8,
    ahead: 4,
    dwell: false,
  })
  const entrance = arc(threshold, 3)
  const transition = (e) => interpolate(touch + 2, entrance, e)
  fly(work, transition(0.05), {
    ...follow(0.42),
    f: 3.28,
    fov: 52,
    dwell: false,
  })
  fly(work, transition(0.15), {
    ...follow(0.42),
    f: 3.36,
    fov: 54,
    dwell: false,
  })
  fly(threshold, transition(0.33), {
    ...follow(0.42),
    f: 3.46,
    fov: 57,
    dwell: false,
  })
  fly(threshold, transition(0.61), {
    ...follow(0.42),
    f: 3.62,
    fov: 58,
    dwell: false,
  })
  const length = threshold.thread.length
  fly(threshold, entrance, {
    ...follow(0.42),
    f: 4,
    fov: 50,
  })
  fly(threshold, arc(threshold, 5), {
    ...follow(0.42),
    f: 4.1,
    fov: 50,
    hover: 0.9,
  })
  fly(threshold, arc(threshold, Math.min(8, length - 7)), {
    ...follow(0.42),
    f: 4.2,
    fov: 50,
    hover: 0.8,
  })
  fly(threshold, arc(threshold, length - 6), {
    ...follow(0.42),
    f: 4.3,
    fov: 46,
    hover: 0.8,
  })
  fly(threshold, arc(threshold, length - 3), {
    ...follow(0.42),
    f: 4.4,
    fov: 52,
    hover: 0.5,
    dwell: false,
    flash: 0.25,
    flashColor: '#ff2a18',
  })
  fly(threshold, arc(threshold, length - 1), {
    ...follow(0.42),
    f: 4.6,
    fov: 56,
    dwell: false,
    flash: 0.5,
    flashColor: '#b01008',
  })
  fly(network, arc(network, 0), {
    ...follow(0.42),
    f: 4.85,
    fov: 54,
    dwell: false,
    flash: 0.2,
    flashColor: '#b01008',
  })
  fly(network, arc(network, 1), {
    ...follow(0.42),
    f: 5,
    fov: 50,
  })
  fly(network, arc(network, 3), {
    ...follow(0.42),
    f: 5.1,
    fov: 48,
  })
  fly(network, arc(network, 5), {
    ...follow(0.42),
    f: 5.25,
    fov: 50,
  })
  fly(network, arc(network, 7), {
    ...follow(0.42),
    f: 5.45,
    fov: 54,
    dwell: false,
  })
  const finale = {
    index: 6,
  }
  fly(finale, arc(network, 9), {
    ...follow(0.42),
    f: 5.75,
    fov: 56,
    dwell: false,
  })
  fly(finale, segment(1), {
    f: 6,
    fov: 50,
    back: 13,
    lift: 7,
    side: 9,
    ahead: 3,
    lw: 0.25,
    keep: 0.3,
  })
  fly(finale, segment(1.45), {
    f: 6,
    fov: 44,
    back: 19,
    lift: 13,
    side: 15,
    ahead: 3,
    lw: 0.55,
    keep: 0.26,
  })
  fly(finale, segment(1.9), {
    f: 6,
    fov: 40,
    back: -2.8,
    lift: -0.2,
    side: 2.6,
    ahead: -1.2,
    lw: 0,
    keep: 0.3,
  })
}
export { composeShots }
