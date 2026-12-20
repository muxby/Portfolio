import { observeGuide } from "./guide-occlusion";
import rawOutlines from "./atlas-outlines.json";
import {
  chapters,
  clamp,
  pathAt,
  pathPoints,
  routePoints,
  stops,
  smooth,
} from "./stops";
import {
  arrangeMarkers,
  inRect,
  placementFor,
  roadTouches,
} from "./site-layout";
import type { Bounds, Footprint } from "./site-layout";
import { mill } from "./windmill-layout";
import {
  WORLD_SCALE,
  MAX_ZOOM,
  BROWSE_ZOOM_LIMIT,
  constrainMap,
  mapGroundAt,
  mapProject,
  inspectPose,
  firstLegCamera,
  fullMapCamera,
  routeWorldLength,
  driveSeconds,
  distanceAt,
} from "./map-space";
import type { CameraPose } from "./map-space";
import { addSatelliteSight, sightLabels } from "./landmark-sights";
import type { SightBuilder } from "./landmark-sights";
import {
  fetchVehicleMesh,
  vehicleParkingEnvelope,
  vertexStride,
} from "./vehicle-mesh";
import type { VehicleBounds } from "./vehicle-mesh";
import {
  buildChicago,
  buildStLouis,
  buildTulsaMarket,
  buildGasSign,
  buildMotorLodge,
} from "./route-architecture";
import type { ArchitectureBuilder } from "./route-architecture";
import { overlapLift, type Triangle } from "./pavement-clearance";
import { vehicleModels, vehicleModelUrl } from "./vehicle-models";
import {
  makeDrivableRoad,
  ROAD_OUTER_HALF,
  ROAD_VEHICLE_MAX_SCALE,
  ROAD_SURFACE_LIFT,
  ROAD_LANE_CENTER,
  wheelPlane,
} from "./drivable-road";
import {
  decodeContinentalTerrain,
  DRAW_BOARD,
  outerElevation,
  RELIEF_URL,
  SURFACE_URL,
  terrainPoints,
  UV_BOARD,
} from "./continental-terrain";
import {
  district,
  districtCenter,
  districtHub,
  districtLift,
  districtPlots,
  districtTracks,
} from "./project-district";
import { addDistrictSight } from "./district-sights";
import {
  buildVehicleFinish,
  finishStride,
  vehicleFinishFragment,
  vehicleFinishFragmentDeclarations,
  vehicleFinishVertex,
  vehicleFinishVertexDeclarations,
} from "./vehicle-finish";
import {
  districtJunctionPaint,
  districtSpur,
  districtSpurCenterline,
  DISTRICT_JUNCTION_U,
  DISTRICT_TERMINAL_U,
} from "./district-spur";
import {
  districtPositionAt,
  planDistrictTrip,
  DISTRICT_GATE_U,
} from "./district-drive";
import { planRoadTurnaround } from "./turnaround";
import {
  lakeFragment,
  lakeInFrame,
  waterPhase,
  WATER_IDLE_MS,
} from "./lake-water";
import type { Turnaround } from "./turnaround";
import type {
  DistrictDirection,
  DistrictTravel,
  DistrictTrip,
} from "./district-drive";
type V = [number, number, number];
type C = [number, number, number];
type XZ = [number, number];
const outlines = {
  rings: rawOutlines.rings.map((r) => r.map((v): XZ => [v[0]!, v[1]!])),
};
type Cam = CameraPose;
const siteScale = 1.22;
const driveLength = routeWorldLength(pathPoints);
const road = makeDrivableRoad(pathPoints);
const eastJunctionSign: XZ = [11.48, -8.23];
const meadowGate = districtSpur.vehicleAt(DISTRICT_GATE_U, false, 0);
type RoadPose = { x: number; z: number; angle: number };
type ActiveTurn = { motion: Turnaround; elapsed: number };
// Half wheelbase, half track and axle-midpoint offset measured on each supplied derivative.
const tireContacts = [
  [0.561, 0.326, 0.031],
  [0.596, 0.385, 0.113],
  [0.57, 0.328, 0.122],
] as const;
const fallbackTireContact = [0.63, 0.43, 0.03] as const;
type TravelMode = "jump" | "drive" | "view";
export const landmarkNames = sightLabels;
export type WorldHandle = {
  select: (n: number, mode?: TravelMode) => void;
  inspect: (n: number, sight?: number) => void;
  district: (n: number) => void;
  driveDistrict: (direction: DistrictDirection) => void;
  skipDistrictDrive: () => void;
  vehicle: (n: number) => void;
  zoom: (n: number, x?: number, y?: number) => void;
  pan: (dx: number, dy: number, direct?: boolean) => void;
  reset: () => void;
  dispose: () => void;
};
const N = Math.PI / 180,
  TAU = Math.PI * 2;
