/** A fictional access road to the northern portfolio district, on the existing map relief. */
import {
  makeDrivableRoad,
  ROAD_SURFACE_LIFT,
  ROAD_OUTER_HALF,
} from "./drivable-road";
import { limitGrade, type Triangle } from "./pavement-clearance";
import { pathAt, pathPoints } from "./stops";
type XZ = [number, number];
type V = [number, number, number];
type Grade = (x: number, z: number) => number;
type Quad = (a: V, b: V, c: V, d: V, paint: string) => void;
export const DISTRICT_JUNCTION_U = 0.068;
export const DISTRICT_TERMINAL_U = 0.956;
const junction = pathAt(DISTRICT_JUNCTION_U);
// A real-radius exit flare: tangent to the westbound lane before it diverges.
const exitRadius = 2.6,
  exitSweep = 2.38;
const exitAngle = junction.angle + exitSweep;
const onExit = (k: number): XZ => {
  const a = junction.angle + k * exitSweep;
  return [
    junction.x + exitRadius * (Math.sin(a) - Math.sin(junction.angle)),
    junction.z + exitRadius * (Math.cos(junction.angle) - Math.cos(a)),
  ];
};
const arcCount = Math.ceil((exitRadius * exitSweep) / 0.16);
const exit = Array.from({ length: arcCount }, (_, i) => onExit(i / arcCount));
const anchors: readonly XZ[] = [
  onExit(1),
  [6.52, -14.91],
  [6.02, -21.5],
  [7.05, -27.91],
];
const tangents: readonly XZ[] = [
  [Math.cos(exitAngle) * 5.1, Math.sin(exitAngle) * 5.1],
  [-0.33, -5.25],
  [0.66, -4.35],
  [0, -3.54],
];
function hermite(a: XZ, b: XZ, ma: XZ, mb: XZ, t: number): XZ {
  const u = t * t * (3 - 2 * t),
    va = t * (1 - t) ** 2,
    vb = t * t * (t - 1);
  return [
    a[0] * (1 - u) + b[0] * u + ma[0] * va + mb[0] * vb,
    a[1] * (1 - u) + b[1] * u + ma[1] * va + mb[1] * vb,
  ];
}
export const districtSpurCenterline: XZ[] = exit.concat(
  anchors.slice(1).flatMap((b, k) => {
    const a = anchors[k]!,
      sa = tangents[k]!,
      sb = tangents[k + 1]!;
    const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.22);
    return Array.from({ length: n }, (_, i) => hermite(a, b, sa, sb, i / n));
  }),
  [[7.05, -27.91]],
);
const access = makeDrivableRoad(districtSpurCenterline);
type MainDeck = (x: number, z: number) => number | undefined;
type Probe = { x: number; z: number; d: number; at: number };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
};
const norm = (x: number, z: number) => Math.hypot(x, z);

function nearest(path: readonly XZ[], x: number, z: number): Probe {
  let at = 0,
    q: Probe = { x: path[0]![0], z: path[0]![1], at: 0, d: Infinity };
  for (let k = 1; k < path.length; k++) {
    const [ax, az] = path[k - 1]!,
      [bx, bz] = path[k]!,
      vx = bx - ax,
      vz = bz - az,
      len = norm(vx, vz);
    const t = clamp(((x - ax) * vx + (z - az) * vz) / (len * len || 1)),
      ux = ax + vx * t,
      uz = az + vz * t;
    const d = (x - ux) ** 2 + (z - uz) ** 2;
    if (d < q.d) q = { x: ux, z: uz, at: at + t * len, d };
    at += len;
  }
  q.d = Math.sqrt(q.d);
  return q;
}
const borderPaint = new Set([
  "dfdac4",
  "60645d",
  "998d76",
  "a4977d",
  "9e9279",
  "a0947c",
  "a39880",
]);

/** Ground-cover safety: clear tree canopies, rocks, and sign posts from the paved corridor. */
export function districtCorridorContains(
  x: number,
  z: number,
  clearance = 1.88,
) {
  return (
    x >= 3 &&
    x <= 15 &&
    z >= -30.5 &&
    z <= -3 &&
    nearest(districtSpurCenterline, x, z).d < clearance
  );
}
/** Remove only the westbound shoulder stripe across the actual right-hand exit. */
export function districtJunctionPaint(paint: string, a: V, b: V, c: V, d: V) {
  if (!borderPaint.has(paint)) return paint;
  const x = (a[0] + b[0] + c[0] + d[0]) * 0.25,
    z = (a[2] + b[2] + c[2] + d[2]) * 0.25;
  if (norm(x - junction.x, z - junction.z) > 5.2) return paint;
  const cross =
    -(x - junction.x) * Math.sin(junction.angle) +
    (z - junction.z) * Math.cos(junction.angle);
  if (cross < 0.21) return paint;
  const q = nearest(districtSpurCenterline, x, z);
  return q.at > 0.76 && q.at < 4.68 && q.d < 0.98 ? "555b59" : paint;
}

