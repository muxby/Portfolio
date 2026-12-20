import { limitGrade, type Triangle } from "./pavement-clearance";

/** Terrain-draped, two-lane road on the existing illustrative westbound route. */
type XZ = readonly [number, number];
type XYZ = [number, number, number];
type Floor = (x: number, z: number) => number;
export type RoadQuad = (a: XYZ, b: XYZ, c: XYZ, d: XYZ, color: string) => void;
export const ROAD_EDGE = 1.02;
export const ROAD_OUTER_HALF = 1.17;
export const ROAD_SURFACE_LIFT = 0.12;
/** Car wheels land on the road instead of rendering into its top. */
export const ROAD_WHEEL_CONTACT = 0.007;
export const ROAD_LANE_CENTER = 0.49;
/** Keeps each road vehicle's whole width inside its lane, with marked road edges. */
export const ROAD_VEHICLE_MAX_SCALE = 0.86;
export const ROAD_SLOPE_SUPPORT = 0.66;
const DASH_PERIOD = 0.84;
const DASH_LENGTH = 0.45;
const SAMPLE_GAP = 0.16;
const offsets = [
  -ROAD_OUTER_HALF,
  -ROAD_EDGE,
  -0.944,
  -0.919,
  -0.42,
  -0.016,
  0.016,
  0.42,
  0.919,
  0.944,
  ROAD_EDGE,
  ROAD_OUTER_HALF,
] as const;

type Row = { x: number; z: number; nx: number; nz: number; at: number };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const unit = (a: number, b: number): XZ => {
  const len = Math.hypot(a, b) || 1;
  return [a / len, b / len];
};

/** Fit the car to the road at both axles and the left/right track. */
export function wheelPlane(
  x: number,
  z: number,
  angle: number,
  scale: number,
  yAt: Floor,
  localBottom: number,
  axle = ROAD_SLOPE_SUPPORT,
  halfTrack = 0.405,
  axleCenter = 0,
) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const reach = axle * scale,
    track = halfTrack * scale,
    shift = axleCenter * scale;
  const ground = (i: number, j: number) =>
    yAt(x + (i + shift) * c - j * s, z + (i + shift) * s + j * c);
  const fl = ground(reach, -track),
    fr = ground(reach, track);
  const rl = ground(-reach, -track),
    rr = ground(-reach, track);
  const mean = (fl + fr + rl + rr) * 0.25;
  const dx = (fl + fr - rl - rr) / (4 * reach),
    dz = (fr + rr - fl - rl) / (4 * track);
  // Exactly fits planar sections and preserves tire clearance over the small non-planar remainder.
  const residual = Math.max(
    fl - mean - dx * reach + dz * track,
    fr - mean - dx * reach - dz * track,
    rl - mean + dx * reach + dz * track,
    rr - mean + dx * reach - dz * track,
  );
  return {
    y: mean + residual - dx * shift - localBottom * scale + ROAD_WHEEL_CONTACT,
    pitch: Math.atan(dx),
    roll: Math.atan(dz),
  };
}