const col = (hex: string): C => [
  parseInt(hex.slice(0, 2), 16) / 255,
  parseInt(hex.slice(2, 4), 16) / 255,
  parseInt(hex.slice(4, 6), 16) / 255,
];
const mix = (a: C, b: C, t: number): C => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const noise = (x: number, z: number) => {
  const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
const wave = (x: number, z: number) =>
  Math.sin(x * 0.62 + z * 0.31) * 0.53 +
  Math.cos(x * 1.7 - z * 0.73) * 0.24 +
  Math.sin(x * 3.3 + z * 2.1) * 0.12;
function ridge(
  x: number,
  z: number,
  c: number,
  a: number,
  w: number,
  s: number,
) {
  return Math.exp(-((x - c - z * a) ** 2) / (2 * w * w)) * s;
}
export function elevation(x: number, z: number) {
  const rock =
    ridge(x, z, -20, -0.28, 5.1, 2.9) * Math.exp(-((z + 4) ** 2) / 760);
  const west =
    ridge(x, z, -38, 0.1, 2.1, 1.65) * Math.exp(-((z + 5) ** 2) / 370);
  const east =
    ridge(x, z, 26, -0.74, 2.4, 0.87) * Math.exp(-((z - 1) ** 2) / 150);
  const facet =
    0.72 + 0.28 * Math.sin(x * 1.24 + z * 0.83) + 0.17 * wave(x * 1.7, z * 1.7);
  return 0.65 + (rock + west + east) * facet + 0.15 * (wave(x, z) + 1);
}
/** Preserve the existing Route 66 floor where the added continental relief meets it. */
function regionalFloor(x: number, z: number) {
  const outside = Math.max(Math.abs(x) - 51, -z - 24, z - 27, 0);
  const blend = smooth(clamp(outside / 13, 0, 1));
  const base =
    (elevation(x, z) - 0.025) * (1 - blend) + outerElevation(x, z) * blend;
  return base + districtLift(x, z);
}
const sage = col("a6ad78"),
  field = col("d6b77f"),
  clay = col("be8968"),
  alpine = col("b7aaa0"),
  snow = col("e5dbbc"),
  wood = col("869576");
function terrain(x: number, z: number, h: number): C {
  let c = mix(field, sage, clamp((x + 11) / 25, 0, 0.94));
  if (x < -7) c = mix(c, clay, clamp((z + 13) / 28, 0, 0.92));
  if (z < -6 || x > 20) c = mix(c, wood, 0.18);
  if (h > 1.85) c = mix(c, alpine, clamp((h - 1.85) / 1.35, 0, 0.88));
  if (h > 3.15) c = mix(c, snow, clamp((h - 3.15) / 1.3, 0, 0.86));
  const k =
    Math.sin(x * 0.44 + z * 0.61) * 0.018 +
    Math.sin(x * 1.85 - z * 1.12) * 0.011 +
    noise(Math.round(x * 4), Math.round(z * 4)) * 0.027;
  return c.map((n) => clamp(n + k, 0, 1)) as C;
}
type Mesh = {
  data: number[];
  surface: number;
  t: [number, number, number, number] | null;
};
const mesh = (): Mesh => ({ data: [], surface: 0, t: null });
function vertex(m: Mesh, v: V, c: C, k: number) {
  let [x, y, z] = v;
  if (m.t) {
    const [mx, my, mz, r] = m.t;
    const q = x;
    x = mx + x * Math.cos(r) - z * Math.sin(r);
    z = mz + q * Math.sin(r) + z * Math.cos(r);
    y += my;
  }
  m.data.push(x, y, z, c[0] * k, c[1] * k, c[2] * k, m.surface);
}
function tri(m: Mesh, a: V, b: V, c: V, color: C, flat = false) {
  const u: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    v: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let nx = u[1] * v[2] - u[2] * v[1],
    ny = u[2] * v[0] - u[0] * v[2],
    nz = u[0] * v[1] - u[1] * v[0];
  const l = Math.hypot(nx, ny, nz) || 1;
  if (ny / l < -0.01) {
    nx = -nx;
    ny = -ny;
    nz = -nz;
  }
  const light = flat
    ? 1
    : clamp(0.69 + (0.34 * (ny * 0.9 - nx * 0.4 - nz * 0.39)) / l, 0.55, 1.09);
  vertex(m, a, color, light);
  vertex(m, b, color, light);
  vertex(m, c, color, light);
}
function quad(m: Mesh, a: V, b: V, c: V, d: V, color: C, flat = false) {
  tri(m, a, b, c, color, flat);
  tri(m, a, c, d, color, flat);
}
function box(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  hex: string,
) {
  const p: XZ = [x - w / 2, x + w / 2],
    q: XZ = [z - d / 2, z + d / 2],
    a: V = [p[0], y, q[0]],
    b: V = [p[1], y, q[0]],
    c: V = [p[1], y, q[1]],
    e: V = [p[0], y, q[1]],
    t = (v: V): V => [v[0], v[1] + h, v[2]],
    co = col(hex);
  quad(m, a, b, t(b), t(a), co);
  quad(m, b, c, t(c), t(b), co);
  quad(m, c, e, t(e), t(c), co);
  quad(m, e, a, t(a), t(e), co);
  quad(m, t(a), t(b), t(c), t(e), co);
}
function cone(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  rx: number,
  rz: number,
  h: number,
  hex: string,
  sides = 7,
  top = 0.04,
) {
  const co = col(hex);
  for (let j = 0; j < sides; j++) {
    const a = (TAU * j) / sides,
      b = (TAU * (j + 1)) / sides;
    const p: V = [x + rx * Math.cos(a), y, z + rz * Math.sin(a)],
      q: V = [x + rx * Math.cos(b), y, z + rz * Math.sin(b)],
      u: V = [x + rx * top * Math.cos(a), y + h, z + rz * top * Math.sin(a)],
      v: V = [x + rx * top * Math.cos(b), y + h, z + rz * top * Math.sin(b)];
    quad(m, p, q, v, u, co);
    tri(m, u, v, [x, y + h, z], co);
  }
}
function ribbon(
  m: Mesh,
  path: XZ[],
  width: number,
  co: C,
  lift: number,
  floor = elevation,
) {
  let l: V | undefined, r: V | undefined;
  for (let i = 0; i < path.length; i++) {
    const [x, z] = path[i]!,
      prev = path[Math.max(i - 1, 0)]!,
      next = path[Math.min(i + 1, path.length - 1)]!,
      dx = next[0] - prev[0],
      dz = next[1] - prev[1],
      len = Math.hypot(dx, dz) || 1;
    const ax = x - (dz / len) * width,
      az = z + (dx / len) * width,
      bx = x + (dz / len) * width,
      bz = z - (dx / len) * width;
    const ll: V = [ax, floor(ax, az) + lift, az],
      rr: V = [bx, floor(bx, bz) + lift, bz];
    if (l && r) {
      if (floor === elevation) quad(m, l, r, rr, ll, co, true);
      else {
        // One center sample keeps a wide ribbon on the sculpted surface at triangle crossings.
        const prevX = (l[0] + r[0]) / 2,
          prevZ = (l[2] + r[2]) / 2;
        const a: V = [prevX, floor(prevX, prevZ) + lift, prevZ],
          b: V = [x, floor(x, z) + lift, z];
        quad(m, l, a, b, ll, co, true);
        quad(m, a, r, rr, b, co, true);
      }
    }
    l = ll;
    r = rr;
  }
}
function dense(path: XZ[], step = 0.45): XZ[] {
  const out: XZ[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]!,
      b = path[i + 1]!,
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let j = 0; j < n; j++)
      out.push([
        a[0] + ((b[0] - a[0]) * j) / n,
        a[1] + ((b[1] - a[1]) * j) / n,
      ]);
  }
  out.push(path[path.length - 1]!);
  return out;
}
function footprint(
  m: Mesh,
  x: number,
  z: number,
  w: number,
  d: number,
  floor = elevation,
) {
  const prior = m.surface;
  const c = col("a69a77"),
    s = 18;
  const p = (j: number, r: number): V => {
    const a = (TAU * j) / s,
      u = x + w * r * Math.cos(a),
      v = z + d * r * Math.sin(a);
    return [u, floor(u, v) + 0.038, v];
  };
  for (let i = 0; i < s; i++) {
    m.surface = 0.93;
    quad(m, p(i, 0.84), p(i + 1, 0.84), p(i + 1, 1), p(i, 1), c, true);
    m.surface = 0.69;
    tri(m, [x, floor(x, z) + 0.044, z], p(i, 0.84), p(i + 1, 0.84), c, true);
  }
  m.surface = prior;
}
// Rolled corners and bevels are geometry, not outlines painted onto boxes.
function rounded(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r: number,
  hex: string,
) {
  const color = col(hex),
    bevel = Math.min(r * 0.38, h * 0.23),
    nums = 4,
    steps = nums * 4;
  const rim = (j: number, ring: number): V => {
    const corner = Math.floor((j % steps) / nums),
      a = (corner * Math.PI) / 2 + ((j % nums) * Math.PI) / (2 * (nums - 1));
    const inset = ring === 0 || ring === 3 ? bevel : 0,
      rc = Math.max(0.001, r - inset);
    const yo = [0, bevel, h - bevel, h][ring]!;
    return [
      x +
        (w / 2 - r) * (corner === 0 || corner === 3 ? 1 : -1) +
        rc * Math.cos(a),
      y + yo,
      z + (d / 2 - r) * (corner < 2 ? 1 : -1) + rc * Math.sin(a),
    ];
  };
  for (let k = 0; k < steps; k++) {
    for (let ring = 0; ring < 3; ring++)
      quad(
        m,
        rim(k, ring),
        rim(k + 1, ring),
        rim(k + 1, ring + 1),
        rim(k, ring + 1),
        color,
      );
    tri(m, [x, y + h, z], rim(k, 3), rim(k + 1, 3), color);
  }
}
// A deep reveal and rounded lintel; the pane itself also has a curved top.
function arcade(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  trim: string,
  glass: string,
) {
  const mid = y + h - w / 2;
  box(m, x, y, z, w, h - w * 0.48, 0.057, trim);
  box(m, x, y + 0.045, z + 0.035, w - 0.08, h - w * 0.49 - 0.04, 0.022, glass);
  for (let j = 0; j < 12; j++) {
    const lo = (j * Math.PI) / 12,
      hi = ((j + 1) * Math.PI) / 12;
    const p = (r: number, a: number, d: number): V => [
      x + r * Math.cos(a),
      mid + r * Math.sin(a),
      z + d,
    ];
    quad(
      m,
      p(w / 2, lo, 0.052),
      p(w / 2, hi, 0.052),
      p(w / 2 - 0.048, hi, 0.061),
      p(w / 2 - 0.048, lo, 0.061),
      col(trim),
    );
    tri(
      m,
      [x, mid, z + 0.061],
      p(w / 2 - 0.049, lo, 0.061),
      p(w / 2 - 0.049, hi, 0.061),
      col(glass),
      true,
    );
  }
  box(m, x, y + 0.055, z + 0.066, 0.024, h * 0.79, 0.015, trim);
  box(m, x, y + h * 0.51, z + 0.065, w * 0.8, 0.019, 0.014, trim);
  box(m, x, y - 0.027, z + 0.048, w + 0.105, 0.035, 0.12, trim);
}
// Shell with depth and continuous curvature across the span.
function vault(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  paint: string,
  edge: string,
) {
  const segments = 12,
    px = (j: number) => x - w / 2 + (j * w) / segments,
    py = (j: number) => y + h * Math.sin((j * Math.PI) / segments);
  for (let j = 0; j < segments; j++) {
    const a: V = [px(j), py(j), z - d / 2],
      b: V = [px(j + 1), py(j + 1), z - d / 2],
      c: V = [px(j + 1), py(j + 1), z + d / 2],
      e: V = [px(j), py(j), z + d / 2];
    quad(m, a, b, c, e, col(paint));
    quad(
      m,
      e,
      c,
      [c[0], c[1] - 0.07, c[2]],
      [e[0], e[1] - 0.07, e[2]],
      col(edge),
    );
    if (j % 3 === 0)
      quad(
        m,
        [a[0], a[1] + 0.014, a[2]],
        [a[0] + 0.023, a[1] + 0.014, a[2]],
        [e[0] + 0.023, e[1] + 0.014, e[2]],
        [e[0], e[1] + 0.014, e[2]],
        col(edge),
      );
  }
}
// Tapered steel ribbon and separate sandstone feet, formed as a solid catenary arch.
function monument(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  c: string,
) {
  const segments = 36,
    k = 1.9,
    den = Math.cosh(k) - 1;
  const point = (j: number, corner: number): V => {
    const t = (j * 2) / segments - 1,
      xx = w * t,
      yy = (h * (Math.cosh(k) - Math.cosh(k * t))) / den;
    const slope = (-h * k * Math.sinh(k * t)) / (w * den),
      len = Math.hypot(slope, 1);
    const half = 0.035 + 0.069 * Math.abs(t) ** 1.35,
      thick = 0.066 + 0.06 * Math.abs(t);
    const e = [
      [-half, -thick * 0.56],
      [half, -thick * 0.56],
      [half * 0.84, thick * 0.7],
      [-half * 0.84, thick * 0.7],
    ][corner]!;
    return [x + xx + e[0]! * (-slope / len), y + yy + e[0]! / len, z + e[1]!];
  };
  const metal = [col(c), col("a6b4b8"), col("ccd0c5"), col("7c8b8e")];
  for (let j = 0; j < segments; j++) {
    for (let side = 0; side < 4; side++) {
      const n = (side + 1) % 4,
        base = metal[side]!;
      const color = mix(
        base,
        col("a7a89e"),
        0.07 + 0.09 * noise(j + 2, side + 1),
      );
      quad(
        m,
        point(j, side),
        point(j + 1, side),
        point(j + 1, n),
        point(j, n),
        color,
      );
    }
  }
  for (const v of [-1, 1]) {
    const a = x + v * w;
    rounded(m, a, y - 0.09, z, 0.36, 0.12, 0.34, 0.048, "b09571");
    rounded(m, a, y + 0.021, z, 0.3, 0.077, 0.29, 0.025, "d2be96");
    box(m, a, y + 0.047, z + 0.15, 0.27, 0.018, 0.018, "968062");
  }
}
function timberBrace(m: Mesh, a: V, b: V, thickness: number, hex: string) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    hyp = Math.hypot(dx, dy) || 1;
  const perpendicular: [number, number] = [
      ((-dy / hyp) * thickness) / 2,
      ((dx / hyp) * thickness) / 2,
    ],
    end = (p: V, s: number, z: number): V => [
      p[0] + s * perpendicular[0],
      p[1] + s * perpendicular[1],
      p[2] + z,
    ];
  const c = col(hex);
  for (const z of [-0.021, 0.021])
    quad(m, end(a, -1, z), end(b, -1, z), end(b, 1, z), end(a, 1, z), c);
  for (const q of [-1, 1])
    quad(
      m,
      end(a, q, -0.021),
      end(b, q, -0.021),
      end(b, q, 0.021),
      end(a, q, 0.021),
      c,
    );
}
function coastalPier(
  m: Mesh,
  x: number,
  z: number,
  deck: number,
  floor: (x: number, z: number) => number,
) {
  const width = 1.55,
    depth = 0.72,
    edgeX = x - width / 2;
  for (let n = 0; n < 12; n++) {
    const xx = edgeX + ((n + 0.5) * width) / 12;
    box(
      m,
      xx,
      deck,
      z,
      width / 12 - 0.012,
      0.064,
      depth,
      ["9c7950", "b49168", "ad865e"][n % 3]!,
    );
  }
  for (const ez of [-0.32, 0.32]) {
    const zz = z + ez;
    box(m, x, deck - 0.058, zz, 1.62, 0.067, 0.074, "886041");
    for (let n = 0; n < 4; n++) {
      const xx = edgeX + n * 0.51,
        base = floor(xx, zz) - 0.04;
      box(
        m,
        xx,
        base,
        zz,
        0.085,
        Math.max(0.73, deck + 0.37 - base),
        0.082,
        "7d5c40",
      );
      if (n < 3) {
        const next = xx + 0.51,
          low1 = base + 0.08,
          low2 = floor(next, zz) + 0.06;
        timberBrace(
          m,
          [xx, low1, zz - 0.008],
          [next, deck - 0.05, zz - 0.008],
          0.058,
          "916c46",
        );
        timberBrace(
          m,
          [xx, deck - 0.05, zz + 0.03],
          [next, low2, zz + 0.03],
          0.058,
          "886245",
        );
      }
    }
    box(m, x, deck + 0.33, zz, 1.62, 0.059, 0.075, "c19b6b");
    box(m, x, deck + 0.19, zz, 1.6, 0.043, 0.052, "a78357");
  }
  const roofX = x + 0.46;
  rounded(m, roofX, deck + 0.065, z, 0.53, 0.43, 0.54, 0.095, "d2aa7d");
  arcade(m, roofX, deck + 0.087, z + 0.269, 0.25, 0.32, "f3dcad", "576968");
  vault(m, roofX, deck + 0.48, z, 0.66, 0.67, 0.18, "cfb590", "896c52");
}
function strata(m: Mesh, x: number, y: number, z: number) {
  const layers = [
    [1.1, 0.098],
    [0.96, 0.14],
    [0.81, 0.13],
  ] as const;
  for (const [j, [r, h]] of layers.entries()) {
    const c = col(["a85e47", "b37555", "c38961"][j]!);
    const p = (i: number, top: boolean): V => {
      const a = (TAU * i) / 20,
        t = r * (0.9 + 0.16 * noise((i % 20) + 4, j + 1)) * (top ? 0.91 : 1);
      return [
        x + Math.cos(a) * t,
        y + (top ? h : 0),
        z + Math.sin(a) * t * 0.89,
      ];
    };
    for (let i = 0; i < 20; i++) {
      quad(m, p(i, false), p(i + 1, false), p(i + 1, true), p(i, true), c);
      tri(
        m,
        [x, y + h, z],
        p(i, true),
        p(i + 1, true),
        mix(c, col("dca478"), 0.3),
      );
    }
    y += h;
  }
  return y;
}
function dome(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  paint: string,
) {
  const c = col(paint),
    p = (i: number, j: number): V => {
      const t = (i * Math.PI) / 16,
        a = (j * TAU) / 20;
      return [
        x + r * Math.cos(t) * Math.cos(a),
        y + h * Math.sin(t),
        z + r * Math.cos(t) * Math.sin(a),
      ];
    };
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 20; j++)
      quad(m, p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), c);
}
function regionalBuilder(
  m: Mesh,
  x: number,
  z: number,
  floor: (x: number, z: number) => number,
): ArchitectureBuilder {
  const p = ([a, b, c]: V): V => [x + a, b, z + c];
  return {
    ground: (a, b) => floor(x + a, z + b) + 0.1,
    box: (a, y, b, w, h, d, co) => box(m, x + a, y, z + b, w, h, d, co),
    bevel: (a, y, b, w, h, d, r, co) =>
      rounded(m, x + a, y, z + b, w, h, d, r, co),
    column: (a, y, b, rx, rz, h, co, sides, top) =>
      cone(m, x + a, y, z + b, rx, rz, h, co, sides, top),
    face: (a, b, c, co) => tri(m, p(a), p(b), p(c), col(co)),
  };
}
function station(m: Mesh, x: number, z: number, i: number, floor = elevation) {
  const h = floor(x, z) + 0.1;
  // Warm stone slab pads, shadow wedges and deliberate asymmetry distinguish the dioramas.
  shade(m, x, z, 1.19, 1.24, "817451");
  if (i === 0) {
    buildChicago(regionalBuilder(m, x, z, floor));
  } else if (i === 1) {
    buildStLouis(regionalBuilder(m, x, z, floor));
    monument(m, x - 0.58, h + 0.02, z + 0.65, 0.7, 1.51, "d2d3c5");
  } else if (i === 2) {
    rounded(m, x, h, z, 1.62, 0.77, 1.14, 0.13, "a4513b");
    vault(m, x, h + 0.76, z, 1.79, 1.25, 0.38, "986447", "d4ab80");
    arcade(m, x - 0.32, h + 0.06, z + 0.57, 0.45, 0.61, "ead7aa", "4c4c3f");
    arcade(m, x + 0.34, h + 0.18, z + 0.57, 0.31, 0.37, "d4bc91", "61807a");
    const dx = x + 0.97,
      dz = z - 0.34;
    cone(m, dx, h, dz, 0.37, 0.37, 1.23, "c7c5a2", 24, 1);
    dome(m, dx, h + 1.2, dz, 0.38, 0.26, "8e9584");
    for (let k = 0; k < 4; k++)
      cone(
        m,
        dx,
        h + 0.02 + k * 0.34,
        dz,
        0.378,
        0.378,
        0.036,
        "989f91",
        20,
        1,
      );
    for (let k = 0; k < 7; k++)
      ribbon(
        m,
        [
          [x - 1.64, z + 1 + k * 0.13],
          [x + 0.82, z + 1.28 + k * 0.13],
        ],
        0.05,
        col(k % 2 ? "8e9658" : "a08d54"),
        0.125,
      );
    // The small tower and domed roof sit behind a supported visitor-facing rotor plane.
    const wx = x + mill.x,
      wz = z + mill.z,
      hub = h + mill.hubHeight;
    cone(
      m,
      wx,
      h,
      wz,
      0.29,
      mill.towerRadius,
      mill.towerHeight,
      "d5b786",
      18,
      0.67,
    );
    dome(m, wx, h + 1.06, wz, mill.roofRadius, 0.24, "894d35");
    shaft(m, wx, hub, wz + mill.shaftStart, wz + mill.shaftEnd, 0.04, "775a44");
    shaft(m, wx, hub, wz + 0.183, wz + 0.31, 0.082, "a48563");
    shaft(m, wx, hub, wz + 0.405, wz + 0.496, 0.074, "b3a581");
    shaft(m, wx, hub, wz + 0.491, wz + 0.514, 0.04, "e3c985");
  } else if (i === 3) {
    buildTulsaMarket(regionalBuilder(m, x, z, floor));
  } else if (i === 4) {
    rounded(m, x, h, z - 0.27, 1.88, 0.74, 1.03, 0.18, "d7c59c");
    rounded(m, x, h + 0.7, z - 0.27, 1.99, 0.16, 1.16, 0.21, "ead6a2");
    rounded(m, x, h + 0.76, z - 0.265, 1.97, 0.047, 1.095, 0.17, "a44e39");
    arcade(m, x, h + 0.04, z + 0.25, 0.38, 0.58, "f2dfb3", "4b706c");
    for (const a of [-0.6, 0.6]) {
      arcade(m, x + a, h + 0.2, z + 0.25, 0.34, 0.38, "ecddb5", "6b8d84");
      cone(m, x + a, h, z + 0.96, 0.038, 0.038, 0.94, "d9b990", 10, 1);
    }
    rounded(m, x, h + 0.905, z + 0.65, 2.09, 0.074, 0.72, 0.089, "a65b42");
    vault(m, x, h + 0.974, z + 0.65, 2.19, 0.83, 0.22, "eee0b7", "b34f3a");
    rounded(m, x, h + 0.01, z + 0.65, 1.31, 0.07, 0.38, 0.1, "9f7856");
    for (const dx of [-0.34, 0.35]) {
      rounded(m, x + dx, h + 0.07, z + 0.66, 0.22, 0.46, 0.19, 0.065, "ac3f34");
      rounded(
        m,
        x + dx,
        h + 0.36,
        z + 0.675,
        0.216,
        0.175,
        0.194,
        0.056,
        "e6d5ae",
      );
      box(m, x + dx, h + 0.385, z + 0.773, 0.122, 0.079, 0.024, "3f504a");
      cone(
        m,
        x + dx,
        h + 0.529,
        z + 0.674,
        0.058,
        0.058,
        0.035,
        "e1b16d",
        10,
        1,
      );
    }
    buildGasSign(regionalBuilder(m, x, z, floor));
  } else if (i === 5) {
    buildMotorLodge(regionalBuilder(m, x, z, floor));
  } else if (i === 6) {
    // Sun-baked wall courses, timber vigas, and a proper deep adobe portico.
    rounded(m, x, h, z, 1.71, 0.7, 1.02, 0.185, "d4ac85");
    rounded(m, x, h + 0.68, z, 1.73, 0.13, 1.045, 0.187, "d8b38f");
    // Low tooth-and-notch parapet offsets the covered adobe portico.
    rounded(m, x - 0.38, h + 0.793, z + 0.27, 0.96, 0.13, 0.53, 0.13, "dec19b");
    rounded(
      m,
      x + 0.47,
      h + 0.793,
      z + 0.32,
      0.56,
      0.081,
      0.44,
      0.12,
      "c79a73",
    );
    rounded(
      m,
      x + 0.067,
      h + 0.802,
      z + 0.289,
      0.165,
      0.194,
      0.432,
      0.031,
      "dcc09b",
    );
    for (let n = 0; n < 7; n++) {
      const xx = x - 0.66 + n * 0.22;
      box(
        m,
        xx,
        h + 0.68,
        z + 0.57,
        0.082,
        0.076,
        0.245,
        n % 2 ? "a88c67" : "8e6b4c",
      );
      box(m, xx, h + 0.61, z + 0.727, 0.043, 0.066, 0.032, "a17f5d");
    }
    arcade(m, x, h + 0.035, z + 0.51, 0.42, 0.57, "e8ca9e", "685f55");
    // Square punched windows with visibly deep sills, unlike the Texan service arcade.
    for (const off of [-0.51, 0.49]) {
      box(m, x + off, h + 0.243, z + 0.51, 0.258, 0.222, 0.07, "b38b63");
      box(m, x + off, h + 0.274, z + 0.553, 0.177, 0.153, 0.022, "556d66");
      box(m, x + off, h + 0.245, z + 0.586, 0.278, 0.043, 0.071, "ceb18b");
      box(m, x + off, h + 0.278, z + 0.567, 0.028, 0.14, 0.009, "b79470");
    }
    for (const xx of [x - 0.73, x + 0.73])
      rounded(m, xx, h, z + 0.98, 0.115, 0.67, 0.113, 0.019, "91674a");
    box(m, x, h + 0.622, z + 0.98, 1.62, 0.094, 0.126, "84634a");
    for (let n = 0; n < 5; n++)
      box(
        m,
        x - 0.62 + n * 0.31,
        h + 0.691,
        z + 0.764,
        0.095,
        0.043,
        0.61,
        "b0906f",
      );
    for (let k = 0; k < 2; k++) {
      const xx = x + 1.1 + k * 0.32,
        ht = 1.07 - k * 0.28;
      cone(m, xx, h, z - 0.23, 0.081, 0.064, ht, "798d68", 13, 0.75);
      dome(m, xx, h + ht - 0.01, z - 0.23, 0.053, 0.105, "849871");
    }
  } else {
    const base = strata(m, x - 0.23, h - 0.07, z - 0.19);
    const ox = x - 0.23,
      oz = z - 0.19;
    cone(m, ox, base, oz, 0.61, 0.58, 0.45, "ccb18e", 26, 0.94);
    cone(m, ox, base + 0.395, oz, 0.634, 0.611, 0.072, "e6d3b0", 26, 1);
    for (let t = 0; t < 14; t++) {
      const a = (t * TAU) / 14;
      box(
        m,
        ox + 0.595 * Math.cos(a),
        base + 0.461,
        oz + 0.561 * Math.sin(a),
        0.035,
        0.107,
        0.034,
        "ad9274",
      );
    }
    dome(m, ox, base + 0.475, oz, 0.522, 0.53, "cfd0c1");
    // Narrow raised rail edges frame the dark viewing slot in the domed cap.
    for (let j = 0; j < 10; j++) {
      const a0 = (j * Math.PI) / 20,
        a1 = ((j + 1) * Math.PI) / 20;
      const p = (a: number, k: number): V => [
        ox + k,
        base + 0.477 + 0.534 * Math.sin(a),
        oz + 0.521 * Math.cos(a),
      ];
      quad(
        m,
        p(a0, -0.062),
        p(a1, -0.05),
        p(a1, 0.05),
        p(a0, 0.062),
        col("59605c"),
      );
      quad(
        m,
        p(a0, 0.063),
        p(a1, 0.051),
        p(a1, 0.072),
        p(a0, 0.083),
        col("c2ad86"),
      );
    }
    arcade(
      m,
      ox - 0.13,
      base + 0.047,
      oz + 0.582,
      0.29,
      0.344,
      "ead5aa",
      "567065",
    );
    const px = x + 0.59,
      pz = z + 0.77,
      deck = Math.max(floor(px - 0.75, pz), floor(px + 0.75, pz), h) + 0.26;
    coastalPier(m, px, pz, deck, floor);
  }
}
function shaft(
  m: Mesh,
  x: number,
  y: number,
  z1: number,
  z2: number,
  r: number,
  hex: string,
) {
  const c = col(hex),
    n = 18,
    p = (i: number, z: number): V => [
      x + r * Math.cos((TAU * i) / n),
      y + r * Math.sin((TAU * i) / n),
      z,
    ];
  for (let i = 0; i < n; i++) {
    quad(m, p(i, z1), p(i + 1, z1), p(i + 1, z2), p(i, z2), c);
    tri(m, [x, y, z2], p(i, z2), p(i + 1, z2), c, true);
  }
}
function windmillBlades() {
  const m = mesh(),
    front = col("e4d7b4"),
    side = col("aa8060");
  for (let j = 0; j < 4; j++) {
    const a = (j * TAU) / 4,
      pp = (t: number, w: number, z: number): V => [
        t * Math.cos(a) - w * Math.sin(a),
        t * Math.sin(a) + w * Math.cos(a),
        z,
      ];
    const cuts: [
      [number, number],
      [number, number],
      [number, number],
      [number, number],
    ] = [
      [0.044, -0.028],
      [0.17, -0.067],
      [0.625, -0.094],
      [0.577, 0.06],
    ];
    const f = cuts.map(([r, w]) => pp(r, w, mill.rotorHalfThickness));
    const b = cuts.map(([r, w]) => pp(r, w, -mill.rotorHalfThickness));
    quad(m, f[0]!, f[1]!, f[2]!, f[3]!, front, true);
    quad(m, b[0]!, b[1]!, b[2]!, b[3]!, side, true);
    for (let i = 0; i < 4; i++) {
      const k = (i + 1) % 4;
      quad(m, f[i]!, b[i]!, b[k]!, f[k]!, side);
    }
    const z = mill.rotorHalfThickness + 0.002;
    quad(
      m,
      pp(0.17, -0.049, z),
      pp(0.17, -0.03, z),
      pp(0.575, -0.055, z),
      pp(0.575, -0.08, z),
      side,
      true,
    );
  }
  return new Float32Array(m.data);
}
function crown(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  rx: number,
  h: number,
  hex: string,
) {
  const co = col(hex),
    steps = 7,
    point = (row: number, j: number): V => {
      const a = (TAU * j) / steps + (row % 2) * 0.31;
      const f = [0.18, 0.86, 1, 0.61, 0.08][row]!;
      return [
        x + rx * f * Math.cos(a),
        y + (h * row) / 4,
        z + rx * f * 0.84 * Math.sin(a),
      ];
    };
  for (let ring = 0; ring < 4; ring++)
    for (let j = 0; j < steps; j++) {
      quad(
        m,
        point(ring, j),
        point(ring, j + 1),
        point(ring + 1, j + 1),
        point(ring + 1, j),
        co,
      );
    }
}
function shade(
  m: Mesh,
  x: number,
  z: number,
  w: number,
  long: number,
  hex: string,
) {
  const co = col(hex),
    a: V = [x - w, elevation(x - w, z) + 0.12, z],
    b: V = [x + w, elevation(x + w, z) + 0.12, z],
    dx = long * 0.75,
    dz = -long * 0.52;
  const c: V = [
      x + dx + w * 0.5,
      elevation(x + dx + w * 0.5, z + dz) + 0.12,
      z + dz,
    ],
    d: V = [
      x + dx - w * 0.6,
      elevation(x + dx - w * 0.6, z + dz) + 0.12,
      z + dz,
    ];
  quad(m, a, b, c, d, co, true);
}
function inside(x: number, z: number, p: XZ[]) {
  let j = p.length - 1,
    v = false;
  for (let i = 0; i < p.length; j = i++) {
    const a = p[i]!,
      b = p[j]!;
    if (
      a[1] > z !== b[1] > z &&
      x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]
    )
      v = !v;
  }
  return v;
}
export const previousLandmarkOffsets: XZ[] = [
  [-1.46, -1.32],
  [1.18, -1.75],
  [-1.37, -2.05],
  [1.73, -1.53],
  [-1.96, -2.4],
  [1.53, -1.86],
  [-1.58, -1.65],
  [1.52, -1.5],
];
function extents(data: ArrayLike<number>, margin = 0) {
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (let i = 0; i < data.length; i += 7) {
    const x = data[i]!,
      y = data[i + 1]!,
      z = data[i + 2]!;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }
  return {
    minX: minX - margin,
    maxX: maxX + margin,
    minZ: minZ - margin,
    maxZ: maxZ + margin,
    minY,
    maxY,
  };
}
const continentBounds = outlines.rings.map((poly) => ({
  minX: Math.min(...poly.map((v) => v[0])),
  maxX: Math.max(...poly.map((v) => v[0])),
  minZ: Math.min(...poly.map((v) => v[1])),
  maxZ: Math.max(...poly.map((v) => v[1])),
}));
const onLand = (x: number, z: number) =>
  continentBounds.some(
    (a, i) => inRect(x, z, a) && inside(x, z, outlines.rings[i]!),
  );
