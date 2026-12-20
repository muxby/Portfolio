/**
 * Source cartography coordinates are retained for terrain UVs and sculpt baking.
 * The visitor, camera, and car travel live in a separated larger metric space.
 */
export const WORLD_SCALE = 4;
import { UV_BOARD } from "./continental-terrain";
export { UV_BOARD } from "./continental-terrain";
export const NEAR_W = 0.27;
export const DEPTH_COEFFICIENT = 0.0072;
const BOARD_MARGIN = 1.18;
const MIN_ZOOM = 0.58;
export const MAX_ZOOM = 12.5;
export const BROWSE_ZOOM_LIMIT = 6;
const DRIVE_SPEED = 8.6; // Stable physical world units per second.
const ACCEL_EDGE = 0.14;
const radians = Math.PI / 180;

export type CameraPose = {
  x: number;
  z: number;
  scale: number;
  yaw: number;
  pitch: number;
};
export type Frame = {
  width: number;
  height: number;
  factor: number;
  depthCoefficient?: number;
};
export type MapPoint = [number, number];
const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(v, max));

/** Frame the start and first leg; the separate Full map control fits the entire country. */
export function firstLegCamera(waypoint: MapPoint, f: Frame): CameraPose {
  const phone = f.width < 650;
  return constrainMap(
    {
      x: (waypoint[0] - (phone ? 3.65 : 5.8)) * WORLD_SCALE,
      z: (waypoint[1] + (phone ? 4.25 : 5.35)) * WORLD_SCALE,
      scale: phone ? 1.52 : 1.61,
      yaw: -0.155,
      pitch: 0.735,
    },
    f,
  );
}
/**
 * Full map is north-up on wide screens. A portrait map turns the long route
 * down the viewport, leaving the real terrain rectangle zoom floor in place.
 */
export function fullMapCamera(path: readonly MapPoint[], f: Frame): CameraPose {
  const borderX = f.width < 650 ? 45 : 54,
    top = f.width < 650 ? 106 : 101,
    bottom = f.height - (f.width < 650 ? 104 : 76);
  const expectedY = (top + bottom) * 0.5;
  const rect = (c: CameraPose) => {
    const pts = path.map(([x, z]) => mapProject(c, f, x, 1.12, z));
    return {
      l: Math.min(...pts.map((p) => p[0])),
      r: Math.max(...pts.map((p) => p[0])),
      t: Math.min(...pts.map((p) => p[1])),
      b: Math.max(...pts.map((p) => p[1])),
    };
  };
  const safe = (b: ReturnType<typeof rect>) =>
    Math.max(0, borderX - b.l, b.r - (f.width - borderX)) +
    Math.max(0, top - b.t, b.b - bottom);
  const north = constrainMap(
    {
      x: -WORLD_SCALE,
      z: -WORLD_SCALE,
      scale: 0.88,
      pitch: 0.91,
      yaw: -0.055,
    },
    f,
  );
  const isPortrait = f.width < 650 && f.height > f.width * 1.12;
  if (!isPortrait && safe(rect(north)) === 0) return north;
  const start = path[0]!,
    end = path[path.length - 1]!;
  const midX = (start[0] + end[0]) * 0.5 * WORLD_SCALE,
    midZ = (start[1] + end[1]) * 0.5 * WORLD_SCALE;
  const segment = Math.atan2(end[1] - start[1], end[0] - start[0]);
  const heading = isPortrait ? Math.PI / 2 - segment : -0.055;
  const yaws = [
    heading,
    heading - 0.1,
    heading + 0.1,
    heading - 0.21,
    heading + 0.21,
    heading - 0.32,
    heading + 0.32,
    -0.055,
  ];
  let bestScore = Infinity,
    best = north;
  for (const pitch of [0.74, 0.82, 0.92, 1.03, 1.12])
    for (const yaw of yaws)
      for (const scale of [0.75, 0.81, 0.9, 0.99, 1.08]) {
        const c = constrainMap({ x: midX, z: midZ, scale, yaw, pitch }, f);
        let b = rect(c);
        const old = mapGroundAt(c, f, (b.l + b.r) * 0.5, (b.t + b.b) * 0.5);
        const aim = mapGroundAt(c, f, f.width * 0.5, expectedY);
        if (Number.isFinite(old[0]) && Number.isFinite(aim[0])) {
          c.x += old[0] - aim[0];
          c.z += old[1] - aim[1];
          constrainMap(c, f);
          b = rect(c);
        }
        const longSpan = isPortrait
          ? (b.b - b.t) / Math.max(1, bottom - top)
          : (b.r - b.l) / Math.max(1, f.width - borderX * 2);
        // Clipping always loses; keep a little breathing room for moved marker hit targets.
        const score =
          safe(b) * 20 +
          Math.abs(longSpan - 0.86) * 0.8 +
          Math.abs(yaw - heading) * 0.14 +
          Math.abs(pitch - 0.82) * 0.11;
        if (score < bestScore) {
          bestScore = score;
          best = c;
        }
      }
  return best;
}