/**
 * One gentle profile under the whole curved roadway. The sparse center survey
 * averages the shoulders, smooths bumps, and limits the terrain-support slope
 * before the precise terrain-triangle clearance step.
 */
function gradedFloor(
  floor: Grade,
): (x: number, z: number, probe?: Probe) => number {
  const n = Math.ceil(access.length / 0.47),
    len = access.length;
  const centers = Array.from({ length: n + 1 }, (_, i) =>
    access.vehicleAt(i / n, false, 0),
  );
  const raw = centers.map(({ x, z, angle }) => {
    const sx = Math.sin(angle) * 0.65,
      sz = -Math.cos(angle) * 0.65;
    return (
      (floor(x - sx, z - sz) + 2 * floor(x, z) + floor(x + sx, z + sz)) * 0.25
    );
  });
  const heights = Float64Array.from(raw, (h, i) => {
    const s = (at: number) => raw[Math.max(0, Math.min(n, at))]!;
    return (h * 6 + (s(i - 1) + s(i + 1)) * 4 + s(i - 2) + s(i + 2)) / 16;
  });
  limitGrade(
    heights,
    centers.map((_, i) => (i * len) / n),
    0.16,
  );
  return (x, z, p = nearest(districtSpurCenterline, x, z)) => {
    const at = Math.min(n, Math.max(0, (p.at * n) / len)),
      i = Math.min(n - 1, Math.floor(at));
    const t = at - i,
      last = heights[i]!,
      after = heights[i + 1]!;
    const slopeA = (after - heights[Math.max(0, i - 1)]!) * 0.5;
    const slopeB = (heights[Math.min(n, i + 2)]! - last) * 0.5;
    const h =
      last +
      (after - last) * smooth(t) +
      slopeA * t * (1 - t) ** 2 +
      slopeB * t * t * (t - 1);
    const entry = smooth((p.at - 0.26) / 1.7);
    // Approximately 2% crossfall from crown to shoulder, only beyond the join.
    return mix(floor(x, z), h - 0.023 * Math.min(ROAD_OUTER_HALF, p.d), entry);
  };
}