function buildStation(
  m: Mesh,
  x: number,
  z: number,
  i: number,
  floor = elevation,
) {
  const from = m.data.length,
    base = floor(x, z);
  station(
    m,
    x,
    z,
    i,
    (u, v) =>
      base +
      (floor(x + (u - x) * siteScale, z + (v - z) * siteScale) - base) /
        siteScale,
  );
  for (let k = from; k < m.data.length; k += 7) {
    m.data[k] = x + (m.data[k]! - x) * siteScale;
    m.data[k + 1] = base + (m.data[k + 1]! - base) * siteScale;
    m.data[k + 2] = z + (m.data[k + 2]! - z) * siteScale;
  }
}
function sightBuilder(m: Mesh, x: number, z: number, h: number): SightBuilder {
  const hex = (c: string) => (c.startsWith("#") ? c.slice(1) : c);
  const adapter: SightBuilder & {
    face: (a: V, b: V, c: V, hex: string) => void;
  } = {
    box: (a, y, b, w, t, d, c) => box(m, x + a, h + y, z + b, w, t, d, hex(c)),
    cone: (a, y, b, rx, rz, t, c, n, top) =>
      cone(m, x + a, h + y, z + b, rx, rz, t, hex(c), n, top),
    rounded: (a, y, b, w, t, d, r, c) =>
      rounded(m, x + a, h + y, z + b, w, t, d, r, hex(c)),
    face: (a, b, c, paint) =>
      tri(
        m,
        [x + a[0], h + a[1], z + a[2]],
        [x + b[0], h + b[1], z + b[2]],
        [x + c[0], h + c[1], z + c[2]],
        col(hex(paint)),
      ),
    beam: (ax, ay, az, bx, by, bz, width, c) => {
      const a: V = [x + ax, h + ay, z + az],
        b: V = [x + bx, h + by, z + bz];
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        len = Math.hypot(dx, dy, dz);
      if (len < 1e-5) return;
      const cross = (u: V, v: V): V => [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ];
      const d: V = [dx / len, dy / len, dz / len],
        side = cross(d, Math.abs(d[1]) > 0.88 ? [1, 0, 0] : [0, 1, 0]);
      const mag = Math.hypot(...side),
        v1: V = [side[0] / mag, side[1] / mag, side[2] / mag],
        v2 = cross(d, v1);
      const offsets = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const;
      const edge = (p: V, [u, v]: readonly [number, number]): V => [
        p[0] + ((u * v1[0] + v * v2[0]) * width) / 2,
        p[1] + ((u * v1[1] + v * v2[1]) * width) / 2,
        p[2] + ((u * v1[2] + v * v2[2]) * width) / 2,
      ];
      const q = offsets.map((o) => edge(a, o)),
        r = offsets.map((o) => edge(b, o)),
        paint = col(hex(c));
      for (let k = 0; k < 4; k++)
        quad(m, q[k]!, q[(k + 1) % 4]!, r[(k + 1) % 4]!, r[k]!, paint);
      quad(m, q[0]!, q[1]!, q[2]!, q[3]!, paint);
      quad(m, r[3]!, r[2]!, r[1]!, r[0]!, paint);
    },
  };
  return adapter;
}
function buildSatellite(
  m: Mesh,
  x: number,
  z: number,
  i: number,
  id: 1 | 2,
  floor = elevation,
) {
  addSatelliteSight(sightBuilder(m, x, z, floor(x, z) + 0.045), i, id);
}