export function routeWorldLength(path: readonly MapPoint[]) {
  return path.reduce(
    (sum, p, i) =>
      i
        ? sum +
          WORLD_SCALE *
            Math.hypot(p[0] - path[i - 1]![0], p[1] - path[i - 1]![1])
        : sum,
    0,
  );
}

export const driveSeconds = (total: number, distanceFraction: number) =>
  distanceFraction > 0
    ? Math.max(
        3.1,
        (total * distanceFraction) / (DRIVE_SPEED * (1 - ACCEL_EDGE)),
      )
    : 0;

/** Constant-speed middle of the journey; smooth acceleration and deceleration only at its ends. */
export function distanceAt(t: number) {
  const p = clamp(t, 0, 1),
    r = ACCEL_EDGE;
  if (p <= r) return (p * p) / (2 * r * (1 - r));
  if (p >= 1 - r) return 1 - (1 - p) ** 2 / (2 * r * (1 - r));
  return (p - r / 2) / (1 - r);
}

/** Project using source-world points and a physically expanded camera. Mirrors the shader. */
export function mapProject(
  c: CameraPose,
  f: Frame,
  x: number,
  y: number,
  z: number,
): MapPoint {
  const a = x - c.x / WORLD_SCALE,
    b = z - c.z / WORLD_SCALE;
  const co = Math.cos(c.yaw),
    si = Math.sin(c.yaw),
    cp = Math.cos(c.pitch),
    sp = Math.sin(c.pitch);
  const right = a * co - b * si,
    depth = a * si + b * co,
    rise = y * cp - depth * sp;
  const w = Math.max(
    NEAR_W,
    1 - (depth * cp + y * sp) * (f.depthCoefficient ?? DEPTH_COEFFICIENT),
  );
  const k = f.factor * c.scale * WORLD_SCALE;
  return [f.width / 2 + (right * k) / w, f.height / 2 - (rise * k) / w];
}

function offsetAt(c: CameraPose, f: Frame, x: number, y: number): MapPoint {
  const k = Math.max(0.0001, f.factor * c.scale * WORLD_SCALE);
  const sx = (x - f.width / 2) / k,
    sy = (f.height / 2 - y) / k;
  const cp = Math.cos(c.pitch),
    sp = Math.sin(c.pitch),
    cy = Math.cos(c.yaw),
    s = Math.sin(c.yaw);
  const elevation = UV_BOARD.y,
    coefficient = f.depthCoefficient ?? DEPTH_COEFFICIENT;
  const delta = sp - sy * coefficient * cp;
  // Map corners must hit the physical board, never a sky ray near the horizon.
  if (delta < 0.04)
    return [sx > 0 ? Infinity : -Infinity, sy > 0 ? -Infinity : Infinity];
  let depth =
    (elevation * cp - sy * (1 - elevation * sp * coefficient)) / delta;
  let w = 1 - (depth * cp + elevation * sp) * coefficient;
  if (w < NEAR_W) {
    w = NEAR_W;
    depth = (elevation * cp - sy * w) / sp;
  }
  const right = sx * w;
  return [
    (right * cy + depth * s) * WORLD_SCALE,
    (-right * s + depth * cy) * WORLD_SCALE,
  ];
}
function corners(c: CameraPose, f: Frame) {
  return [
    [0, 0],
    [f.width, 0],
    [0, f.height],
    [f.width, f.height],
  ].map(([x, y]) => offsetAt(c, f, x!, y!));
}
export function mapGroundAt(
  c: CameraPose,
  f: Frame,
  x: number,
  y: number,
): MapPoint {
  const [dx, dz] = offsetAt(c, f, x, y);
  return [dx + c.x, dz + c.z];
}
export function constrainMap(c: CameraPose, f: Frame) {
  c.pitch = clamp(c.pitch, 33 * radians, 66 * radians);
  c.scale = clamp(c.scale, MIN_ZOOM, MAX_ZOOM);
  const limX = (UV_BOARD.halfX - BOARD_MARGIN) * WORLD_SCALE,
    limZ = (UV_BOARD.halfZ - BOARD_MARGIN) * WORLD_SCALE;
  let loX = 0,
    hiX = 0,
    loZ = 0,
    hiZ = 0;
  const measure = () => {
    const a = corners(c, f);
    loX = Math.min(...a.map((p) => p[0]));
    hiX = Math.max(...a.map((p) => p[0]));
    loZ = Math.min(...a.map((p) => p[1]));
    hiZ = Math.max(...a.map((p) => p[1]));
    return hiX - loX <= limX * 2 && hiZ - loZ <= limZ * 2;
  };
  if (!measure()) {
    let lower = c.scale,
      upper = MAX_ZOOM;
    for (let i = 0; i < 15; i++) {
      c.scale = (upper + lower) / 2;
      if (measure()) upper = c.scale;
      else lower = c.scale;
    }
    c.scale = upper;
    measure();
  }
  c.x = clamp(c.x, -limX - loX, limX - hiX);
  c.z = clamp(c.z, -limZ - loZ, limZ - hiZ);
  return c;
}

