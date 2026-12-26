import { Vector3 } from 'three'
import { smoothstep } from './math.js'
function createFlight(curve, { samples = 5e3 } = {}) {
  curve.arcLengthDivisions = 1e4
  curve.updateArcLengths()
  const length = curve.getLength()
  const arcs = curve.getLengths()
  const steps = samples
  const positions = []
  const tangents = []
  const ups = []
  const up = new Vector3(0, 1, 0)
  const aligned = new Vector3()
  let lastUp = null
  for (let t = 0; t <= steps; t++) {
    const n = t / steps
    const r = curve.getPointAt(n)
    const d = curve.getTangentAt(n).normalize()
    const f = lastUp ? lastUp.clone() : new Vector3(1, 0, 0)
    f.addScaledVector(d, -d.dot(f))
    if (f.lengthSq() < 1e-8) {
      f.set(0, 0, 1).addScaledVector(d, -d.z)
    }
    f.normalize()
    aligned.copy(up).addScaledVector(d, -d.y)
    const p = aligned.length()
    if (p > 0.001) {
      aligned.divideScalar(p)
      f.lerp(aligned, (lastUp ? 0.045 : 1) * smoothstep(0.12, 0.55, p)).normalize()
    }
    positions.push(r)
    tangents.push(d)
    ups.push(f)
    lastUp = f
  }
  const front = new Vector3()
  const rear = new Vector3()
  const point = new Vector3()
  const wrap = (e) => ((e % length) + length) % length
  function frameAt(
    e,
    t = {
      pos: new Vector3(),
      T: new Vector3(),
      U: new Vector3(),
      S: new Vector3(),
    },
  ) {
    const r = (wrap(e) / length) * steps
    const c = Math.min(steps - 1, Math.floor(r))
    const l = r - c
    t.pos.lerpVectors(positions[c], positions[c + 1], l)
    t.T.lerpVectors(tangents[c], tangents[c + 1], l).normalize()
    t.U.lerpVectors(ups[c], ups[c + 1], l)
    t.U.addScaledVector(t.T, -t.T.dot(t.U)).normalize()
    t.S.crossVectors(t.T, t.U).normalize()
    return t
  }
  const pointAt = (e, t = new Vector3()) => {
    const r = (wrap(e) / length) * steps
    const o = Math.min(steps - 1, Math.floor(r))
    return t.lerpVectors(positions[o], positions[o + 1], r - o)
  }
  const smoothForward = (e, t, n = new Vector3()) =>
    n.subVectors(pointAt(e + t, front), pointAt(e - t * 0.6, rear)).normalize()
  function nearest(e, t = 0, r = length) {
    let a = 1 / 0
    let o = t
    const s = length / steps
    for (let n = t; n <= t + r; n += s) {
      const t = pointAt(n, point).distanceToSquared(e)
      if (t < a) {
        a = t
        o = n
      }
    }
    return o
  }
  const atPoint = (t) => arcs[Math.round((t / curve.points.length) * (arcs.length - 1))]
  const frame = {
    pos: new Vector3(),
    T: new Vector3(),
    U: new Vector3(),
    S: new Vector3(),
  }
  const forward = new Vector3()
  const ahead = new Vector3()
  const side = new Vector3()
  const vertical = new Vector3()
  const look = new Vector3()
  const dir = new Vector3()
  function chase(e, t, n, r = null) {
    frameAt(e, frame)
    smoothForward(e, 3.5, forward)
    const i = aligned.copy(frame.pos).addScaledVector(frame.U, t.hover ?? 0.6)
    const a = r || i
    n.rider.copy(i)
    ahead.copy(forward)
    side.copy(frame.U)
    const o = t.flat ?? 0
    if (o > 0) {
      vertical.set(forward.x, 0, forward.z)
      const e = vertical.length()
      const t = o * smoothstep(0.05, 0.3, e)
      if (t > 0) {
        ahead.lerp(vertical.divideScalar(e), t).normalize()
        side.lerp(up, t).normalize()
      }
    }
    n.pos
      .copy(i)
      .addScaledVector(ahead, -(t.back ?? 6))
      .addScaledVector(side, t.lift ?? 2)
      .addScaledVector(frame.S, t.side ?? 0)
    n.look
      .copy(a)
      .addScaledVector(ahead, t.ahead ?? 4)
      .addScaledVector(side, t.lookLift ?? 0.4)
    if (t.lw && n.lookTo) {
      n.look.lerp(n.lookTo, t.lw)
      const e = t.keep ?? 0.3
      vertical.subVectors(a, n.pos).normalize()
      look.subVectors(n.look, n.pos)
      const r = look.length()
      look.divideScalar(r)
      if (vertical.angleTo(look) > e) {
        dir.crossVectors(vertical, look).normalize()
        n.look.copy(n.pos).addScaledVector(look.copy(vertical).applyAxisAngle(dir, e), r)
      }
    }
    n.up.copy(side)
    return n
  }
  return {
    curve: curve,
    length: length,
    frameAt: frameAt,
    pointAt: pointAt,
    smoothForward: smoothForward,
    nearest: nearest,
    atPoint: atPoint,
    chase: chase,
    makeChase: () => ({
      pos: new Vector3(),
      look: new Vector3(),
      up: new Vector3(),
      rider: new Vector3(),
      lookTo: null,
    }),
    wrap: wrap,
  }
}
export { createFlight }