function districtScenery(m: Mesh, floor: (x: number, z: number) => number) {
  for (const path of districtTracks) {
    const track = dense(path, 0.14);
    ribbon(m, track, 0.205, col("8d805f"), 0.075, floor);
    ribbon(m, track, 0.148, col("c2b17f"), 0.1, floor);
  }
  return district.map(({ at: [x, z] }, i) => {
    const plot = districtPlots[i]!;
    const heights = Array.from(
      { length: 5 },
      (_, k) => x + (k / 2 - 1) * plot.width,
    ).flatMap((u) =>
      Array.from({ length: 5 }, (_, k) =>
        floor(u, z + (k / 2 - 1) * plot.depth),
      ),
    );
    // Seat each larger campus on live terrain; both side buildings share a
    // level walking surface without a floating base or climbing the roadway.
    const low = Math.min(...heights) - 0.03,
      top = Math.max(...heights) + 0.033;
    const start = m.data.length;
    rounded(
      m,
      x,
      low,
      z,
      plot.width * 2,
      top - low,
      plot.depth * 2,
      plot.corner,
      plot.grade,
    );
    rounded(
      m,
      x,
      top - 0.02,
      z,
      plot.width * 1.987,
      0.04,
      plot.depth * 1.982,
      plot.corner,
      plot.paving,
    );
    // Low flush crossing joins the main footpath to open space between wings.
    rounded(
      m,
      x,
      top + 0.019,
      z + plot.depth - 0.46,
      0.77,
      0.016,
      1.02,
      0.055,
      plot.walk,
    );
    quad(
      m,
      [x - 0.34, top + 0.032, z + plot.depth - 0.12],
      [x + 0.34, top + 0.032, z + plot.depth - 0.12],
      [
        x + 0.34,
        floor(x + 0.34, z + plot.depth + 0.44) + 0.105,
        z + plot.depth + 0.44,
      ],
      [
        x - 0.34,
        floor(x - 0.34, z + plot.depth + 0.44) + 0.105,
        z + plot.depth + 0.44,
      ],
      col(plot.walk),
      true,
    );
    addDistrictSight(sightBuilder(m, x, z, top + 0.045), i);
    return extents(m.data.slice(start));
  });
}
export function landmarkMeshBounds() {
  return routePoints.map((_, i) => {
    const probe = mesh();
    buildStation(probe, 0, 0, i);
    const b = extents(probe.data, 0.25);
    if (i === 2) {
      b.maxX = Math.max(b.maxX, 1.94 * siteScale);
      b.maxZ = Math.max(b.maxZ, 1.27 * siteScale);
    }
    return b;
  });
}
// Preserve the surveyed map locations and vegetation exclusions after replacing
// geometry. These X/Z envelopes are the release's already-audited plot reservations.
export const originalStopPlotReserves: Partial<Record<number, Bounds>> = {
  0: { minX: -1.7018, maxX: 2.1105, minZ: -1.1894, maxZ: 1.5279500000000001 },
  1: { minX: -2.0312, maxX: 2.1105, minZ: -1.1894, maxZ: 1.2504 },
  3: { minX: -1.7018, maxX: 2.1105, minZ: -1.0430000000000001, maxZ: 1.5005 },
  4: { minX: -1.7018, maxX: 2.1654, minZ: -1.287, maxZ: 1.5493 },
  5: { minX: -1.8664999999999998, maxX: 2.1105, minZ: -1.4395, maxZ: 1.65666 },
  6: { minX: -1.7018, maxX: 2.1105, minZ: -1.036656, maxZ: 1.55418 },
};
export function measureSites() {
  return placementFor(
    landmarkMeshBounds().map((b, i) => ({
      ...b,
      ...originalStopPlotReserves[i],
    })),
    routePoints,
    pathPoints,
    previousLandmarkOffsets,
    onLand,
    1.75,
  );
}
export function measureSatelliteSites(primary = measureSites()) {
  const models = routePoints.flatMap((_, i) =>
    ([1, 2] as const).map((id) => {
      const m = mesh();
      buildSatellite(m, 0, 0, i, id);
      return extents(m.data, 0.21);
    }),
  );
  const anchors = primary.flatMap((s) => [s.at, s.at]);
  const preferences = primary.flatMap((_s, i) =>
    i % 2
      ? ([
          [-1, -1],
          [1, 1],
        ] as XZ[])
      : ([
          [1, -1],
          [-1, 1],
        ] as XZ[]),
  );
  return placementFor(models, anchors, pathPoints, preferences, onLand, 1.75, {
    minRadius: 2.7,
    maxRadius: 7.9,
    occupied: primary,
    margin: 0.61,
  });
}
/** Leave room for the complete parked vehicle at both waterfront termini. */
export function waterfrontPark(u: number, footprint: Bounds) {
  if (u > 0.08 && u < 0.92) return u;
  const inland = u < 0.5 ? 1 : -1;
  const endInset = 1.08 / road.length;
  for (let i = 0; i <= 48; i++) {
    const t = clamp(u + inland * i * 0.0019, endInset, 1 - endInset);
    // A shoreline turnout must safely hold either direction's right lane.
    // Keep the stricter original footprint reserve even though the model now fits its lane.
    if (
      [false, true].every((reverse) => {
        const p = road.vehicleAt(t, reverse),
          c = Math.cos(p.angle),
          e = Math.sin(p.angle),
          reserve = 1.47;
        return [footprint.minX - 0.09, footprint.maxX + 0.09].every((x) =>
          [footprint.minZ - 0.09, footprint.maxZ + 0.09].every((z) =>
            onLand(
              p.x + (x * c - z * e) * reserve,
              p.z + (x * e + z * c) * reserve,
            ),
          ),
        );
      })
    )
      return t;
  }
  return clamp(u, endInset, 1 - endInset);
}
// Spatial bins are built once and query the same triangle heights sent to the GPU.
function triangleFloor(
  vertices: V[],
  indices: Uint16Array,
  fallback = elevation,
) {
  const bins = new Map<number, number[]>();
  const cell = (v: number) => Math.floor(v / 2);
  const key = (x: number, z: number) => x * 128 + z;
  for (let j = 0; j < indices.length; j += 3) {
    const a = vertices[indices[j]!]!,
      b = vertices[indices[j + 1]!]!,
      c = vertices[indices[j + 2]!]!;
    for (
      let x = cell(Math.min(a[0], b[0], c[0]));
      x <= cell(Math.max(a[0], b[0], c[0]));
      x++
    ) {
      for (
        let z = cell(Math.min(a[2], b[2], c[2]));
        z <= cell(Math.max(a[2], b[2], c[2]));
        z++
      ) {
        const k = key(x, z),
          list = bins.get(k);
        if (list) list.push(j);
        else bins.set(k, [j]);
      }
    }
  }
  const sample = (x: number, z: number) => {
    // Adjacent land pieces can overlap narrowly. Match the upper visible face.
    let upper = -Infinity;
    for (const j of bins.get(key(cell(x), cell(z))) || []) {
      const a = vertices[indices[j]!]!,
        b = vertices[indices[j + 1]!]!,
        c = vertices[indices[j + 2]!]!;
      const bx = b[0] - a[0],
        bz = b[2] - a[2],
        cx = c[0] - a[0],
        cz = c[2] - a[2];
      const d = bx * cz - bz * cx;
      if (Math.abs(d) < 1e-9) continue;
      const u = ((x - a[0]) * cz - (z - a[2]) * cx) / d,
        v = (bx * (z - a[2]) - bz * (x - a[0])) / d;
      if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001)
        upper = Math.max(upper, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]));
    }
    return upper > -Infinity ? upper : undefined;
  };
  const floor = (x: number, z: number) => sample(x, z) ?? fallback(x, z);
  function pavementLift(road: Triangle) {
    const xx = road.map((p) => p[0]),
      zz = road.map((p) => p[2]);
    const minX = Math.min(...xx),
      maxX = Math.max(...xx),
      minZ = Math.min(...zz),
      maxZ = Math.max(...zz);
    let lift = 0;
    for (let x = cell(minX); x <= cell(maxX); x++)
      for (let z = cell(minZ); z <= cell(maxZ); z++) {
        for (const i of bins.get(key(x, z)) ?? []) {
          const a = vertices[indices[i]!]!,
            b = vertices[indices[i + 1]!]!,
            c = vertices[indices[i + 2]!]!;
          if (
            Math.max(a[0], b[0], c[0]) < minX ||
            Math.min(a[0], b[0], c[0]) > maxX ||
            Math.max(a[2], b[2], c[2]) < minZ ||
            Math.min(a[2], b[2], c[2]) > maxZ
          )
            continue;
          lift = Math.max(lift, overlapLift(road, [a, b, c]));
        }
      }
    return lift;
  }
  return Object.assign(floor, { pavementLift, sample });
}
type AtlasFloor = ReturnType<typeof triangleFloor>;
function joinFloor(highway: AtlasFloor, outer: AtlasFloor) {
  return (x: number, z: number) => {
    const y = Math.max(
      highway.sample(x, z) ?? -Infinity,
      outer.sample(x, z) ?? -Infinity,
    );
    return Number.isFinite(y) ? y : regionalFloor(x, z);
  };
}
function makeGround(
  atlas: ReturnType<typeof decodeContinentalTerrain>,
  sites: Footprint[],
  satellites: Footprint[],
  outer: V[],
  districtFloor: AtlasFloor,
  vs: V[],
  floor: AtlasFloor,
) {
  const { states, neighbors } = atlas;
  const { order: ids } = states;
  const branchFloor = joinFloor(floor, districtFloor);
  const m = mesh();
  m.surface = 1;
  // Tiling the plate makes its projected depth robust even in the nearest clamp band.
  const step = 6;
  const { halfX, halfZ } = DRAW_BOARD;
  const seaTint = col("ded1a6");
  for (let x = -halfX; x < halfX; x += step)
    for (let z = -halfZ; z < halfZ; z += step) {
      const u = Math.min(halfX, x + step),
        v = Math.min(halfZ, z + step);
      quad(
        m,
        [x, UV_BOARD.y, z],
        [u, UV_BOARD.y, z],
        [u, UV_BOARD.y, v],
        [x, UV_BOARD.y, v],
        seaTint,
        true,
      );
    }
  m.surface = 0.91;
  for (let i = 0; i < neighbors.order.length; i += 3) {
    const a = outer[neighbors.order[i]!]!,
      b = outer[neighbors.order[i + 1]!]!,
      c = outer[neighbors.order[i + 2]!]!;
    const x = (a[0] + b[0] + c[0]) / 3,
      z = (a[2] + b[2] + c[2]) / 3;
    tri(m, a, b, c, terrain(x, z, (a[1] + b[1] + c[1]) / 3));
  }
  // Add low-density scenery to the additional geographic land without competing
  // with the eight existing stop clusters. Place on the actual rendered face.
  m.surface = 0;
  for (let i = 0; i < neighbors.order.length; i += 3) {
    const a = outer[neighbors.order[i]!]!,
      b = outer[neighbors.order[i + 1]!]!,
      c = outer[neighbors.order[i + 2]!]!;
    const x = (a[0] * 3 + b[0] * 2 + c[0]) / 6,
      z = (a[2] * 3 + b[2] * 2 + c[2]) / 6;
    if (
      z > -23 ||
      z < -71 ||
      x < -67 ||
      x > 67 ||
      noise(x, z) < 0.943 ||
      Math.sin(x * 0.26 + z * 0.49) + Math.cos(z * 0.22 + x * 0.41) < -0.25
    )
      continue;
    if (
      roadTouches(
        { minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.5, maxZ: z + 0.5 },
        districtSpurCenterline,
        1.25,
      )
    )
      continue;
    const y = (a[1] * 3 + b[1] * 2 + c[1]) / 6;
    if (
      district.some(({ at: [u, v] }, i) => {
        const plot = districtPlots[i]!;
        return (
          Math.abs(x - u) < plot.width + 0.54 &&
          Math.abs(z - v) < plot.depth + 0.54
        );
      })
    )
      continue;
    const h = 0.37 + 0.37 * noise(z, x),
      r = 0.19 + 0.22 * h;
    cone(m, x, y, z, r, r * 0.84, h * 0.88, "667951", 6, 0.04);
    cone(
      m,
      x - 0.08,
      y + h * 0.37,
      z,
      r * 0.68,
      r * 0.61,
      h * 0.76,
      "71845c",
      6,
      0.04,
    );
  }
  m.surface = 0.89;
  for (let i = 0; i < ids.length; i += 3) {
    const a = vs[ids[i]!]!,
      b = vs[ids[i + 1]!]!,
      c = vs[ids[i + 2]!]!,
      x = (a[0] + b[0] + c[0]) / 3,
      z = (a[2] + b[2] + c[2]) / 3;
    m.surface = 0;
    tri(
      m,
      [a[0] + 0.36, 0.37, a[2] + 0.48],
      [b[0] + 0.36, 0.37, b[2] + 0.48],
      [c[0] + 0.36, 0.37, c[2] + 0.48],
      col("887957"),
      true,
    );
    m.surface = 0.89;
    tri(m, a, b, c, terrain(x, z, (a[1] + b[1] + c[1]) / 3));
  }
  m.surface = 0;
  for (const p of outlines.rings) {
    const q = dense([...p, p[0]!] as XZ[], 1);
    ribbon(m, q, 0.026, col("837c55"), 0.085);
    for (let i = 1; i < q.length; i++) {
      const [x, z] = q[i - 1]!,
        [u, v] = q[i]!,
        y = elevation(x, z),
        h = elevation(u, v);
      quad(m, [x, 0.13, z], [u, 0.13, v], [u, h, v], [x, y, z], col("b29d76"));
    }
  }
  road.emit(
    floor,
    (a, b, c, d, paint) =>
      quad(m, a, b, c, d, col(districtJunctionPaint(paint, a, b, c, d)), true),
    floor.pavementLift,
  );
  districtSpur.emit(
    branchFloor,
    (a, b, c, d, paint) => quad(m, a, b, c, d, col(paint), true),
    (face) =>
      Math.max(floor.pavementLift(face), districtFloor.pavementLift(face)),
    (x, z) => road.deckAt(DISTRICT_JUNCTION_U, x, z),
  );
  // The two grounded columns frame (never obstruct) the paved arrival.
  const { x: gateX, z: gateZ, angle: gateAngle } = meadowGate;
  const deck =
    districtSpur.deckAt(DISTRICT_GATE_U, gateX, gateZ) ??
    branchFloor(gateX, gateZ) + ROAD_SURFACE_LIFT;
  const roof = deck + 2.17;
  const gx = Math.sin(gateAngle),
    gz = Math.cos(gateAngle);
  const oldTransform = m.t;
  m.t = [gateX, 0, gateZ, gateAngle];
  for (const side of [-1, 1]) {
    const offset = side * 1.48;
    const y = branchFloor(gateX - gx * offset, gateZ + gz * offset);
    rounded(
      m,
      0,
      y - 0.04,
      offset,
      0.39,
      roof - y + 0.11,
      0.36,
      0.048,
      "ae9771",
    );
    rounded(m, 0, y - 0.035, offset, 0.54, 0.14, 0.52, 0.055, "bfad83");
    rounded(m, 0, roof - 0.04, offset, 0.48, 0.15, 0.45, 0.041, "d0b179");
    box(m, 0, roof + 0.11, offset, 0.16, 0.14, 0.16, "e2bd62");
  }
  rounded(m, 0, roof, -0.002, 0.24, 0.38, 3.35, 0.06, "849071");
  rounded(m, -0.139, roof + 0.049, 0, 0.062, 0.26, 2.99, 0.026, "e0c38d");
  rounded(m, 0.139, roof + 0.049, 0, 0.062, 0.26, 2.99, 0.026, "d7bd88");
  m.t = oldTransform;
  const [signX, signZ] = eastJunctionSign;
  const signY = branchFloor(signX, signZ);
  for (const dx of [-0.31, 0.31])
    box(m, signX + dx, signY, signZ, 0.035, 0.77, 0.035, "795f44");
  rounded(m, signX, signY + 0.52, signZ, 0.93, 0.42, 0.08, 0.035, "8b9670");
  rounded(
    m,
    signX,
    signY + 0.555,
    signZ + 0.046,
    0.86,
    0.35,
    0.026,
    0.024,
    "e9d5a7",
  );
  let seed = 66;
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const allSites = [...sites, ...satellites];
  const pavedApproaches = routePoints.map(([x, z], i): XZ[] => {
    const [lx, lz] = sites[i]!.at;
    return [
      [x, z],
      [lx + (x - lx) * 0.34, lz + (z - lz) * 0.3],
      [lx, lz],
    ];
  });
  function scatterBlocked(x: number, z: number) {
    // Reserve the canopy/rock envelope, not just its origin; roadsides stay legible at inspection zoom.
    const base = {
      minX: x - 0.62,
      maxX: x + 0.62,
      minZ: z - 0.62,
      maxZ: z + 0.62,
    };
    return (
      roadTouches(base, pathPoints, ROAD_OUTER_HALF + 0.42) ||
      roadTouches(base, districtSpurCenterline, ROAD_OUTER_HALF + 0.42) ||
      satellites.some((site, i) =>
        roadTouches(base, [sites[Math.floor(i / 2)]!.at, site.at], 0.2),
      ) ||
      pavedApproaches.some((path) => roadTouches(base, path, 0.22))
    );
  }
  for (let k = 0; k < 3700; k++) {
    const x = rand() * 98 - 50,
      z = rand() * 59 - 31;
    if (
      !onLand(x, z) ||
      scatterBlocked(x, z) ||
      allSites.some((site) => inRect(x, z, site.limits, 0.58))
    )
      continue;
    const y = elevation(x, z);
    const grove =
      Math.sin(x * 0.41 + Math.sin(z * 0.81) * 1.3) +
      Math.cos(z * 0.41 + x * 0.22) +
      Math.sin(x * 1.21 - z * 0.52) * 0.35;
    const woodZone =
      (z < 3 && (x > -19 || x < -32)) ||
      (x > 2 && z < 12) ||
      (x < -9 && z < -8);
    if (woodZone && grove > 0.28 && rand() > 0.12) {
      const h = 0.56 + rand() * 1.23,
        conifer = z < -9 && x < -9;
      shade(m, x, z, h * 0.28, h * 1.65, "656e46");
      box(m, x, y, z, 0.09, h * 0.46, 0.1, "756442");
      if (conifer) {
        cone(m, x, y + 0.16, z, h * 0.39, h * 0.32, h * 0.72, "677a54", 7);
        cone(m, x, y + 0.41 * h, z, h * 0.28, h * 0.25, h * 0.65, "74865d", 7);
      } else {
        const leaf = ["677441", "78864d", "4f653c", "808750"][k % 4]!;
        crown(m, x, y + h * 0.32, z, h * 0.44, h * 0.83, leaf);
        crown(
          m,
          x - h * 0.25,
          y + h * 0.33,
          z + h * 0.08,
          h * 0.29,
          h * 0.53,
          leaf,
        );
      }
    } else if (x < -17 && z > -3 && z < 12 && grove > 1.2 && rand() < 0.55) {
      const ht = 0.4 + rand() * 1.15;
      shade(m, x, z, 0.5, ht * 1.55, "a9784e");
      cone(m, x, y - 0.03, z, 0.7, 0.48, ht * 0.48, "b3734c", 6, 0.8);
      cone(m, x, y + ht * 0.44, z, 0.53, 0.38, ht * 0.5, "a96742", 6, 0.85);
      cone(m, x, y + ht * 0.9, z, 0.48, 0.31, ht * 0.13, "c18a59", 6, 0.86);
    } else if (z > 4 && x < -12 && rand() < 0.35) {
      cone(m, x, y, z, 0.12, 0.09, 0.42 + rand() * 0.35, "777e4b", 5, 0.78);
      box(m, x + 0.09, y + 0.21, z, 0.16, 0.1, 0.09, "697747");
    } else if (y > 2.7 && rand() < 0.2)
      cone(m, x, y - 0.1, z, 0.36, 0.2, 0.44, "958873", 5, 0.16);
    else if (Math.abs(x) < 15 && rand() < 0.15) {
      const tint = ["af9c64", "c5a36c", "9b9e65", "c8b281"][k % 4]!;
      const w = 0.4 + rand() * 0.9,
        d = 0.2 + rand() * 0.47;
      const a: V = [x, elevation(x, z) + 0.06, z],
        b: V = [x + w, elevation(x + w, z) + 0.06, z],
        c: V = [x + w, elevation(x + w, z + d) + 0.06, z + d],
        e: V = [x, elevation(x, z + d) + 0.06, z + d];
      quad(m, a, b, c, e, col(tint), true);
    }
  }
  routePoints.forEach(([x, z], i) => {
    const [lx, lz] = sites[i]!.at;
    // Short unpaved shoulder from the highway to the miniature, clear of the moving camper.
    ribbon(
      m,
      dense(
        [
          [x, z],
          [lx + (x - lx) * 0.34, lz + (z - lz) * 0.3],
          [lx, lz],
        ],
        0.27,
      ),
      0.098,
      col("b3a073"),
      0.064,
      floor,
    );
    const b = sites[i]!.limits;
    const dx = (b.maxX + b.minX) / 2,
      dz = (b.maxZ + b.minZ) / 2;
    footprint(
      m,
      dx,
      dz,
      (b.maxX - b.minX) * 0.54,
      (b.maxZ - b.minZ) * 0.555,
      floor,
    );
    buildStation(m, lx, lz, i, i === 2 ? elevation : floor);
  });
  satellites.forEach((s, k) => {
    const site = sites[Math.floor(k / 2)]!;
    ribbon(m, dense([site.at, s.at], 0.21), 0.064, col("b3a07a"), 0.067, floor);
    buildSatellite(
      m,
      s.at[0],
      s.at[1],
      Math.floor(k / 2),
      k % 2 === 0 ? 1 : 2,
      floor,
    );
  });
  const districtBounds = districtScenery(m, districtFloor);
  return { vertices: new Float32Array(m.data), floor, districtBounds };
}
function tire(m: Mesh, x: number, y: number, z: number, r: number, w: number) {
  const co = col("343e3b");
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12,
      b = ((i + 1) * TAU) / 12,
      va = (t: number, d: number): V => [
        x + r * Math.cos(t),
        y + r * Math.sin(t),
        z + d,
      ];
    quad(m, va(a, -w / 2), va(b, -w / 2), va(b, w / 2), va(a, w / 2), co);
    for (const sign of [-1, 1]) {
      tri(
        m,
        [x, y, z + (sign * w) / 2],
        va(a, (sign * w) / 2),
        va(b, (sign * w) / 2),
        co,
      );
      tri(
        m,
        [x, y, z + sign * (w / 2 + 0.007)],
        [
          x + r * 0.52 * Math.cos(a),
          y + r * 0.52 * Math.sin(a),
          z + sign * (w / 2 + 0.007),
        ],
        [
          x + r * 0.52 * Math.cos(b),
          y + r * 0.52 * Math.sin(b),
          z + sign * (w / 2 + 0.007),
        ],
        col("e4d9b8"),
      );
    }
  }
}
function makeVehicle(id: number) {
  const m = mesh();
  for (const xx of [-0.6, 0.66])
    for (const zz of [-0.43, 0.43]) tire(m, xx, 0.28, zz, 0.25, 0.15);
  const c = ["e9a52e", "8b9e79", "bb4d38"][id]!;
  box(m, 0, 0.3, 0, 1.98, 0.56, 0.83, c);
  if (id === 0) {
    box(m, -0.08, 0.83, 0, 1.72, 0.44, 0.8, "f3ddaf");
    for (const z of [-0.409, 0.409])
      for (let k = 0; k < 3; k++)
        box(m, -0.61 + k * 0.46, 0.91, z, 0.35, 0.24, 0.025, "506d72");
    box(m, 0.797, 0.89, 0, 0.024, 0.29, 0.63, "61838c");
    box(m, -0.08, 1.25, 0, 1.74, 0.08, 0.85, "d7cead");
    box(m, -0.4, 1.34, 0, 0.66, 0.14, 0.57, "b8a78a");
  }
  if (id === 1) {
    box(m, -0.12, 0.84, 0, 1.34, 0.43, 0.78, "819777");
    box(m, -0.12, 1.25, 0, 1.33, 0.085, 0.83, "d6cba8");
    for (const z of [-0.398, 0.398])
      for (let k = 0; k < 2; k++)
        box(m, -0.47 + k * 0.62, 0.9, z, 0.48, 0.24, 0.02, "486572");
    box(m, 0.559, 0.88, 0, 0.04, 0.3, 0.62, "5e7d80");
  }
  if (id === 2) {
    box(m, -0.16, 0.86, 0, 0.66, 0.1, 0.64, "4c3c30");
    box(m, 0.16, 0.93, 0, 0.065, 0.29, 0.67, "7f9d9a");
    for (const z of [-0.22, 0.22])
      box(m, -0.3, 0.9, z, 0.1, 0.25, 0.21, "b98c5f");
    box(m, 0.67, 0.84, 0, 0.62, 0.06, 0.73, "cc6549");
  }
  for (const z of [-0.28, 0.28])
    box(m, 1.007, 0.59, z, 0.04, 0.12, 0.16, "ffdf82");
  box(m, 1.0, 0.31, 0, 0.09, 0.09, 0.83, "c1bf9c");
  return new Float32Array(m.data);
}
export type Pin = { x: number; y: number; hidden: boolean; labelLeft?: true };
export type WorldSoundFrame = {
  pan: number;
  speed: number;
  proximity: number;
  stop: number;
  vehicle: number;
};
export async function createWorld(
  canvas: HTMLCanvasElement,
  pins: (p: Pin[]) => void,
  nointro: boolean,
  mode: (m: string) => void,
  signal: AbortSignal,
  onTravel: (seconds: number) => void = () => {},
  onSoundFrame?: (frame: WorldSoundFrame) => void,
  projectPins?: (p: Pin[]) => void,
  onDistrictTravel?: (state: DistrictTravel) => void,
): Promise<WorldHandle> {
  const response = await fetch(RELIEF_URL, { signal });
  if (!response.ok) throw Error("Atlas unavailable");
  const af = await response.arrayBuffer();
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  const atlas = decodeContinentalTerrain(af);
  const regionVertices = terrainPoints(atlas.neighbors, regionalFloor);
  const districtFloor = triangleFloor(
    regionVertices,
    atlas.neighbors.order,
    regionalFloor,
  );
  const stateVertices = terrainPoints(atlas.states, elevation);
  const mainFloor = triangleFloor(stateVertices, atlas.states.order, elevation);
  const branchFloor = joinFloor(mainFloor, districtFloor);
  let gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      depth: true,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    }),
    ctx: CanvasRenderingContext2D | null = null;
  const image = new Image();
  image.decoding = "async";
  image.src = SURFACE_URL;
  const textureReady = image
    .decode()
    .then(() => true)
    .catch(() => false);
  const target: Cam = {
      x: -7 * WORLD_SCALE,
      z: 1.8 * WORLD_SCALE,
      scale: 1,
      yaw: -0.055,
      pitch: 0.88,
    },
    cam = { ...target };
  const sampleFloor = mainFloor;
  let sites: Footprint[] = [],
    satellites: Footprint[] = [];
  let solidBounds: ReturnType<typeof extents>[] = [];
  let districtBounds: ReturnType<typeof extents>[] = [];
  let activeStop = -1,
    districtView = -2,
    closeUp = false,
    overviewActive = false;
  let vehicleBounds: ReturnType<typeof extents>[] = [];
  const ownerVehicles = new Map<
    number,
    {
      id: string;
      buf: WebGLBuffer;
      indices: WebGLBuffer;
      finish: WebGLBuffer | null;
      count: number;
      bounds: VehicleBounds;
    }
  >();
  // A labelled pin needs its complete text width in the collision solver.
  const stateLabelWidths = stops.map(({ region }) => 10 + region.length * 7);
  let guideBounds: Bounds | null = null;
  const pendingVehicles = new Set<number>();
  const vehicleLoading = new AbortController();
  let terminalFootprint: Bounds = vehicleParkingEnvelope;
  let textureLoaded = false;
  textureReady.then((ok) => {
    textureLoaded = ok;
    if (!destroyed && !signal.aborted) redraw();
  });
  let width = 100,
    height = 100,
    factor = 1,
    pixel = 1,
    frame = 0,
    last = 0,
    first = true,
    destroyed = false,
    current = waterfrontPark(0, terminalFootprint),
    targetU = 0,
    fromU = 0,
    start = 0,
    ride = 0,
    rideElapsed = 0,
    spurU: number | null = null,
    branchTravel: DistrictTravel = "highway",
    turnPose: RoadPose | null = null,
    highwayTurn: ActiveTurn | null = null,
    branch: {
      trip: DistrictTrip;
      elapsed: number;
      distance: number;
      launch: ActiveTurn | null;
      mid: Turnaround | null;
      // An exit merges eastbound. Finish the physical return, then leave
      // the Chicago turnaround for the selected state in the correct lane.
      nextStop: number | null;
    } | null = null,
    lastSeconds = 0,
    following = false,
    which = 0,
    heading = 0,
    laneOffset = ROAD_LANE_CENTER,
    laneStart = ROAD_LANE_CENTER,
    rotorUntil = 0,
    rotorStarted = 0,
    rotorAngle = 0.24;
  let landmarkFrame: ReturnType<typeof setTimeout> | undefined;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let waterTimer: ReturnType<typeof setTimeout> | undefined;
  let lakeClock = 0;
  let lastLakeSample: number | undefined;
  let waterClockU: WebGLUniformLocation | null = null;
  function stopLakeHeartbeat() {
    clearTimeout(waterTimer);
    waterTimer = undefined;
    lastLakeSample = undefined;
  }
  function canAnimateLake() {
    return (
      !!gl &&
      !gl.isContextLost() &&
      textureLoaded &&
      !destroyed &&
      !document.hidden &&
      !reducedMotion.matches &&
      (districtView >= -1 || (branch !== null && spurU !== null)) &&
      !canvas.closest(".ff-map")?.classList.contains("ff-map-asleep") &&
      lakeInFrame(project, width, height)
    );
  }
  let terrainBuffer: WebGLBuffer | null = null,
    terrainCount = 0,
    rotor: { buf: WebGLBuffer | null; count: number } | null = null,
    vehiclesB: { buf: WebGLBuffer | null; count: number }[] = [],
    program: WebGLProgram | null = null;
  let tex: WebGLTexture | null = null,
    mat = 0,
    finishLocation = -1;
  let position = 0,
    color = 0,
    u = {
      cam: null,
      cs: null,
      model: null,
      scale: null,
      eye: null,
      shadow: null,
      twist: null,
      rideView: null,
    } as Record<
      | "cam"
      | "cs"
      | "model"
      | "scale"
      | "eye"
      | "shadow"
      | "twist"
      | "rideView",
      WebGLUniformLocation | null
    >;
  const shaders: WebGLShader[] = [];
  if (gl) {
    const g = gl;
    const vs = `${vehicleFinishVertexDeclarations}attribute vec3 p;attribute vec3 c;attribute float material;varying float surface;varying vec2 uv;uniform vec4 cam,cs,model,scale;uniform vec3 eye;uniform vec4 twist;uniform float shadow;varying vec3 color;void main(){vec3 q=p*model.w;q.yz=vec2(q.y*twist.z+q.z*twist.w,q.z*twist.z-q.y*twist.w);q.xy=vec2(q.x*twist.x-q.y*twist.y,q.x*twist.y+q.y*twist.x);float x=q.x*scale.z-q.z*scale.w;float z=q.x*scale.w+q.z*scale.z;q=vec3(x,q.y,z)+model.xyz;if(shadow>.5){q=vec3(q.x+1.2,-1.1,q.z+1.2);}float a=q.x-cam.x,b=q.z-cam.y;float rx=a*cs.x-b*cs.y,db=a*cs.y+b*cs.x;float ry=q.y*cs.z-db*cs.w;float dep=db*cs.z+q.y*cs.w;float w=max(.27,1.0-dep*.0072);gl_Position=vec4(rx*scale.x,ry*scale.y,-w*dep/(abs(dep)+50.0),w);color=shadow>.5?eye:c;surface=material;${vehicleFinishVertex}uv=vec2((p.x+${UV_BOARD.halfX}.0)/${UV_BOARD.halfX * 2}.0,(p.z+${UV_BOARD.halfZ}.0)/${UV_BOARD.halfZ * 2}.0);}`;
    const fs = `precision mediump float;${vehicleFinishFragmentDeclarations}varying vec3 color;varying float surface;varying vec2 uv;uniform sampler2D tex;uniform float texOk;${lakeFragment}void main(){vec3 paint=color;if(surface>0.0 && texOk>.5){vec3 land=texture2D(tex,uv).rgb;float light=.84+.22*dot(color,vec3(.33));if(surface>.975){float sea=atlasWaterMask(land);vec3 paper=mix(vec3(.88,.78,.57),vec3(.55,.40,.28),smoothstep(.37,.70,uv.y));vec3 waterBase=mix(land,vec3(.21,.38,.58),.28);vec3 water=sea>.001?atlasLake(uv,waterBase):waterBase;paint=mix(mix(paper,land,.14),water,sea);}else{float west=(1.0-smoothstep(.27,.54,uv.x))*smoothstep(.33,.53,uv.y);vec3 pigment=land*vec3(1.01,.98,.94)+west*vec3(.065,-.036,-.074);paint=mix(color,pigment*light,surface);} }${vehicleFinishFragment}gl_FragColor=vec4(paint,1.0);}`;
    function shader(t: number, s: string) {
      const sh = g.createShader(t)!;
      g.shaderSource(sh, s);
      g.compileShader(sh);
      if (!g.getShaderParameter(sh, g.COMPILE_STATUS))
        throw Error("Atlas shader");
      shaders.push(sh);
      return sh;
    }
    program = g.createProgram()!;
    g.attachShader(program, shader(g.VERTEX_SHADER, vs));
    g.attachShader(program, shader(g.FRAGMENT_SHADER, fs));
    g.linkProgram(program);
    if (!g.getProgramParameter(program, g.LINK_STATUS))
      throw Error("Atlas program");
    g.useProgram(program);
    waterClockU = g.getUniformLocation(program, "waterClock");
    position = g.getAttribLocation(program, "p");
    color = g.getAttribLocation(program, "c");
    mat = g.getAttribLocation(program, "material");
    finishLocation = g.getAttribLocation(program, "rideFinish");
    for (const k of [
      "cam",
      "cs",
      "model",
      "scale",
      "eye",
      "shadow",
      "twist",
      "rideView",
    ] as const)
      u[k] = g.getUniformLocation(program, k);
    const buffer = (data: Float32Array) => {
      const b = g.createBuffer();
      g.bindBuffer(g.ARRAY_BUFFER, b);
      g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW);
      return { buf: b, count: data.length / 7 };
    };
    sites = measureSites();
    satellites = measureSatelliteSites(sites);
    const groundData = makeGround(
      atlas,
      sites,
      satellites,
      regionVertices,
      districtFloor,
      stateVertices,
      mainFloor,
    );
    districtBounds = groundData.districtBounds;
    solidBounds = sites
      .map((p, i) => {
        const m = mesh();
        buildStation(m, p.at[0], p.at[1], i, i === 2 ? elevation : sampleFloor);
        return extents(m.data, 0.055);
      })
      .concat(
        satellites.map((p, k) => {
          const m = mesh();
          buildSatellite(
            m,
            p.at[0],
            p.at[1],
            Math.floor(k / 2),
            k % 2 === 0 ? 1 : 2,
            sampleFloor,
          );
          return extents(m.data, 0.035);
        }),
      );
    const ground = buffer(groundData.vertices);
    terrainBuffer = ground.buf;
    terrainCount = ground.count;
    const vehicleMeshes = [0, 1, 2].map(makeVehicle);
    vehicleBounds = vehicleMeshes.map((v) => extents(v));
    const fullFrame = {
      minX: Math.min(
        vehicleParkingEnvelope.minX,
        ...vehicleBounds.map((b) => b.minX),
      ),
      maxX: Math.max(
        vehicleParkingEnvelope.maxX,
        ...vehicleBounds.map((b) => b.maxX),
      ),
      minZ: Math.min(
        vehicleParkingEnvelope.minZ,
        ...vehicleBounds.map((b) => b.minZ),
      ),
      maxZ: Math.max(
        vehicleParkingEnvelope.maxZ,
        ...vehicleBounds.map((b) => b.maxZ),
      ),
    };
    terminalFootprint = fullFrame;
    current = waterfrontPark(0, fullFrame);
    vehiclesB = vehicleMeshes.map(buffer);
    rotor = buffer(windmillBlades());
    g.enable(g.DEPTH_TEST);
    g.depthFunc(g.LEQUAL);
    g.enableVertexAttribArray(position);
    g.enableVertexAttribArray(color);
    g.enableVertexAttribArray(mat);
    tex = g.createTexture();
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, tex);
    g.texImage2D(
      g.TEXTURE_2D,
      0,
      g.RGB,
      1,
      1,
      0,
      g.RGB,
      g.UNSIGNED_BYTE,
      new Uint8Array([195, 180, 130]),
    );
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.uniform1i(g.getUniformLocation(program, "tex"), 0);
    textureReady.then((ok) => {
      if (!ok || destroyed || signal.aborted) return;
      g.useProgram(program);
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(g.TEXTURE_2D, tex);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, image);
      g.uniform1f(g.getUniformLocation(program!, "texOk"), 1);
      redraw();
    });
  } else {
    ctx = canvas.getContext("2d");
  }
  function loadOwnerVehicle(n: number) {
    const g = gl;
    const asset = vehicleModels[n];
    if (
      !g ||
      g.isContextLost() ||
      !asset ||
      ownerVehicles.has(n) ||
      pendingVehicles.has(n)
    )
      return;
    pendingVehicles.add(n);
    void fetchVehicleMesh(vehicleModelUrl(asset), vehicleLoading.signal)
      .then(({ vertices, indices, count, bounds }) => {
        if (destroyed || signal.aborted || g.isContextLost()) return;
        const buf = g.createBuffer(),
          indexBuffer = g.createBuffer();
        if (!buf || !indexBuffer) {
          g.deleteBuffer(buf);
          g.deleteBuffer(indexBuffer);
          return;
        }
        g.bindBuffer(g.ARRAY_BUFFER, buf);
        g.bufferData(g.ARRAY_BUFFER, vertices, g.STATIC_DRAW);
        g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, indexBuffer);
        g.bufferData(g.ELEMENT_ARRAY_BUFFER, indices, g.STATIC_DRAW);
        if (
          g.getBufferParameter(g.ARRAY_BUFFER, g.BUFFER_SIZE) !==
            vertices.byteLength ||
          g.getBufferParameter(g.ELEMENT_ARRAY_BUFFER, g.BUFFER_SIZE) !==
            indices.byteLength
        ) {
          g.deleteBuffer(buf);
          g.deleteBuffer(indexBuffer);
          return;
        }
        // An optional GPU buffer failure only disables the clear coat, not the car.
        let finish = finishLocation < 0 ? null : g.createBuffer();
        if (finish) {
          const smoothNormals = buildVehicleFinish(vertices, indices);
          g.bindBuffer(g.ARRAY_BUFFER, finish);
          g.bufferData(g.ARRAY_BUFFER, smoothNormals, g.STATIC_DRAW);
          if (
            g.getBufferParameter(g.ARRAY_BUFFER, g.BUFFER_SIZE) !==
            smoothNormals.byteLength
          ) {
            g.deleteBuffer(finish);
            finish = null;
          }
        }
        ownerVehicles.set(n, {
          id: asset.id,
          buf,
          indices: indexBuffer,
          finish,
          count,
          bounds,
        });
        if (which === n) redraw();
      })
      .catch(() => {
        // A failed download or decode must not disable the live atlas or its original ride.
      })
      .finally(() => pendingVehicles.delete(n));
  }
  const mapFrame = () => ({
    width,
    height,
    factor,
    ...(gl ? {} : { depthCoefficient: 0 }),
  });
  const project = (x: number, y: number, z: number): XZ =>
    mapProject(cam, mapFrame(), x, y, z);
  function focusStop(n: number) {
    const [x, z] = routePoints[n]!;
    target.x = x * WORLD_SCALE;
    target.z = (z + (width < 650 ? 1.5 : 2.2)) * WORLD_SCALE;
    target.scale = width < 650 ? 1.65 : 2.07;
    target.pitch = 0.753;
    target.yaw = -0.12;
    constrainMap(target, mapFrame());
  }
  function focusDistrict(n: number) {
    const [x, z] = district[n]?.at ?? districtCenter;
    target.x = x * WORLD_SCALE;
    target.z =
      (z + (n >= 0 ? (width < 650 ? 0.95 : -0.15) : width < 650 ? 0.7 : 1.8)) *
      WORLD_SCALE;
    target.pitch = n >= 0 ? 0.76 : 0.91;
    target.yaw = n >= 0 ? -0.18 : -0.08;
    target.scale =
      n >= 0 ? (width < 650 ? 3.15 : 4.88) : width < 650 ? 0.9 : 1.94;
    constrainMap(target, mapFrame());
  }
  function vehiclePosition() {
    if (turnPose) return turnPose;
    const wheelLane = heading !== 0 ? -laneOffset : laneOffset;
    const p =
      spurU === null
        ? road.vehicleAt(current, heading !== 0, wheelLane)
        : districtSpur.vehicleAt(spurU, heading !== 0, wheelLane);
    return p;
  }
  function tireDeck(u: number, inSpur: boolean, x: number, z: number) {
    const roadDeck =
      !inSpur || u < 0.25
        ? road.deckAt(inSpur ? DISTRICT_JUNCTION_U : u, x, z)
        : undefined;
    return roadDeck ?? (inSpur ? districtSpur.deckAt(u, x, z) : undefined);
  }
  function makeTurn(
    from: RoadPose,
    u: number,
    onSpur: boolean,
    reverse: boolean,
  ): Turnaround | null {
    const track = onSpur ? districtSpur : road;
    const to = track.vehicleAt(u, reverse, ROAD_LANE_CENTER);
    const [axle, halfTrack, centre] = ownerVehicles.has(which)
      ? (tireContacts[which] ?? fallbackTireContact)
      : fallbackTireContact;
    const fitsAt = (parameter: number) => (p: RoadPose) => {
      if (!gl) return true;
      const c = Math.cos(p.angle),
        s = Math.sin(p.angle),
        k = ROAD_VEHICLE_MAX_SCALE;
      return [-1, 1].every((i) =>
        [-1, 1].every((j) => {
          const a = (i * axle + centre) * k,
            b = j * halfTrack * k;
          return (
            tireDeck(
              parameter,
              onSpur,
              p.x + a * c - b * s,
              p.z + a * s + b * c,
            ) !== undefined
          );
        }),
      );
    };
    return planRoadTurnaround(
      track,
      u,
      from,
      to,
      reverse,
      ROAD_LANE_CENTER,
      fitsAt,
    );
  }
  function setDistrictTravel(state: DistrictTravel) {
    if (branchTravel === state) return;
    branchTravel = state;
    onDistrictTravel?.(state);
  }
  function pauseDistrictDrive() {
    if (!branch) return;
    branch = null;
    turnPose = null;
    travelStatus(0);
    setDistrictTravel(
      spurU === null
        ? "highway"
        : spurU >= DISTRICT_TERMINAL_U - 0.002
          ? "district"
          : "spur",
    );
  }
  function finishDistrictDrive(
    trip: DistrictTrip,
    nextStop: number | null = null,
    skip = false,
  ) {
    branch = null;
    turnPose = null;
    heading = trip.direction === "back" ? Math.PI : 0;
    laneOffset = heading === 0 ? ROAD_LANE_CENTER : -ROAD_LANE_CENTER;
    spurU = trip.end.track === "spur" ? trip.end.u : null;
    current = spurU === null ? trip.end.u : DISTRICT_JUNCTION_U;
    following = false;
    travelStatus(0);
    if (trip.direction === "out") {
      districtView = -1;
      focusDistrict(-1);
      setDistrictTravel("district");
    } else {
      districtView = -2;
      activeStop = -1;
      setDistrictTravel("highway");
      if (nextStop !== null) {
        handle.select(nextStop, skip ? "jump" : "drive");
        return;
      }
      focusStop(0);
    }
    redraw();
  }
  function beginDistrictDrive(
    direction: DistrictDirection,
    nextStop: number | null = null,
  ) {
    if (branch) return;
    const oldPose = vehiclePosition();
    const chicago = waterfrontPark(0, terminalFootprint);
    const mid =
      direction === "out" && spurU === null && current > DISTRICT_JUNCTION_U
        ? makeTurn(
            road.vehicleAt(chicago, true, ROAD_LANE_CENTER),
            chicago,
            false,
            false,
          )
        : null;
    const trip = planDistrictTrip(
      direction,
      spurU === null
        ? { track: "highway", u: current }
        : { track: "spur", u: spurU },
      chicago,
      driveLength,
      mid?.duration ?? 0,
    );
    overviewActive = false;
    closeUp = false;
    activeStop = -1;
    rotorUntil = 0;
    ride = 0;
    highwayTurn = null;
    if (reducedMotion.matches || nointro || !trip.legs.length) {
      finishDistrictDrive(trip, nextStop, true);
      return;
    }
    const leg = trip.legs[0]!;
    const reverse = leg.to < leg.from;
    const maneuver =
      reverse !== (heading !== 0)
        ? makeTurn(oldPose, trip.start.u, trip.start.track === "spur", reverse)
        : null;
    const launch = maneuver ? { motion: maneuver, elapsed: 0 } : null;
    turnPose = null;
    branch = { trip, elapsed: 0, distance: 0, launch, mid, nextStop };
    if (trip.start.track === "highway") {
      current = trip.start.u;
      spurU = null;
    } else spurU = trip.start.u;
    districtView = -1;
    following = true;
    target.scale = width < 650 ? 1.63 : 2.16;
    target.pitch = 0.678;
    target.yaw = -0.18;
    last = 0;
    setDistrictTravel(direction === "out" ? "approaching" : "departing");
    travelStatus(
      Math.ceil((trip.duration + (launch?.motion.duration ?? 0)) / 1000),
    );
    redraw();
  }
  function travelStatus(n: number) {
    if (lastSeconds !== n) {
      lastSeconds = n;
      onTravel(n);
    }
  }
  function draw2() {
    if (!ctx) return;
    const c = ctx;
    c.setTransform(pixel, 0, 0, pixel, 0, 0);
    c.fillStyle = "#527f9f";
    c.fillRect(0, 0, width, height);
    if (textureLoaded) {
      const { halfX, halfZ, y } = UV_BOARD;
      const a = project(-halfX, y, -halfZ),
        b = project(halfX, y, -halfZ),
        d = project(-halfX, y, halfZ);
      c.save();
      c.transform(
        (b[0] - a[0]) / image.width,
        (b[1] - a[1]) / image.width,
        (d[0] - a[0]) / image.height,
        (d[1] - a[1]) / image.height,
        a[0],
        a[1],
      );
      c.drawImage(image, 0, 0);
      c.restore();
    }
    if (!textureLoaded) {
      c.beginPath();
      for (let i = 0; i < atlas.neighbors.order.length; i += 3) {
        for (let corner = 0; corner < 3; corner++) {
          const v = regionVertices[atlas.neighbors.order[i + corner]!]!;
          const [px, py] = project(v[0], v[1], v[2]);
          if (corner === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.closePath();
      }
      c.fillStyle = "#aaa37a";
      c.fill();
    }
    for (const poly of outlines.rings) {
      c.beginPath();
      let xx = 0,
        zz = 0;
      poly.forEach(([x, z], i) => {
        xx += x;
        zz += z;
        const [px, py] = project(x, elevation(x, z), z);
        if (i) c.lineTo(px, py);
        else c.moveTo(px, py);
      });
      c.closePath();
      c.fillStyle =
        "rgb(" +
        terrain(xx / poly.length, zz / poly.length, 1.2)
          .map((n) => Math.round(n * 240))
          .join(",") +
        ")";
      if (!textureLoaded) c.fill();
      c.lineWidth = 1;
      c.strokeStyle = textureLoaded ? "#80755799" : "#af9d79";
      c.stroke();
    }
    c.save();
    c.beginPath();
    pathPoints.forEach(([x, z], i) => {
      const [px, py] = project(x, elevation(x, z) + 0.22, z);
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    });
    c.lineCap = "round";
    c.lineJoin = "round";
    const keyWidth = Math.max(2.75, Math.min(20, cam.scale * 4.5));
    c.strokeStyle = "#b2a184";
    c.lineWidth = keyWidth + 2.2;
    c.stroke();
    c.strokeStyle = "#4b5353";
    c.lineWidth = keyWidth;
    c.stroke();
    if (keyWidth >= 4) {
      c.strokeStyle = "#e1c781";
      c.lineWidth = Math.max(0.7, keyWidth * 0.11);
      c.setLineDash([
        Math.max(2, keyWidth * 0.78),
        Math.max(3, keyWidth * 0.83),
      ]);
      c.stroke();
    }
    c.restore();
    c.save();
    c.beginPath();
    districtSpurCenterline.forEach(([x, z], i) => {
      const [a, b] = project(x, branchFloor(x, z) + 0.22, z);
      if (i) c.lineTo(a, b);
      else c.moveTo(a, b);
    });
    c.lineCap = "round";
    c.lineJoin = "round";
    c.strokeStyle = "#a79570";
    c.lineWidth = keyWidth + 1.9;
    c.stroke();
    c.strokeStyle = "#4d5550";
    c.lineWidth = keyWidth;
    c.stroke();
    if (keyWidth >= 4) {
      c.strokeStyle = "#e1c781";
      c.lineWidth = Math.max(0.7, keyWidth * 0.11);
      c.setLineDash([
        Math.max(2, keyWidth * 0.78),
        Math.max(3, keyWidth * 0.83),
      ]);
      c.stroke();
    }
    c.restore();
    c.save();
    c.lineWidth = Math.min(5, Math.max(1.5, cam.scale * 1.5));
    c.strokeStyle = "#665950";
    for (const track of districtTracks) {
      c.beginPath();
      track.forEach(([x, z], i) => {
        const [a, b] = project(x, districtFloor(x, z), z);
        if (i) c.lineTo(a, b);
        else c.moveTo(a, b);
      });
      c.stroke();
    }
    for (const [
      i,
      {
        at: [x, z],
        color,
      },
    ] of district.entries()) {
      const { width: span, depth } = districtPlots[i]!;
      const corners = [
        [-span, -depth],
        [span, -depth],
        [span, depth],
        [-span, depth],
      ];
      c.beginPath();
      corners.forEach(([a, b], i) => {
        const xy = project(
          x + a!,
          districtFloor(x + a!, z + b!) + 0.04,
          z + b!,
        );
        if (i) c.lineTo(...xy);
        else c.moveTo(...xy);
      });
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.strokeStyle = "#f5ebce";
      c.stroke();
    }
    c.restore();
    const car = vehiclePosition();
    const floor = spurU === null ? sampleFloor : branchFloor;
    const [cx, cy] = project(car.x, floor(car.x, car.z) + 0.25, car.z);
    const ax = car.x + 0.45 * Math.cos(car.angle),
      az = car.z + 0.45 * Math.sin(car.angle);
    const [fx, fy] = project(ax, floor(ax, az) + 0.25, az);
    c.save();
    c.translate(cx, cy);
    c.rotate(Math.atan2(fy - cy, fx - cx));
    c.lineWidth = 1;
    c.fillStyle = ["#e9b737", "#72948b", "#b34f43"][which]!;
    c.strokeStyle = "#534853";
    c.beginPath();
    c.roundRect(-12, -6, 24, 12, 4);
    c.fill();
    c.stroke();
    c.fillStyle = "#e4dcc3";
    c.fillRect(-6, -4, 12, 8);
    c.restore();
  }
  let revealed = false;
  const render = (now: number) => {
    frame = 0;
    if (destroyed || document.hidden) return;
    const delta = last ? Math.max(0, now - last) : 16;
    const dt = Math.min(52, delta);
    last = now;
    const t = nointro ? 1 : 1 - Math.exp(-dt * 0.011);
    let moving = false;
    const wasRiding = ride > 0,
      previousU = current;
    let spurDistance = 0;
    const previousRoadPose = branch || highwayTurn ? vehiclePosition() : null;
    if (branch) {
      const journey = branch;
      let remaining = delta;
      turnPose = null;
      if (journey.launch) {
        const launch = journey.launch;
        const used = Math.min(
          remaining,
          Math.max(0, launch.motion.duration - launch.elapsed),
        );
        launch.elapsed += used;
        remaining -= used;
        turnPose = launch.motion.at(launch.elapsed / launch.motion.duration);
        spurDistance =
          used > 0
            ? (launch.motion.length * WORLD_SCALE * 0.72 * used) /
              launch.motion.duration
            : 0;
        if (launch.elapsed >= launch.motion.duration) journey.launch = null;
      }
      if (!journey.launch) {
        journey.elapsed += remaining;
        const step = districtPositionAt(journey.trip, journey.elapsed);
        spurDistance = Math.max(0, step.distance - journey.distance);
        journey.distance = step.distance;
        if (step.track === "highway") {
          current = step.u;
          spurU = null;
        } else {
          current = DISTRICT_JUNCTION_U;
          spurU = step.u;
        }
        heading = step.reverse ? Math.PI : 0;
        laneOffset = step.reverse ? -ROAD_LANE_CENTER : ROAD_LANE_CENTER;
        turnPose =
          step.turnProgress !== undefined && journey.mid
            ? journey.mid.at(step.turnProgress)
            : null;
        if (turnPose && journey.mid)
          spurDistance =
            (journey.mid.length * WORLD_SCALE * 0.72 * delta) /
            journey.mid.duration;
        if (
          journey.trip.direction === "out" &&
          spurU !== null &&
          spurU >= DISTRICT_GATE_U
        )
          setDistrictTravel("entering");
      }
      travelStatus(
        Math.max(
          0,
          Math.ceil(
            (journey.trip.duration -
              journey.elapsed +
              (journey.launch
                ? journey.launch.motion.duration - journey.launch.elapsed
                : 0)) /
              1000,
          ),
        ),
      );
      if (journey.elapsed >= journey.trip.duration)
        finishDistrictDrive(journey.trip, journey.nextStop);
      else {
        moving = true;
        if (following) {
          const p = vehiclePosition();
          target.x =
            (p.x + (turnPose ? 0 : Math.cos(p.angle) * 0.65)) * WORLD_SCALE;
          target.z =
            (p.z + (turnPose ? 0 : Math.sin(p.angle) * 0.65) + 1.15) *
            WORLD_SCALE;
        }
      }
    } else if (ride > 0 && highwayTurn) {
      highwayTurn.elapsed += delta;
      turnPose = highwayTurn.motion.at(
        highwayTurn.elapsed / highwayTurn.motion.duration,
      );
      spurDistance =
        (highwayTurn.motion.length * WORLD_SCALE * 0.72 * delta) /
        highwayTurn.motion.duration;
      const left = Math.max(
        0,
        highwayTurn.motion.duration - highwayTurn.elapsed,
      );
      travelStatus(Math.ceil((ride + left) / 1000));
      if (left === 0) {
        highwayTurn = null;
        turnPose = null;
        laneOffset = heading !== 0 ? -ROAD_LANE_CENTER : ROAD_LANE_CENTER;
        laneStart = laneOffset;
      }
      moving = true;
      if (following) {
        const p = road.vehicleAt(current, false, 0);
        target.x = p.x * WORLD_SCALE;
        target.z = (p.z + 1.2) * WORLD_SCALE;
      }
    } else if (ride > 0) {
      turnPose = null;
      rideElapsed += delta;
      laneOffset =
        laneStart +
        ((heading !== 0 ? -ROAD_LANE_CENTER : ROAD_LANE_CENTER) - laneStart) *
          smooth(Math.min(1, rideElapsed / 880));
      const r = clamp(rideElapsed / ride, 0, 1);
      current = fromU + (targetU - fromU) * distanceAt(r);
      travelStatus(Math.max(0, Math.ceil((ride - rideElapsed) / 1000)));
      if (r < 1) {
        moving = true;
        if (following) {
          const look = pathAt(
            clamp(current + (targetU > fromU ? 0.009 : -0.009), 0, 1),
          );
          target.x = look.x * WORLD_SCALE;
          target.z = (look.z + 1) * WORLD_SCALE;
        }
      } else {
        ride = 0;
        following = false;
        if (activeStop >= 0) focusStop(activeStop);
      }
    }
    constrainMap(target, mapFrame());
    for (const k of ["x", "z", "scale", "yaw", "pitch"] as const) {
      const raw = target[k] - cam[k];
      const diff = k === "yaw" ? Math.atan2(Math.sin(raw), Math.cos(raw)) : raw;
      if (Math.abs(diff) > 0.0004) {
        cam[k] += diff * t;
        moving = true;
      } else cam[k] = target[k];
    }
    constrainMap(cam, mapFrame());
    const cp = vehiclePosition();
    const carAngle = cp.angle;
    const carScale = clamp(1.68 / cam.scale, 0.81, ROAD_VEHICLE_MAX_SCALE);
    const tireContact = ownerVehicles.has(which)
      ? (tireContacts[which] ?? fallbackTireContact)
      : fallbackTireContact;
    const {
      y: carY,
      pitch: carPitch,
      roll: carRoll,
    } = wheelPlane(
      cp.x,
      cp.z,
      carAngle,
      carScale,
      (x, z) =>
        tireDeck(spurU ?? current, spurU !== null, x, z) ??
        (spurU === null ? sampleFloor(x, z) : branchFloor(x, z)) +
          ROAD_SURFACE_LIFT,
      ownerVehicles.get(which)?.bounds.minY ?? vehicleBounds[which]?.minY ?? 0,
      ...tireContact,
    );
    if (turnPose && previousRoadPose)
      spurDistance =
        Math.hypot(cp.x - previousRoadPose.x, cp.z - previousRoadPose.z) *
        WORLD_SCALE;
    if (onSoundFrame) {
      const [carX, carScreenY] = project(cp.x, carY + 0.45, cp.z);
      const speed =
        spurDistance > 0
          ? clamp(spurDistance / Math.max(0.001, delta / 1000) / 8.6, 0, 1)
          : wasRiding && ride > 0
            ? clamp(
                (Math.abs(current - previousU) * driveLength) /
                  Math.max(0.001, delta / 1000) /
                  8.6,
                0,
                1,
              )
            : 0;
      const stop = chapters.reduce(
        (k, p, i) =>
          Math.abs(p - current) < Math.abs(chapters[k]! - current) ? i : k,
        0,
      );
      const visibleMap = !canvas
        .closest(".ff-map")
        ?.classList.contains("ff-map-asleep");
      const pan = clamp((2 * carX) / width - 1, -1, 1);
      const proximity = visibleMap
        ? clamp(
            (cam.scale / 3.4) *
              (1 -
                Math.min(
                  0.96,
                  Math.hypot(carX - width / 2, carScreenY - height / 2) /
                    Math.min(width, height),
                )),
            0,
            1,
          )
        : 0;
      onSoundFrame({
        pan,
        speed: visibleMap ? speed : 0,
        proximity:
          districtView >= -1 && !branch && spurU === null ? 0 : proximity,
        stop,
        vehicle: which,
      });
    }
    const animateLake = canAnimateLake();
    if (animateLake) {
      if (lastLakeSample !== undefined)
        lakeClock += Math.min(160, now - lastLakeSample);
      lastLakeSample = now;
    } else stopLakeHeartbeat();
    const ownerRide = ownerVehicles.get(which);
    const rideModel = gl ? (ownerRide?.id ?? "fallback") : "flat";
    if (canvas.dataset["vehicleModel"] !== rideModel)
      canvas.dataset["vehicleModel"] = rideModel;
    if (gl && program) {
      const g = gl;
      g.viewport(0, 0, canvas.width, canvas.height);
      g.clearColor(0.216, 0.39, 0.53, 1);
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.useProgram(program);
      g.uniform4f(u.cam, cam.x / WORLD_SCALE, cam.z / WORLD_SCALE, 0, 0);
      g.uniform4f(
        u.cs,
        Math.cos(cam.yaw),
        Math.sin(cam.yaw),
        Math.cos(cam.pitch),
        Math.sin(cam.pitch),
      );
      g.uniform3f(u.eye, 0.63, 0.64, 0.51);
      g.uniform4f(
        waterClockU,
        reducedMotion.matches ? 0 : waterPhase(lakeClock),
        cam.scale,
        cam.x / WORLD_SCALE,
        cam.z / WORLD_SCALE,
      );
      g.uniform3f(
        u.rideView,
        Math.sin(cam.yaw) * Math.cos(cam.pitch),
        Math.sin(cam.pitch),
        Math.cos(cam.yaw) * Math.cos(cam.pitch),
      );
      function draw(
        buf: WebGLBuffer | null,
        count: number,
        x: number,
        y: number,
        z: number,
        angle: number,
        size: number,
        shadow: number,
        twist = 0,
        indices?: WebGLBuffer,
        roll = 0,
        finish?: WebGLBuffer | null,
      ) {
        g.bindBuffer(g.ARRAY_BUFFER, buf);
        if (indices) {
          g.vertexAttribPointer(position, 3, g.FLOAT, false, vertexStride, 0);
          g.vertexAttribPointer(
            color,
            3,
            g.UNSIGNED_BYTE,
            true,
            vertexStride,
            20,
          );
          g.disableVertexAttribArray(mat);
          g.vertexAttrib1f(mat, 0);
        } else {
          g.vertexAttribPointer(position, 3, g.FLOAT, false, 28, 0);
          g.vertexAttribPointer(color, 3, g.FLOAT, false, 28, 12);
          g.enableVertexAttribArray(mat);
          g.vertexAttribPointer(mat, 1, g.FLOAT, false, 28, 24);
        }
        if (finishLocation >= 0) {
          if (finish) {
            g.bindBuffer(g.ARRAY_BUFFER, finish);
            g.enableVertexAttribArray(finishLocation);
            g.vertexAttribPointer(
              finishLocation,
              4,
              g.FLOAT,
              false,
              finishStride,
              0,
            );
          } else {
            g.disableVertexAttribArray(finishLocation);
            g.vertexAttrib4f(finishLocation, 0, 0, 0, 0);
          }
        }
        g.uniform4f(u.model, x, y, z, size);
        g.uniform4f(
          u.scale,
          (2 * factor * WORLD_SCALE * cam.scale) / width,
          (2 * factor * WORLD_SCALE * cam.scale) / height,
          Math.cos(angle),
          Math.sin(angle),
        );
        g.uniform1f(u.shadow, shadow);
        g.uniform4f(
          u.twist,
          Math.cos(twist),
          Math.sin(twist),
          Math.cos(roll),
          Math.sin(roll),
        );
        if (indices) {
          g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, indices);
          g.drawElements(g.TRIANGLES, count, g.UNSIGNED_SHORT, 0);
        } else g.drawArrays(g.TRIANGLES, 0, count);
      }
      draw(terrainBuffer, terrainCount, 0, 0, 0, 0, 1, 0);
      if (rotor) {
        const shouldMove =
          now < rotorUntil &&
          !nointro &&
          !reducedMotion.matches &&
          !canvas.closest(".ff-map")?.classList.contains("ff-map-asleep");
        if (shouldMove) {
          const p = clamp((now - rotorStarted) / 6200, 0, 1);
          rotorAngle = 0.24 + Math.PI * 2 * smooth(p);
        } else if (reducedMotion.matches) rotorAngle = 0.24;
        const [wx, wz] = sites[2]!.at;
        draw(
          rotor.buf,
          rotor.count,
          wx + mill.x * siteScale,
          elevation(wx, wz) + (mill.ground + mill.hubHeight) * siteScale,
          wz + (mill.z + mill.rotorOffset) * siteScale,
          0,
          siteScale,
          0,
          rotorAngle,
        );
        if (shouldMove && !landmarkFrame)
          landmarkFrame = setTimeout(() => {
            landmarkFrame = undefined;
            redraw();
          }, 56);
      }
      const vb = ownerRide ?? vehiclesB[which]!;
      draw(
        vb.buf,
        vb.count,
        cp.x,
        carY,
        cp.z,
        carAngle,
        carScale,
        0,
        carPitch,
        ownerRide?.indices,
        carRoll,
        ownerRide?.finish,
      );
    } else draw2();
    const toBounds = (corners: XZ[]): Bounds => ({
      minX: Math.min(...corners.map((p) => p[0])),
      maxX: Math.max(...corners.map((p) => p[0])),
      minZ: Math.min(...corners.map((p) => p[1])),
      maxZ: Math.max(...corners.map((p) => p[1])),
    });
    const obstacleBounds = solidBounds.map((b) =>
      toBounds(
        [b.minX, b.maxX].flatMap((x) =>
          [b.minZ, b.maxZ].flatMap((z) =>
            [b.minY, b.maxY].map((y) => project(x, y, z)),
          ),
        ),
      ),
    );
    if (guideBounds) obstacleBounds.push(guideBounds);
    const vb = ownerRide?.bounds ?? vehicleBounds[which];
    if (vb) {
      const c = Math.cos(carAngle),
        s = Math.sin(carAngle),
        pr = Math.cos(carPitch),
        ps = Math.sin(carPitch),
        rr = Math.cos(carRoll),
        rs = Math.sin(carRoll);
      obstacleBounds.push(
        toBounds(
          [vb.minX, vb.maxX].flatMap((x) =>
            [vb.minZ, vb.maxZ].flatMap((z) =>
              [vb.minY, vb.maxY].map((y) => {
                const raised = y * rr + z * rs,
                  side = z * rr - y * rs,
                  forward = x * pr - raised * ps;
                return project(
                  cp.x + (forward * c - side * s) * carScale,
                  carY + (x * ps + raised * pr) * carScale,
                  cp.z + (forward * s + side * c) * carScale,
                );
              }),
            ),
          ),
        ),
      );
    }
    const mainAnchors = routePoints.map(([x, z]) =>
      project(x, sampleFloor(x, z) + 0.22, z),
    );
    const localPoints =
      activeStop >= 0 && !closeUp && sites.length
        ? [
            sites[activeStop]!.at,
            satellites[activeStop * 2]!.at,
            satellites[activeStop * 2 + 1]!.at,
          ]
        : [];
    const active = arrangeMarkers(
      [
        ...mainAnchors,
        ...localPoints.map(([x, z]) => project(x, sampleFloor(x, z) + 0.23, z)),
      ],
      obstacleBounds,
      activeStop,
      width,
      height,
      closeUp,
      districtView >= -1 ? stateLabelWidths : undefined,
    );
    while (active.length < routePoints.length + 3)
      active.push({ x: 0, y: 0, hidden: true });
    const turnMode = turnPose ? "turning" : "straight";
    if (canvas.dataset["vehicleTurn"] !== turnMode)
      canvas.dataset["vehicleTurn"] = turnMode;
    if (canvas.dataset["districtTravel"] !== branchTravel)
      canvas.dataset["districtTravel"] = branchTravel;
    const vehicleAt = cp.x.toFixed(3) + "," + cp.z.toFixed(3);
    if (canvas.dataset["vehicleAt"] !== vehicleAt)
      canvas.dataset["vehicleAt"] = vehicleAt;
    if (canvas.dataset["mapZoom"] !== cam.scale.toFixed(3))
      canvas.dataset["mapZoom"] = cam.scale.toFixed(3);
    const origin = [cam.x.toFixed(3), cam.z.toFixed(3)].join(",");
    if (canvas.dataset["cameraCenter"] !== origin)
      canvas.dataset["cameraCenter"] = origin;
    const bearing = Math.atan2(
      Math.sin(cam.yaw),
      Math.cos(cam.yaw) * Math.sin(cam.pitch),
    );
    const atlas = canvas.closest<HTMLElement>(".ff-map");
    const rotation = bearing.toFixed(3) + "rad";
    if (atlas?.style.getPropertyValue("--ff-map-bearing") !== rotation)
      atlas?.style.setProperty("--ff-map-bearing", rotation);
    // On the wide district map, leave building letters on the map; their longer
    // nameplates reappear when there is room, or on hover/keyboard focus.
    atlas?.toggleAttribute("data-wide-district", districtView >= -1 && cam.scale < 1.25);
    // Show geographically visible states even when inspecting a district exhibit.
    pins(active);
    if (projectPins) {
      const dock = project(
        districtHub[0],
        districtFloor(...districtHub) + 0.49,
        districtHub[1],
      );
      const visible = (x: number, y: number, guard: number) =>
        x >= guard && x <= width - guard && y >= 102 && y <= height - 124;
      projectPins([
        {
          x: dock[0],
          y: dock[1],
          hidden:
            districtView >= -1 ||
            activeStop >= 0 ||
            !visible(dock[0], dock[1], 70),
        },
        ...district.map(({ at: [x, z] }, i) => {
          const [u, v] = project(
            x,
            (districtBounds[i]?.maxY ?? districtFloor(x, z) + 0.55) +
              (districtView === i ? 0.55 : 0.24),
            z,
          );
          return {
            x: u,
            y: v,
            hidden: districtView < -1 || !visible(u, v - 12, 25),
          };
        }),
        (() => {
          const [x, z] = eastJunctionSign;
          const pt = project(x, branchFloor(x, z) + 1.19, z);
          return {
            x: pt[0],
            y: pt[1],
            hidden:
              districtView >= -1 ||
              cam.scale < 1.25 ||
              !visible(pt[0], pt[1], 80) ||
              mainAnchors.some(
                (p) => Math.hypot(p[0] - pt[0], p[1] - pt[1]) < 57,
              ),
          };
        })(),
        (() => {
          const { x, z } = meadowGate;
          const y =
            (districtSpur.deckAt(DISTRICT_GATE_U, x, z) ?? branchFloor(x, z)) +
            2.73;
          const pt = project(x, y, z);
          return {
            x: pt[0],
            y: pt[1],
            hidden:
              districtView !== -1 || !!branch || !visible(pt[0], pt[1], 90),
          };
        })(),
      ]);
    }
    // Open only after a frame and its map pins are ready, not at context creation.
    if (!revealed) {
      revealed = true;
      mode(gl && !gl.isContextLost() ? "3d" : ctx ? "2d" : "list");
    }
    if (moving || first) {
      if (waterTimer !== undefined) {
        clearTimeout(waterTimer);
        waterTimer = undefined;
      }
      first = false;
      frame = requestAnimationFrame(render);
    } else if (animateLake && waterTimer === undefined) {
      waterTimer = setTimeout(() => {
        waterTimer = undefined;
        if (canAnimateLake()) redraw();
        else stopLakeHeartbeat();
      }, WATER_IDLE_MS);
    }
  };
  function redraw() {
    if (!frame && !destroyed && !document.hidden)
      frame = requestAnimationFrame(render);
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    pixel = Math.min(window.devicePixelRatio || 1, 1.6);
    canvas.width = Math.round(width * pixel);
    canvas.height = Math.round(height * pixel);
    factor =
      Math.min(
        width / (width < 650 ? 30 : 96),
        height / (width < 650 ? 42 : 49),
      ) / WORLD_SCALE;
    if (first) {
      const arrival = firstLegCamera(routePoints[0]!, mapFrame());
      Object.assign(cam, arrival);
      Object.assign(target, arrival);
    } else if (districtView >= -1) {
      focusDistrict(districtView);
    } else if (overviewActive) {
      Object.assign(target, fullMapCamera(pathPoints, mapFrame()));
    }
    constrainMap(target, mapFrame());
    constrainMap(cam, mapFrame());
    redraw();
  }
  const stopObservingGuide = observeGuide(canvas.closest(".ff-map"), (bounds) => {
    guideBounds = bounds;
    redraw();
  });
  const obs = new ResizeObserver(resize);
  obs.observe(canvas);
  resize();
  const visible = () => {
    if (document.hidden) stopLakeHeartbeat();
    else {
      last = 0;
      redraw();
    }
  };
  document.addEventListener("visibilitychange", visible);
  const lakeMotionChanged = () => {
    stopLakeHeartbeat();
    redraw();
  };
  reducedMotion.addEventListener("change", lakeMotionChanged);
  const contextLost = (e: Event) => {
    e.preventDefault();
    stopLakeHeartbeat();
    mode("list");
  };
  canvas.addEventListener("webglcontextlost", contextLost);
  const handle: WorldHandle = {
    select(n, how = "jump") {
      if (!routePoints[n]) return;
      // Choosing a destination while already returning must not restart the
      // turn or move the car from its current spur position to the junction.
      if (how === "drive" && branch?.trip.direction === "back") {
        branch.nextStop = n;
        return;
      }
      if (how === "drive" && spurU !== null) {
        pauseDistrictDrive();
        beginDistrictDrive("back", n);
        return;
      }
      if (how === "view" && spurU !== null) {
        // A camera-only visit is not permission to relocate a parked car.
        districtView = -2;
        activeStop = n;
        closeUp = false;
        overviewActive = false;
        following = false;
        focusStop(n);
        redraw();
        return;
      }
      const oldPose = vehiclePosition(),
        oldReverse = heading !== 0,
        wasOnSpur = spurU !== null;
      pauseDistrictDrive();
      highwayTurn = null;
      turnPose = null;
      spurU = null;
      setDistrictTravel("highway");
      districtView = -2;
      overviewActive = false;
      activeStop = n;
      closeUp = false;
      if (how === "view") {
        // Camera-only restoration never positions the car at a new state.
        focusStop(n);
        redraw();
        return;
      }
      fromU = current;
      targetU = waterfrontPark(chapters[n]!, terminalFootprint);
      const fraction = Math.abs(targetU - fromU);
      const nextReverse = fraction > 0.003 ? targetU < fromU : oldReverse;
      const shouldDrive =
        how === "drive" &&
        !nointro &&
        !reducedMotion.matches &&
        fraction > 0.003;
      const maneuver =
        shouldDrive && !wasOnSpur && oldReverse !== nextReverse
          ? makeTurn(oldPose, current, false, nextReverse)
          : null;
      highwayTurn = maneuver ? { motion: maneuver, elapsed: 0 } : null;
      heading = nextReverse ? Math.PI : 0;
      laneStart = laneOffset;
      following = shouldDrive;
      rideElapsed = 0;
      if (shouldDrive) {
        target.scale = width < 650 ? 1.67 : 2.12;
        target.pitch = 0.65;
        target.yaw = -0.1;
        ride = 1000 * driveSeconds(driveLength, fraction);
        travelStatus(
          Math.ceil((ride + (highwayTurn?.motion.duration ?? 0)) / 1000),
        );
        last = 0;
      } else {
        current = targetU;
        laneOffset = heading !== 0 ? -ROAD_LANE_CENTER : ROAD_LANE_CENTER;
        ride = 0;
        travelStatus(0);
        focusStop(n);
      }
      rotorStarted = performance.now();
      rotorUntil = n === 2 && !reducedMotion.matches ? rotorStarted + 6200 : 0;
      redraw();
    },
    inspect(n, sight = 0) {
      if (!routePoints[n]) return;
      activeStop = n;
      closeUp = true;
      following = false;
      const p = sight > 0 ? satellites[n * 2 + sight - 1] : sites[n];
      const [x, z] = p?.at ?? routePoints[n]!;
      const index = sight === 0 ? n : routePoints.length + n * 2 + sight - 1;
      const solid = solidBounds[index];
      target.x = x * WORLD_SCALE;
      target.z = (z + (sight === 0 ? 1.05 : 0.65)) * WORLD_SCALE;
      target.scale = 1;
      target.pitch = 0.685;
      target.yaw = sight > 0 ? -0.42 : -0.27;
      if (solid)
        Object.assign(
          target,
          inspectPose(
            solid,
            solidBounds.filter((_, i) => i !== index),
            mapFrame(),
            (n === 7 && sight === 1) ||
              (sight === 0 && [1, 3, 4, 5, 6].includes(n)),
          ),
        );
      rotorStarted = performance.now();
      rotorUntil =
        n === 2 && sight === 0 && !reducedMotion.matches
          ? rotorStarted + 6200
          : 0;
      constrainMap(target, mapFrame());
      redraw();
    },
    district(n) {
      if (n < -1 || n >= district.length) return;
      pauseDistrictDrive();
      highwayTurn = null;
      turnPose = null;
      districtView = n;
      activeStop = -1;
      closeUp = false;
      overviewActive = false;
      following = false;
      rotorUntil = 0;
      ride = 0;
      travelStatus(0);
      focusDistrict(n);
      redraw();
    },
    driveDistrict: beginDistrictDrive,
    skipDistrictDrive() {
      if (branch) finishDistrictDrive(branch.trip, branch.nextStop, true);
    },
    vehicle(n) {
      which = clamp(n | 0, 0, 2);
      loadOwnerVehicle(which);
      redraw();
    },
    zoom(n, x = width / 2, y = height / 2) {
      if (!Number.isFinite(n) || n <= 0) return;
      overviewActive = false;
      following = false;
      const f = mapFrame(),
        a = mapGroundAt(target, f, x, y);
      target.scale = Math.min(
        closeUp ? MAX_ZOOM : BROWSE_ZOOM_LIMIT,
        target.scale * n,
      );
      constrainMap(target, f);
      const b = mapGroundAt(target, f, x, y);
      target.x += a[0] - b[0];
      target.z += a[1] - b[1];
      constrainMap(target, f);
      redraw();
    },
    pan(dx, dy, direct = false) {
      overviewActive = false;
      following = false;
      // Cross-country browsing uses a deliberately slower pan; pinching and close scrutiny stay one-to-one.
      const multiplier = direct
        ? 1
        : 0.55 + 0.45 * clamp((target.scale - 1) / 3, 0, 1);
      dx *= multiplier;
      dy *= multiplier;
      const f = mapFrame(),
        o = mapGroundAt(target, f, width / 2, height / 2);
      const p = mapGroundAt(
        target,
        f,
        width / 2 - clamp(dx, -width * 0.75, width * 0.75),
        height / 2 - clamp(dy, -height * 0.75, height * 0.75),
      );
      if (Number.isFinite(p[0]) && Number.isFinite(p[1])) {
        target.x += p[0] - o[0];
        target.z += p[1] - o[1];
      }
      constrainMap(target, f);
      redraw();
    },
    reset() {
      pauseDistrictDrive();
      highwayTurn = null;
      turnPose = null;
      districtView = -2;
      activeStop = -1;
      closeUp = false;
      rotorUntil = 0;
      following = false;
      ride = 0;
      travelStatus(0);
      overviewActive = true;
      Object.assign(target, fullMapCamera(pathPoints, mapFrame()));
      redraw();
    },
    dispose() {
      destroyed = true;
      vehicleLoading.abort();
      canvas.removeEventListener("webglcontextlost", contextLost);
      cancelAnimationFrame(frame);
      clearTimeout(landmarkFrame);
      stopLakeHeartbeat();
      reducedMotion.removeEventListener("change", lakeMotionChanged);
      obs.disconnect();
      stopObservingGuide();
      document.removeEventListener("visibilitychange", visible);
      if (gl) {
        gl.deleteTexture(tex);
        gl.deleteBuffer(terrainBuffer);
        if (rotor) gl.deleteBuffer(rotor.buf);
        vehiclesB.forEach((v) => gl!.deleteBuffer(v.buf));
        ownerVehicles.forEach((v) => {
          gl!.deleteBuffer(v.buf);
          gl!.deleteBuffer(v.indices);
          if (v.finish) gl!.deleteBuffer(v.finish);
        });
        ownerVehicles.clear();
        shaders.forEach((s) => gl!.deleteShader(s));
        gl.deleteProgram(program);
      }
    },
  };
  signal.addEventListener("abort", handle.dispose, { once: true });
  return handle;
}