export type SubjectBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
};
const inspectYaws = [
  -0.36,
  0.44,
  -0.82,
  0.94,
  -1.25,
  1.45,
  -1.84,
  2.06,
  -2.44,
  2.63,
  Math.PI,
];
type Picture = {
  l: number;
  r: number;
  t: number;
  b: number;
  front: number;
  back: number;
};
function picture(s: SubjectBounds, c: CameraPose, f: Frame): Picture {
  const x = [s.minX, s.maxX],
    y = [s.minY, s.maxY],
    z = [s.minZ, s.maxZ];
  const pts = x.flatMap((x) =>
    z.flatMap((z) => y.map((y) => mapProject(c, f, x, y, z))),
  );
  const depths = x.flatMap((x) =>
    z.flatMap((z) =>
      y.map(
        (y) =>
          ((x - c.x / WORLD_SCALE) * Math.sin(c.yaw) +
            (z - c.z / WORLD_SCALE) * Math.cos(c.yaw)) *
            Math.cos(c.pitch) +
          y * Math.sin(c.pitch),
      ),
    ),
  );
  return {
    l: Math.min(...pts.map((q) => q[0])),
    r: Math.max(...pts.map((q) => q[0])),
    t: Math.min(...pts.map((q) => q[1])),
    b: Math.max(...pts.map((q) => q[1])),
    front: Math.max(...depths),
    back: Math.min(...depths),
  };
}
const pictureArea = (p: Picture) => Math.max(1, (p.r - p.l) * (p.b - p.t));
function overlapArea(a: Picture, b: Picture) {
  return (
    Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) *
    Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t))
  );
}
/** Pick a real camera angle where no other silhouette sits in front of the subject. */
export function inspectPose(
  subject: SubjectBounds,
  neighbors: SubjectBounds[],
  f: Frame,
  squareOn = false,
): CameraPose {
  const phone = f.width < 650;
  const x = (subject.minX + subject.maxX) * 0.5,
    z = (subject.minZ + subject.maxZ) * 0.5;
  let winner: CameraPose | undefined,
    best = Infinity;
  for (const pitch of [0.685, 0.86, 1.04])
    for (const yaw of inspectYaws) {
      const c: CameraPose = {
        x: x * WORLD_SCALE,
        z: z * WORLD_SCALE,
        scale: 1,
        pitch,
        yaw,
      };
      const m = picture(subject, c, f),
        targetW = f.width * (phone ? 0.54 : 0.25),
        targetH = f.height * (phone ? 0.32 : 0.34);
      c.scale = clamp(
        Math.min(
          targetW / Math.max(1, m.r - m.l),
          targetH / Math.max(1, m.b - m.t),
        ),
        phone ? 3.05 : 4,
        MAX_ZOOM,
      );
      const framing = picture(subject, c, f);
      const aim = mapGroundAt(
        c,
        f,
        (framing.l + framing.r) / 2,
        (framing.b + framing.t) / 2,
      );
      const center = mapGroundAt(
        c,
        f,
        f.width * 0.5,
        f.height * (phone ? 0.36 : 0.43),
      );
      c.x += aim[0] - center[0];
      c.z += aim[1] - center[1];
      constrainMap(c, f);
      const theirs = picture(subject, c, f);
      const area = pictureArea(theirs);
      const outside =
        theirs.l < 14 ||
        theirs.t < 72 ||
        theirs.r > f.width - 14 ||
        theirs.b > f.height * (phone ? 0.68 : 0.78)
          ? 12
          : 0;
      const skew =
        Math.abs(yaw + 0.38) * 0.052 +
        Math.abs(pitch - 0.685) * 0.27 +
        (squareOn ? (1 - Math.abs(Math.cos(yaw))) * 1.9 : 0);
      let score = outside + skew;
      for (const obstacle of neighbors) {
        const other = picture(obstacle, c, f),
          over = overlapArea(theirs, other) / area;
        // depth increases toward the viewer; penalize foreground occlusion well above artwork preference.
        if (over > 0)
          score += over * (other.front > theirs.back + 0.1 ? 12 : 0.52);
        const expanded = {
          ...theirs,
          l: theirs.l - 34,
          r: theirs.r + 34,
          t: theirs.t - 24,
          b: theirs.b + 24,
        };
        score += Math.min(1, overlapArea(expanded, other) / area) * 0.21;
      }
      if (score < best) {
        best = score;
        winner = c;
      }
    }
  return winner!;
}