/** Clip the spur polygon against the sampled main deck at the shared junction rim. */
function clearOfMain(points: V[], main: MainDeck) {
  const inside = (p: V) => main(p[0], p[2]) !== undefined;
  const output: V[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[(i + points.length - 1) % points.length]!,
      b = points[i]!;
    const ina = inside(a),
      inb = inside(b);
    if (ina !== inb) {
      let lo = 0,
        hi = 1;
      for (let step = 0; step < 9; step++) {
        const t = (lo + hi) * 0.5;
        if (
          inside([
            mix(a[0], b[0], t),
            mix(a[1], b[1], t),
            mix(a[2], b[2], t),
          ]) === ina
        )
          lo = t;
        else hi = t;
      }
      const t = (lo + hi) * 0.5,
        insideT = ina ? lo : hi;
      const contact = main(mix(a[0], b[0], insideT), mix(a[2], b[2], insideT));
      output.push([
        mix(a[0], b[0], t),
        contact === undefined ? mix(a[1], b[1], t) : contact + 0.0022,
        mix(a[2], b[2], t),
      ]);
    }
    if (!inb) output.push(b);
  }
  return output;
}
/** Only the junction needs to cut against a curved, non-convex neighboring road. */
function emitOutside(
  tri: [V, V, V],
  main: MainDeck,
  quad: Quad,
  paint: string,
  depth = 0,
): void {
  const [a, b, c] = tri,
    mid = (p: V, q: V): V => [
      (p[0] + q[0]) * 0.5,
      (p[1] + q[1]) * 0.5,
      (p[2] + q[2]) * 0.5,
    ];
  const ab = mid(a, b),
    bc = mid(b, c),
    ca = mid(c, a),
    center: V = [
      (a[0] + b[0] + c[0]) / 3,
      (a[1] + b[1] + c[1]) / 3,
      (a[2] + b[2] + c[2]) / 3,
    ];
  const n = [a, b, c, ab, bc, ca, center].filter(
    (p) => main(p[0], p[2]) !== undefined,
  ).length;
  if (n === 7) return;
  if (n === 0) {
    quad(a, b, c, c, paint);
    return;
  }
  if (depth < 2) {
    for (const part of [
      [a, ab, ca],
      [ab, b, bc],
      [ca, bc, c],
      [ab, bc, ca],
    ] as [V, V, V][])
      emitOutside(part, main, quad, paint, depth + 1);
  } else {
    const p = clearOfMain(tri, main),
      a = p[0]!;
    for (let i = 1; i + 1 < p.length; i++) {
      const b = p[i]!,
        c = p[i + 1]!;
      if (
        main((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3) === undefined
      )
        quad(a, b, c, c, paint);
    }
  }
}
/** Rounded arrival apron beyond the car stop, meeting the existing pedestrian spine. */
function emitArrival(
  floor: Grade,
  quad: Quad,
  clearance?: (face: Triangle) => number,
) {
  const p = access.rows.at(-1)!;
  const f = access.vehicleAt(1, false, 0),
    waterline = 1.02;
  const tx = Math.cos(f.angle),
    tz = Math.sin(f.angle),
    nx = -tz,
    nz = tx;
  const n = 9;
  const bands = [-1, -0.87, -0.47, 0, 0.47, 0.87, 1] as const;
  const capCenter: XZ = [p.x + tx * waterline, p.z + tz * waterline];
  const capTop =
    (floor(...capCenter) + floor(p.x, p.z)) * 0.5 + ROAD_SURFACE_LIFT;
  const strips = Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n,
      width =
        ROAD_OUTER_HALF * Math.sqrt(Math.max(0.0008, 1 - u * u)) +
        0.19 * Math.sin(u * Math.PI);
    return bands.map((b): V => {
      const x = p.x + tx * waterline * u + nx * width * b,
        z = p.z + tz * waterline * u + nz * width * b;
      const y =
        access.deckAt(
          1,
          p.x + p.nx * ROAD_OUTER_HALF * b,
          p.z + p.nz * ROAD_OUTER_HALF * b,
        ) ?? floor(p.x, p.z) + ROAD_SURFACE_LIFT;
      const base = Math.max(
        floor(x, z) + 0.044,
        capTop - (Math.abs(b) > 0.9 ? 0.039 : 0.001),
      );
      return [x, mix(y, base, smooth(u)), z];
    });
  });
  for (let i = 1; i < strips.length; i++) {
    if (!clearance) break;
    const a = strips[i - 1]!,
      b = strips[i]!;
    let lift = 0;
    for (let j = 1; j < a.length; j++)
      lift = Math.max(
        lift,
        clearance([a[j - 1]!, a[j]!, b[j]!]),
        clearance([a[j - 1]!, b[j]!, b[j - 1]!]),
      );
    if (lift > 0) for (const p of b) p[1] += lift;
  }
  for (let i = 1; i < strips.length; i++) {
    const a = strips[i - 1]!,
      b = strips[i]!;
    for (let j = 1; j < a.length; j++)
      quad(
        a[j - 1]!,
        a[j]!,
        b[j]!,
        b[j - 1]!,
        j === 1 || j === a.length - 1 ? "9e9279" : "575c5b",
      );
  }
}
export const districtSpur = {
  length: access.length,
  rows: access.rows,
  vehicleAt: access.vehicleAt,
  deckAt: access.deckAt,
  emit(
    floor: Grade,
    quad: Quad,
    pavementLift?: (face: Triangle) => number,
    main?: MainDeck,
  ) {
    const profile = gradedFloor(floor);
    const joinFloor = (x: number, z: number) => {
      const p = nearest(districtSpurCenterline, x, z);
      const h = profile(x, z, p);
      if (!main || p.at > 4.4) return h;
      const exact = main(x, z);
      if (exact !== undefined) return exact - ROAD_SURFACE_LIFT;
      return h;
    };
    access.emit(
      joinFloor,
      (a, b, c, d, color) => {
        const at = nearest(
          districtSpurCenterline,
          (a[0] + b[0] + c[0] + d[0]) * 0.25,
          (a[2] + b[2] + c[2] + d[2]) * 0.25,
        ).at;
        // Leave a softly marked merge and an unstriped arrival apron at the local path spine.
        const paint =
          (at < 3.37 || at > access.length - 1.43) &&
          (color === "d6b666" || color === "dfdac4")
            ? "575c5b"
            : color;
        if (!main || at > 4.4) {
          quad(a, b, c, d, paint);
          return;
        }
        // Keep the same split as the physical deck, avoiding z-fighting where the asphalt meshes join.
        // Short feather overlap at the shoulder is farther below hub height than the driveway.
        emitOutside([a, b, c], main, quad, paint);
        emitOutside([a, c, d], main, quad, paint);
      },
      pavementLift,
    );
    emitArrival(floor, quad, pavementLift);
  },
};
export const DISTRICT_PAVEMENT_HEIGHT = ROAD_SURFACE_LIFT;
