/** Three tangent steering arcs, with a full stop at each gear change. */
export type TurnPose = { x: number; z: number; angle: number };
export type Turnaround = {
  duration: number;
  length: number;
  at: (fraction: number) => TurnPose;
};
const tau = Math.PI * 2;
export function planTurnaround(
  from: TurnPose,
  to: TurnPose,
  fits: (pose: TurnPose) => boolean = () => true,
): Turnaround | null {
  const c = Math.cos(from.angle),
    s = Math.sin(from.angle),
    dx = to.x - from.x,
    dz = to.z - from.z;
  const along = dx * c + dz * s,
    lateral = dz * c - dx * s,
    side = lateral < 0 ? -1 : 1,
    across = Math.abs(lateral);
  const goal = (((side * (to.angle - from.angle)) % tau) + tau) % tau;
  if (Math.abs(goal - Math.PI) > 0.82 || across < 0.12) return null;
  const sin = Math.sin,
    cos = Math.cos;
  const radii = [
    [0.83, 0.83],
    [0.74, 0.65],
    [0.69, 0.53],
    [0.62, 0.47],
    [0.57, 0.39],
    [0.52, 0.34],
    [0.48, 0.33],
    [0.43, 0.47],
    [0.98, 0.44],
    [1.15, 0.38],
    [1.38, 0.31],
    [1.63, 0.24],
    [1.86, 0.22],
    [2.05, 0.22],
    [2.25, 0.22],
    [2.48, 0.22],
  ] as const;
  for (const [outer, inner] of radii)
    for (const firstGear of [1, -1]) {
      const r = outer * firstGear,
        m = inner * firstGear;
      // F(theta)=integral of (cos,sin), endpoint r*F(goal)+(r+m)*(F(a)-F(b)).
      const tx = (along - r * sin(goal)) / (r + m),
        tz = (across - r * (1 - cos(goal))) / (r + m);
      const separation = Math.hypot(tx, tz) * 0.5;
      if (separation > 0.99 || separation < 0.018) continue;
      const middle = Math.atan2(-tz, -tx),
        half = Math.asin(separation),
        a = middle - half,
        b = middle + half;
      if (a < 0.025 || goal - b < 0.025) continue;
      const headings = [0, a, b, goal] as const;
      const distances = [
        outer * a,
        inner * (b - a),
        outer * (goal - b),
      ] as const;
      const length = distances[0] + distances[1] + distances[2],
        duration = 2020 + length * 285;
      const legTime = (d: number) => 260 + ((duration - 780) * d) / length;
      const times = [
        0,
        legTime(distances[0]),
        duration - legTime(distances[2]),
        duration,
      ] as const;
      const at = (fraction: number): TurnPose => {
        if (fraction <= 0) return from;
        if (fraction >= 1) return to;
        const ms = fraction * duration,
          i = ms < times[1] ? 0 : ms < times[2] ? 1 : 2;
        const part = (ms - times[i]!) / (times[i + 1]! - times[i]!);
        const eased = part * part * (3 - 2 * part);
        const theta = headings[i]! + (headings[i + 1]! - headings[i]!) * eased;
        const end = i === 0 ? 0 : i === 1 ? a : b;
        const x0 =
          i === 0
            ? 0
            : i === 1
              ? r * sin(a)
              : r * sin(a) - m * (sin(b) - sin(a));
        const z0 =
          i === 0
            ? 0
            : i === 1
              ? r * (1 - cos(a))
              : r * (1 - cos(a)) - m * (cos(a) - cos(b));
        const gear = i === 1 ? -m : r;
        const x = x0 + gear * (sin(theta) - sin(end)),
          z = (z0 + gear * (cos(end) - cos(theta))) * side;
        return {
          x: from.x + c * x - s * z,
          z: from.z + s * x + c * z,
          angle: from.angle + side * theta,
        };
      };
      let safe = true;
      for (let i = 0; i <= 80 && safe; i++) safe = fits(at(i / 80));
      if (safe) return { duration, length, at };
    }
  return null;
}
/** Ground support for the axle/bounding footprint (dimensions already scaled). */
export function fitsTurnDeck(
  pose: TurnPose,
  halfLength: number,
  halfWidth: number,
  deck: (x: number, z: number) => number | undefined,
) {
  const c = Math.cos(pose.angle),
    s = Math.sin(pose.angle);
  for (const a of [-halfLength, 0, halfLength])
    for (const b of [-halfWidth, 0, halfWidth])
      if (deck(pose.x + c * a - s * b, pose.z + s * a + c * b) === undefined)
        return false;
  return true;
}

type RoadTurnTrack = {
  length: number;
  vehicleAt(u: number, reverse: boolean, lane: number): TurnPose;
};

/** Tight shoulders can require rolling to the nearest safe bay before turning. */
export function planRoadTurnaround(
  track: RoadTurnTrack,
  u: number,
  from: TurnPose,
  to: TurnPose,
  reverse: boolean,
  lane: number,
  fitsAt: (parameter: number) => (pose: TurnPose) => boolean,
): Turnaround | null {
  const exact = planTurnaround(from, to, fitsAt(u));
  if (exact) return exact;
  const smooth = (t: number) => t * t * (3 - 2 * t);
  for (const distance of [0.0025, 0.005, 0.008, 0.012, 0.016, 0.021, 0.03]) {
    for (const sign of [reverse ? 1 : -1, reverse ? -1 : 1]) {
      const bay = u + sign * distance;
      if (bay < 0.012 || bay > 0.985) continue;
      const before = track.vehicleAt(bay, !reverse, lane);
      const after = track.vehicleAt(bay, reverse, lane);
      const turn = planTurnaround(before, after, fitsAt(bay));
      if (!turn) continue;
      const travel = Math.abs(bay - u) * track.length;
      const slipMs = Math.max(280, travel * 510);
      const valid = (back: boolean) =>
        Array.from({ length: 13 }, (_, i) => i / 12).every((t) => {
          const at = u + (bay - u) * t;
          return fitsAt(at)(track.vehicleAt(at, back, lane));
        });
      if (!valid(reverse) || !valid(!reverse)) continue;
      const duration = slipMs * 2 + turn.duration;
      return {
        length: turn.length + 2 * travel,
        duration,
        at(fraction) {
          if (fraction <= 0) return from;
          if (fraction >= 1) return to;
          const time = fraction * duration;
          if (time < slipMs)
            return track.vehicleAt(
              u + (bay - u) * smooth(time / slipMs),
              !reverse,
              lane,
            );
          if (time > slipMs + turn.duration)
            return track.vehicleAt(
              bay +
                (u - bay) * smooth((time - slipMs - turn.duration) / slipMs),
              reverse,
              lane,
            );
          return turn.at((time - slipMs) / turn.duration);
        },
      };
    }
  }
  return null;
}