export function makeDrivableRoad(path: readonly XZ[]) {
  const knots = path.filter(
    (p, i) =>
      !i || Math.hypot(p[0] - path[i - 1]![0], p[1] - path[i - 1]![1]) > 1e-6,
  );
  let length = 0;
  const source = knots.map(([x, z], i): Row => {
    const prev = knots[Math.max(0, i - 1)]!;
    const next = knots[Math.min(knots.length - 1, i + 1)]!;
    const before = i
      ? unit(prev[1] - z, x - prev[0])
      : unit(z - next[1], next[0] - x);
    const after =
      i + 1 < knots.length ? unit(z - next[1], next[0] - x) : before;
    const [ax, az] = unit(before[0] + after[0], before[1] + after[1]);
    const miter = 1 / Math.max(0.76, ax * after[0] + az * after[1]);
    length += Math.hypot(x - prev[0], z - prev[1]);
    return { x, z, nx: ax * miter, nz: az * miter, at: length };
  });
  // Neighboring miters can cross inside a tight S-bend. Taper cross-sections
  // only where that would happen, without moving the centerline or its distances.
  for (let pass = 0; pass < 6; pass++)
    for (let i = 1; i < source.length; i++) {
      const a = source[i - 1]!,
        b = source[i]!,
        dx = b.x - a.x,
        dz = b.z - a.z;
      const advance =
        Math.abs((b.nx - a.nx) * dx + (b.nz - a.nz) * dz) * ROAD_OUTER_HALF;
      const budget = 0.94 * (dx * dx + dz * dz);
      if (advance > budget) {
        const t = budget / advance;
        a.nx *= t;
        a.nz *= t;
        b.nx *= t;
        b.nz *= t;
      }
    }
  function polylineRow(at: number): Row {
    at = Math.min(length, Math.max(0, at));
    let lo = 0,
      hi = source.length - 1;
    while (hi - lo > 1) {
      const mid = (hi + lo) >>> 1;
      if (source[mid]!.at > at) hi = mid;
      else lo = mid;
    }
    const a = source[lo] ?? { x: 0, z: 0, nx: 0, nz: 1, at: 0 },
      b = source[hi] ?? a;
    const t = (at - a.at) / (b.at - a.at || 1);
    return {
      x: mix(a.x, b.x, t),
      z: mix(a.z, b.z, t),
      nx: mix(a.nx, b.nx, t),
      nz: mix(a.nz, b.nz, t),
      at,
    };
  }
  // A short quadratic fillet softens sawtooth turns while keeping the original
  // mileposts, cut points, and total chainage. The maximum center deflection is
  // smaller than a tire; the car samples these exact same filleted sections.
  const fillets = source.slice(1, -1).flatMap((p, i) => {
    const a = source[i]!,
      b = source[i + 2]!;
    const first = p.at - a.at,
      last = b.at - p.at;
    const [ux, uz] = unit(p.x - a.x, p.z - a.z),
      [vx, vz] = unit(b.x - p.x, b.z - p.z);
    const turn = Math.hypot(ux - vx, uz - vz);
    if (turn < 0.21) return [];
    const span = Math.min(0.38, first * 0.29, last * 0.29, 0.32 / turn);
    return [{ a: polylineRow(p.at - span), p, b: polylineRow(p.at + span) }];
  });
  function row(at: number): Row {
    const curve = fillets.find((f) => at > f.a.at && at < f.b.at);
    if (!curve) return polylineRow(at);
    const { a, p, b } = curve,
      t = (at - a.at) / (b.at - a.at);
    const lerp = (x: number, y: number, z: number) =>
      mix(mix(x, y, t), mix(y, z, t), t);
    return {
      x: lerp(a.x, p.x, b.x),
      z: lerp(a.z, p.z, b.z),
      nx: lerp(a.nx, p.nx, b.nx),
      nz: lerp(a.nz, p.nz, b.nz),
      at,
    };
  }
  const rawCuts = source
    .map((p) => p.at)
    .concat(fillets.flatMap((f) => [f.a.at, f.b.at]));
  for (let i = SAMPLE_GAP; i < length; i += SAMPLE_GAP) rawCuts.push(i);
  for (let i = 0; i < length; i += DASH_PERIOD) {
    rawCuts.push(i);
    if (i + DASH_LENGTH < length) rawCuts.push(i + DASH_LENGTH);
  }
  const cuts = rawCuts
    .sort((a, b) => a - b)
    .filter((at, i, arr) => !i || at - arr[i - 1]! > 1e-6);
  const rows = cuts.map(row);
  const cross = (p: Row, offset: number): [number, number] => [
    p.x + p.nx * offset,
    p.z + p.nz * offset,
  ];
  const pick = (num: number, visual: readonly string[]) =>
    visual[
      Math.floor(
        Math.abs(Math.sin(num * 14.783 + 10.72) * 2458.154) % visual.length,
      )
    ]!;
  const grain = (at: number, side: number) =>
    pick(Math.floor(at / 0.87) + side * 171.27, [
      "535959",
      "555b5a",
      "535857",
      "565b59",
      "575c5a",
      "575b59",
    ]);
  const gravel = (at: number, side: number) =>
    pick(Math.floor(at / 0.94) + side * 65.1, [
      "998d76",
      "a4977d",
      "9e9279",
      "a0947c",
      "a39880",
    ]);
  let section: XYZ[][] = [];
  function emit(
    floor: Floor,
    quad: RoadQuad,
    lift?: (face: Triangle) => number,
  ) {
    section = rows.map((p) =>
      offsets.map((s, i): XYZ => {
        const [x, z] = cross(p, s);
        // Shoulder feathers to its exterior while the top stays one continuous surface.
        return [
          x,
          floor(x, z) +
            (i === 0 || i === offsets.length - 1 ? 0.039 : ROAD_SURFACE_LIFT),
          z,
        ];
      }),
    );
    if (lift) {
      const stride = offsets.length,
        moves = new Float64Array(section.length);
      for (let i = 1; i < section.length; i++) {
        const a = section[i - 1]!,
          b = section[i]!;
        for (let j = 1; j < stride; j++) {
          const need = Math.max(
            lift([a[j - 1]!, a[j]!, b[j]!]),
            lift([a[j - 1]!, b[j]!, b[j - 1]!]),
          );
          moves[i - 1] = Math.max(moves[i - 1]!, need);
          moves[i] = Math.max(moves[i]!, need);
        }
      }
      // Smooth the extra grade on both approaches. The envelope only raises
      // rows: already safe low points cannot open up another terrain seam.
      limitGrade(
        moves,
        rows.map((p) => p.at),
        0.17,
      );
      section.forEach((row, i) => row.forEach((v) => (v[1] += moves[i]!)));
    }
    for (let i = 1; i < rows.length; i++) {
      const a = section[i - 1]!,
        b = section[i]!;
      const at = (rows[i - 1]!.at + rows[i]!.at) * 0.5;
      const dash = at % DASH_PERIOD < DASH_LENGTH;
      for (let j = 1; j < offsets.length; j++) {
        let color: string;
        if (j === 1 || j === 11) color = gravel(at, j === 1 ? -1 : 1);
        else if (j === 3 || j === 9) color = "dfdac4";
        else if (j === 6 && dash) color = "d6b666";
        else if (j === 2 || j === 10) color = "60645d";
        else if (j === 4 || j === 8) color = grain(at, j === 4 ? -1 : 1);
        else color = "575c5b";
        quad(a[j - 1]!, a[j]!, b[j]!, b[j - 1]!, color);
      }
    }
  }
  function vehicleAt(
    u: number,
    reverse: boolean,
    lane: number = ROAD_LANE_CENTER,
  ) {
    const d = Math.min(1, Math.max(0, u)) * length,
      side = (reverse ? -1 : 1) * lane;
    const [x, z] = cross(row(d), side);
    // A short look-ahead rounds steering only. Progress is the existing route distance.
    const [ax, az] = cross(row(d - 0.35), side),
      [bx, bz] = cross(row(d + 0.35), side);
    return {
      x,
      z,
      angle: Math.atan2(bz - az, bx - ax) + (reverse ? Math.PI : 0),
    };
  }
  // Exact height under the footprint using the same triangle split as the drawn quads.
  // Nearby road rows only: the query always refers to an on-road vehicle's current u.
  function deckAt(u: number, x: number, z: number): number | undefined {
    const s = u * length;
    let low = 0,
      high = rows.length - 1;
    while (high - low > 1) {
      const j = (high + low) >>> 1;
      if (rows[j]!.at > s) high = j;
      else low = j;
    }
    let lo = low,
      hi = high;
    while (lo > 0 && s - rows[lo]!.at < 2.8) lo--;
    while (hi < rows.length - 1 && rows[hi]!.at - s < 2.8) hi++;
    const sample = (a: XYZ, b: XYZ, c: XYZ): number | undefined => {
      const ux = b[0] - a[0],
        uz = b[2] - a[2],
        vx = c[0] - a[0],
        vz = c[2] - a[2];
      const dx = x - a[0],
        dz = z - a[2],
        cross = ux * vz - uz * vx;
      if (Math.abs(cross) < 1e-10) return undefined;
      const w = (dx * vz - dz * vx) / cross,
        h = (ux * dz - uz * dx) / cross;
      if (w >= -1e-6 && h >= -1e-6 && w + h <= 1.000001)
        return a[1] + w * (b[1] - a[1]) + h * (c[1] - a[1]);
      return undefined;
    };
    for (let n = lo + 1; n <= hi; n++) {
      const a = section[n - 1],
        b = section[n];
      if (!a || !b) continue;
      // Ignore most rows quickly without assuming road orientation.
      const dx = x - rows[n]!.x,
        dz = z - rows[n]!.z;
      if (dx * dx + dz * dz > 3.2) continue;
      for (let j = 1; j < a.length; j++) {
        const y =
          sample(a[j - 1]!, a[j]!, b[j]!) ??
          sample(a[j - 1]!, b[j]!, b[j - 1]!);
        if (y !== undefined) return y;
      }
    }
    return undefined;
  }
  return { length, rows, emit, vehicleAt, deckAt };
}
