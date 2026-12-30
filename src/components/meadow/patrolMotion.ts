import { Group, MathUtils, type Object3D, Vector3 } from "three";
import { ground } from "./valley";
import { trail } from "./route";

export interface Foot {
  point: Vector3;
  yaw: number;
  pitch: number;
}
export interface Gait {
  stride: number;
  feet: Foot[];
  lean: number;
}
export function gait(): Gait {
  return {
    stride: 0,
    feet: [-1, 1].map(() => ({ point: new Vector3(), yaw: 0, pitch: 0 })),
    lean: 0,
  };
}
const cycle = Math.PI * 2;
const delta = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// A contact is sampled once per step, in world coordinates. During stance
// the boot stays planted even while the hips change heading on a curve.
export function patrol(side: number, base: Group) {
  const centre = side < 0 ? 29.55 : 33.75;
  const radius = side < 0 ? 1.36 : 1.59;
  const rate = side < 0 ? 0.68 : 0.59;
  function position(a: number) {
    const d = centre + radius * Math.cos(a);
    const offset = side < 0 ? 1.14 + 0.43 * Math.sin(a) : 0.88 + 0.28 * Math.sin(a);
    return { x: trail(d) + side * offset, d };
  }
  function heading(a: number) {
    const f = position(a + 0.14),
      b = position(a - 0.14);
    return Math.atan2(f.x - b.x, b.d - f.d);
  }
  // Shorten steps on tight turns. The integer count makes the gait
  // continuous as the patrol completes its circuit.
  const steps = side < 0 ? 8 : 9;
  const weight = [0];
  for (let i = 1; i <= 256; i++) {
    const a = (cycle * i) / 256,
      b = (cycle * (i - 1)) / 256,
      p = position(a),
      q = position(b);
    weight.push(
      weight[i - 1]! +
        Math.hypot(p.x - q.x, p.d - q.d) +
        0.28 * Math.abs(delta(heading(b), heading(a))),
    );
  }
  function angle(phase: number) {
    const dist = (MathUtils.euclideanModulo(phase, steps) / steps) * weight[256]!;
    const i = Math.min(255, weight.findIndex((x) => x > dist) - 1);
    return ((i + (dist - weight[i]!) / (weight[i + 1]! - weight[i]!)) * cycle) / 256;
  }
  function contact(phase: number, leg: number) {
    const a = angle(phase),
      h = heading(a),
      p = position(a);
    const x = p.x + Math.cos(h) * leg * 0.092;
    const d = p.d + Math.sin(h) * leg * 0.092;
    return { x, d, y: ground(x, d), h };
  }
  const landings = [-1, 1].map((leg, i) =>
    Array.from({ length: steps }, (_, j) => contact(j + i * 0.5 + 0.285, leg * -side)),
  );
  const pose = gait();
  return (time: number) => {
    const a = (time * rate + (side < 0 ? 0.4 : 1.8)) % cycle;
    const pos = position(a),
      yaw = heading(a);
    const index = (a * 256) / cycle,
      j = Math.min(255, Math.floor(index));
    const phase = (steps * MathUtils.lerp(weight[j]!, weight[j + 1]!, index - j)) / weight[256]!;
    base.position.set(pos.x, ground(pos.x, pos.d), -pos.d);
    base.rotation.y = yaw;
    pose.stride = phase * cycle;
    pose.lean = delta(yaw, heading(a + 0.31)) * -side;
    pose.feet.forEach((foot, i) => {
      const local = phase - i * 0.5,
        n = Math.floor(local),
        f = local - n;
      const contacts = landings[i]!;
      const from = contacts[MathUtils.euclideanModulo(n, steps)]!,
        to = contacts[(n + 1) % steps]!;
      const u = MathUtils.clamp((f - 0.57) / 0.43, 0, 1);
      const blend = u * u * (3 - 2 * u);
      const lift = Math.sin(Math.PI * u);
      const x = MathUtils.lerp(from.x, to.x, blend) - pos.x;
      const z = pos.d - MathUtils.lerp(from.d, to.d, blend);
      const y = MathUtils.lerp(from.y, to.y, blend) - base.position.y;
      foot.pitch = 0.38 * Math.sin(cycle * u) * lift;
      foot.yaw = -side * delta(yaw, from.h + delta(from.h, to.h) * blend);
      foot.point.set(
        -side * (Math.cos(yaw) * x - Math.sin(yaw) * z),
        0.12 + y + 0.108 * lift * lift,
        Math.sin(yaw) * x + Math.cos(yaw) * z,
      );
    });
    return pose;
  };
}

// Analytic two-link solution. Project the pole onto the plane normal to
// the reach vector, so knees point forward and elbows track down and out.
export function joint(start: Vector3, end: Vector3, pole: Vector3, a: number, b: number) {
  const axis = end.clone().sub(start);
  const reach = Math.max(0.001, axis.length());
  axis.divideScalar(reach);
  const along = (a * a - b * b + reach * reach) / (2 * reach);
  const height = Math.sqrt(Math.max(0, a * a - along * along));
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  return pole.multiplyScalar(height).addScaledVector(axis, along).add(start);
}
const down = new Vector3(0, -1, 0);
export function span(group: Object3D, start: Vector3, end: Vector3, length: number) {
  group.position.copy(start);
  const dir = end.clone().sub(start);
  group.scale.y = dir.length() / length;
  group.quaternion.setFromUnitVectors(down, dir.normalize());
}
