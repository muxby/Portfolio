import { createFigure } from './figure.js'
import { createShell } from './shell.js'
import { createCharge } from './charge.js'
import { Group, Quaternion, Euler, Vector3, Matrix4, Box3 } from 'three'
import { damp, clamp, smoothstep, lerp } from './math.js'
const FLIGHT_SCALE = 0.62
function createHero({ work: work, flight: flight }) {
  const figure = createFigure({
    scale: 2,
  })
  const shell = createShell()
  const charge = createCharge()
  const group = new Group()
  group.name = 'hero'
  const body = new Group()
  body.add(figure.group)
  group.add(body, shell.group, charge.group)
  shell.group.visible = true
  const center = work.center
  const orientation = new Quaternion().setFromEuler(new Euler(0, work.group.rotation.y, 0))
  const lean = {
    x: -0.18,
    z: 0.28,
  }
  const fit = {
    center: new Vector3(0, 0, 0),
    r: 1.3,
    fitted: false,
  }
  const pose = new Quaternion()
  const shellAlign = new Quaternion()
  const roll = new Quaternion()
  const angles = new Euler(0, 0, 0, 'YXZ')
  const basis = new Matrix4()
  const bend = new Vector3()
  new Vector3()
  const axis = new Vector3()
  const direction = new Vector3()
  const up = new Vector3()
  const frame = {
    pos: new Vector3(),
    T: new Vector3(),
    U: new Vector3(),
    S: new Vector3(),
  }
  const forward = new Vector3()
  const future = new Vector3()
  const origin = new Vector3()
  const pathPoint = new Vector3()
  const flying = new Quaternion()
  const resting = new Quaternion()
  const steering = {
    lat: 0,
    vert: 0,
    latPrev: 0,
    vertPrev: 0,
    latV: 0,
    vertV: 0,
    bank: 0,
    pitch: 0.16,
    sx: 0,
    sy: 0,
    started: false,
  }
  const rider = new Vector3()
  const control = new Vector3()
  const aim = new Vector3()
  const lateral = new Vector3()
  const delta = new Vector3()
  let phase = 0
  let chargeTime = 0
  let released = -1
  const invert = new Quaternion()
  const point = new Vector3()
  const centroid = new Vector3()
  const state = {
    L: 0,
    fly: 0,
    awake: 0,
    scale: 1,
    rider: rider,
    bank: 0,
    beat: 0,
    beatPhase: 0,
  }
  function fitShell() {
    const e = figure.bonePoints(group)
    if (e.length < 8) return
    new Box3().setFromPoints(e).getCenter(fit.center)
    let t = 0
    for (let n of e) t = Math.max(t, n.distanceTo(fit.center))
    fit.r = t + 0.34
    fit.fitted = true
  }
  function steer(e, n, r, i, a) {
    flight.frameAt(e, frame)
    flight.smoothForward(e, 3.5, forward)
    flight.smoothForward(e + 6, 3.5, future)
    steering.sx = damp(steering.sx, a.target.x, 2.2, r)
    steering.sy = damp(steering.sy, a.target.y, 2.2, r)
    const o = Math.sin(i * 0.72) * 0.26 + Math.sin(i * 1.63 + 1) * 0.07
    const s = state.scale / FLIGHT_SCALE
    const c = (o + steering.sx * 0.5) * s
    const l = (Math.sin(i * 1.1) * 0.08 + steering.sy * 0.26) * s
    steering.started ||= ((steering.latPrev = c), (steering.vertPrev = l), true)
    steering.latV = damp(steering.latV, (c - steering.latPrev) / Math.max(r, 0.001), 6, r)
    steering.vertV = damp(steering.vertV, (l - steering.vertPrev) / Math.max(r, 0.001), 6, r)
    steering.latPrev = c
    steering.vertPrev = l
    steering.lat = c
    steering.vert = l
    const u = bend.subVectors(future, forward).dot(frame.S)
    steering.bank = damp(
      steering.bank,
      clamp(-steering.latV * 0.5 - steering.sx * 0.3 - u * 2.2, -0.9, 0.9),
      2.2,
      r,
    )
    steering.pitch = damp(steering.pitch, 0.16 + clamp(steering.vertV * 0.08, -0.3, 0.3), 3, r)
    pathPoint
      .copy(frame.pos)
      .addScaledVector(frame.U, n + l)
      .addScaledVector(frame.S, c)
    direction
      .copy(forward)
      .multiplyScalar(Math.cos(steering.pitch))
      .addScaledVector(frame.U, Math.sin(steering.pitch))
      .normalize()
    up.copy(frame.U).addScaledVector(direction, -direction.dot(frame.U)).normalize().negate()
    axis.crossVectors(direction, up).normalize()
    basis.makeBasis(axis, direction, up)
    flying.setFromRotationMatrix(basis)
    flying.premultiply(roll.setFromAxisAngle(direction, steering.bank))
    state.bank = steering.bank
  }
  function update({ t, dt: p, st: h, phase: g, raycaster: _, input: v, camera: y }) {
    const { crack: b, shatter: x, awake: S, fly: A } = g
    const j = smoothstep(0, 1, S)
    const M = smoothstep(0, 1, A)
    state.awake = S
    state.fly = A
    state.L = h.L
    const se = Math.sin(t * 0.5) * 0.12 * (1 - j)
    origin.copy(work.w(center.x, center.y + se + j * 0.45, center.z))
    const ce = -0.16 + Math.PI / 2 + Math.sin(t * 0.07) * 0.22 * (1 - smoothstep(0.2, 0.9, x))
    const F = smoothstep(0.3, 0.85, S)
    angles.set(
      lerp(lean.x, 0, j),
      lerp(ce, -0.16, F * F * (3 - 2 * F)),
      lerp(lean.z + Math.sin(t * 0.11) * 0.06, 0, j),
    )
    pose.setFromEuler(angles)
    resting.copy(orientation).multiply(pose)
    const le = M * M * M * (M * (M * 6 - 15) + 10)
    state.scale = lerp(1, FLIGHT_SCALE, le)
    if (A > 0) {
      steer(h.L, h.hover * (state.scale / FLIGHT_SCALE), p, t, v)
      control.copy(origin).lerp(pathPoint, 0.35)
      control.y = Math.max(origin.y, pathPoint.y) + 1.4
      const e = le
      const n = 1 - e
      group.position
        .set(0, 0, 0)
        .addScaledVector(origin, n * n)
        .addScaledVector(control, 2 * n * e)
        .addScaledVector(pathPoint, e * e)
      group.quaternion.slerpQuaternions(resting, flying, smoothstep(0.1, 0.9, M))
    } else {
      steering.started = false
      group.position.copy(origin)
      group.quaternion.copy(resting)
    }
    group.scale.setScalar(state.scale)
    body.quaternion.identity()
    rider.copy(group.position)
    if (shell.group.visible || x < 1) {
      shellAlign.copy(group.quaternion).invert().multiply(orientation)
      shell.group.quaternion.copy(shellAlign)
      shell.group.position.copy(fit.center)
      shell.group.scale.setScalar(fit.r / 1)
      phase += p * 2.3 * (1 + b * 1.6)
      const e =
        Math.max(0, Math.sin(phase)) ** 10 + 0.55 * Math.max(0, Math.sin(phase - 0.55)) ** 10
      state.beat = e
      state.beatPhase = phase
      shell.set({
        crack: b,
        shatter: x,
        beat: e,
        glow: 1 + b * 0.8,
        scanY: Math.sin(t * 0.55) * 1.15,
        t,
      })
    }
    figure.uniforms.uRim.value = smoothstep(0.1, 0.9, S) * 0.18
    figure.uniforms.uShade.value = lerp(0.16, 1, smoothstep(0.1, 0.6, x))
    figure.update({
      t,
      dt: p,
      raycaster: _,
      input: v,
      camera: y,
      awake: S,
      fly: A,
      stir: 1 - smoothstep(0, 0.6, b),
    })
    const ue = smoothstep(0.3, 1, x) * 0.7
    const de = smoothstep(0.05, 0.6, S)
    const fe = smoothstep(0.8, 1, S)
    const pe = Math.max(ue, de) * (1 - fe * 0.7) * (1 - smoothstep(0, 0.35, A))
    chargeTime += p * (1 + pe * 2.5)
    figure.uniforms.uCharge.value = pe
    figure.uniforms.uChargeT.value = chargeTime
    if (S > 0.85 && A === 0 && released < 0) {
      released = 0
      dispatchEvent(
        new CustomEvent('sfx', {
          detail: {
            name: 'release',
          },
        }),
      )
    }
    if (S < 0.6) {
      released = -1
    }
    if (released >= 0) {
      released += p
    }
    const me = released >= 0 ? Math.min(1, released / 2.4) : 0
    const he = work.grass && work.grass.uniforms
    if (figure.state.ready && (pe > 0.002 || (me > 0 && me < 1))) {
      charge.group.position.set(0, 0, 0)
      charge.group.quaternion.copy(invert.copy(group.quaternion).invert().multiply(orientation))
      const e = figure.bonePoints(charge.group)
      let t = 1 / 0
      let r = -1 / 0
      centroid.set(0, 0, 0)
      for (let n of e) {
        t = Math.min(t, n.y)
        r = Math.max(r, n.y)
        centroid.add(n)
      }
      centroid.divideScalar(Math.max(1, e.length))
      let o = 0
      for (let t of e) o = Math.max(o, Math.hypot(t.x - centroid.x, t.z - centroid.z))
      const s = Math.max(0.5, r - t)
      charge.set({
        charge: pe,
        lead: g.lead ?? 0,
        shock: me,
        foot: t - s * 0.05,
        head: r + s * 0.12,
        x: centroid.x,
        z: centroid.z,
        r: Math.min(0.85, o * 0.7 + 0.15),
        t: chargeTime,
      })
      if (he) {
        charge.group.localToWorld(point.set(centroid.x, t, centroid.z))
        he.uShock.value.set(point.x, point.y, point.z, charge.shockRadius(me))
        he.uShockA.value = me > 0 && me < 1 ? (1 - me) ** 1.2 : 0
      }
    } else {
      charge.set({
        charge: 0,
      })
      if (he) {
        he.uShockA.value = 0
      }
    }
    if (figure.state.ready && !fit.fitted && S === 0 && A === 0) {
      group.updateMatrixWorld(true)
      fitShell()
    }
  }
  function chase(e, n, r) {
    const i = state.scale / FLIGHT_SCALE
    const a = {
      back: n.back * i,
      lift: n.lift * i,
      side: n.side * i,
      ahead: n.ahead * i,
      hover: n.hover * i,
      lookLift: 0.35 * i,
      lw: n.lw,
      flat: n.flat,
      keep: n.keep,
    }
    flight.chase(e, a, r, rider)
    flight.frameAt(e, frame)
    delta.subVectors(r.pos, r.rider)
    lateral
      .copy(r.rider)
      .addScaledVector(frame.S, steering.lat * 0.45)
      .addScaledVector(frame.U, steering.vert * 0.45)
    aim.copy(rider).lerp(lateral, smoothstep(0.55, 1, state.fly))
    r.look.sub(rider).add(aim)
    r.pos.copy(aim).add(delta)
    r.focus = r.focus || new Vector3()
    r.focus.copy(rider)
    return r
  }
  return {
    group: group,
    figure: figure,
    egg: shell,
    charge: charge,
    state: state,
    update: update,
    chase: chase,
    lean: lean,
    eggFit: fit,
  }
}
export { createHero }
