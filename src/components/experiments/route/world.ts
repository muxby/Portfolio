import rawOutlines from "./atlas-outlines.json";
import {
  chapters,
  clamp,
  pathAt,
  pathPoints,
  routePoints,
  smooth,
} from "./stops";
type V = [number, number, number];
type C = [number, number, number];
type XZ = [number, number];
const outlines = {
  rings: rawOutlines.rings.map((r) => r.map((v): XZ => [v[0]!, v[1]!])),
};
type Cam = { x: number; z: number; scale: number; yaw: number; pitch: number };
export type WorldHandle = {
  select: (n: number) => void;
  vehicle: (n: number) => void;
  zoom: (n: number) => void;
  pan: (dx: number, dy: number) => void;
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
  if (ny < -0.01) {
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
function ribbon(m: Mesh, path: XZ[], width: number, co: C, lift: number) {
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
    const ll: V = [ax, elevation(ax, az) + lift, az],
      rr: V = [bx, elevation(bx, bz) + lift, bz];
    if (l && r) quad(m, l, r, rr, ll, co, true);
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
function footprint(m: Mesh, x: number, z: number, w: number, d: number) {
  const y = elevation(x, z) + 0.13;
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12,
      b = (TAU * (j + 1)) / 12;
    tri(
      m,
      [x, y, z],
      [x + w * Math.cos(a), y, z + d * Math.sin(a)],
      [x + w * Math.cos(b), y, z + d * Math.sin(b)],
      col("879276"),
      true,
    );
  }
}
function shed(
  m: Mesh,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  side: string,
  roof: string,
) {
  const y = elevation(x, z) + 0.08;
  box(m, x, y, z, w, h, d, side);
  const co = col(roof),
    a = x - w * 0.56,
    b = x + w * 0.56,
    lo = z - d * 0.55,
    hi = z + d * 0.55,
    r = y + h,
    k = r + d * 0.28;
  quad(m, [a, r, lo], [b, r, lo], [b, k, z], [a, k, z], co);
  quad(m, [a, k, z], [b, k, z], [b, r, hi], [a, r, hi], co);
  tri(m, [a, r, lo], [a, k, z], [a, r, hi], co);
  tri(m, [b, r, lo], [b, k, z], [b, r, hi], co);
  for (let i = 0; i < 3; i++)
    box(
      m,
      x - w * 0.29 + i * w * 0.29,
      y + 0.26,
      z + d / 2 + 0.02,
      w * 0.14,
      h * 0.39,
      0.033,
      "476b71",
    );
}
function station(m: Mesh, x: number, z: number, i: number) {
  const h = elevation(x, z) + 0.09;
  if (i === 0 || i === 1) {
    for (let k = 0; k < 11; k++) {
      const xx = x + (k % 4) * 0.72 - 1,
        zz = z + Math.floor(k / 4) * 0.7 - 0.7,
        y = elevation(xx, zz) + 0.09,
        ht = 0.65 + noise(k + 1, i + 3) * 2.45;
      box(m, xx, y, zz, 0.56, ht, 0.57, ["c4ae94", "899d9b", "a78370"][k % 3]!);
      box(m, xx, y + ht, zz, 0.44, 0.12, 0.43, "e6ccab");
      for (let f = 0.22; f < ht - 0.12; f += 0.35)
        box(m, xx, y + f, zz + 0.29, 0.37, 0.09, 0.02, "566c6c");
    }
    if (i === 1) {
      for (let j = 0; j < 11; j++) {
        const xx = x - 2.25 + j * 0.12,
          y = h + Math.sin((Math.PI * j) / 10) * 1.35;
        box(m, xx, y, z + 0.75, 0.16, 0.28, 0.17, "c5c7bd");
      }
    }
  } else if (i === 2) {
    shed(m, x, z, 1.49, 1, 0.84, "a34f39", "815849");
    for (let k = 0; k < 7; k++)
      ribbon(
        m,
        [
          [x - 1.7, z + 1 + k * 0.13],
          [x + 1.5, z + 1.26 + k * 0.13],
        ],
        0.045,
        col("89964f"),
        0.12,
      );
    cone(m, x + 1.05, h, z, 0.38, 0.38, 1.35, "d4c7a3", 14, 1);
    cone(m, x + 1.05, h + 1.35, z, 0.43, 0.43, 0.26, "857f6f", 14);
  } else if (i === 3 || i === 4) {
    shed(m, x, z, 2.2, 1.15, 0.74, i === 3 ? "c3ac86" : "e1c399", "b66748");
    box(m, x - 0.83, h + 0.54, z + 0.84, 0.11, 0.62, 0.11, "a9503b");
    box(m, x + 0.84, h + 0.54, z + 0.84, 0.11, 0.62, 0.11, "a9503b");
    box(m, x, h + 1.14, z + 0.55, 2, 0.12, 0.92, "f3d09a");
    for (let k = 0; k < 3; k++) {
      box(m, x - 0.56 + k * 0.55, h, z + 0.7, 0.22, 0.49, 0.21, "c1523c");
      box(
        m,
        x - 0.56 + k * 0.55,
        h + 0.31,
        z + 0.81,
        0.15,
        0.09,
        0.035,
        "f4d8ac",
      );
    }
    box(m, x + 1.32, h, z, 0.15, 1.75, 0.12, "665943");
    box(m, x + 1.32, h + 1.5, z, 0.94, 0.38, 0.15, "bb573b");
  } else if (i === 5) {
    for (let k = 0; k < 4; k++) {
      const xx = x + (k % 2) * 0.85,
        zz = z + Math.floor(k / 2) * 0.8;
      box(m, xx, elevation(xx, zz), zz, 0.72, 0.79 + k * 0.16, 0.67, "ba9874");
      box(
        m,
        xx,
        elevation(xx, zz) + 0.8 + k * 0.16,
        zz,
        0.74,
        0.09,
        0.71,
        "e6c496",
      );
    }
    cone(m, x - 0.83, h, z, 0.22, 0.22, 1.8, "9b7555", 6, 0.68);
  } else if (i === 6) {
    shed(m, x, z, 1.23, 0.95, 0.56, "ddc39d", "996e51");
    for (let k = 0; k < 3; k++)
      cone(
        m,
        x + 1.3 + k * 0.29,
        h,
        z - 0.27,
        0.07,
        0.07,
        1.47 - k * 0.32,
        "87958b",
        5,
        0.22,
      );
    box(m, x + 0.75, h + 0.2, z - 0.5, 0.16, 1.45, 0.14, "83644d");
    box(m, x + 0.75, h + 1.63, z - 0.5, 0.87, 0.57, 0.14, "a95b3f");
  } else {
    box(m, x, h, z, 1.75, 0.46, 1.35, "ddb78e");
    cone(m, x, h + 0.46, z, 0.69, 0.69, 0.55, "e8dfb6", 16, 0.49);
    cone(m, x, h + 1.01, z, 0.34, 0.34, 0.16, "dbd6b3", 16);
    box(m, x + 1.3, h, z + 0.24, 0.13, 1.13, 0.13, "816650");
    cone(m, x + 1.3, h + 1.12, z + 0.24, 0.47, 0.47, 0.24, "c4cbc0", 10, 0.46);
  }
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
function makeGround(buf: ArrayBuffer) {
  const dv = new DataView(buf);
  if (dv.getUint32(0) !== 0x46444d32) throw Error("Map format");
  const n = dv.getUint32(4, true),
    nv = dv.getUint32(8, true);
  if (n < 3 || n > 65535 || nv % 3 || buf.byteLength !== 12 + n * 4 + nv * 2)
    throw Error("Incomplete atlas");
  const coords = new Int16Array(buf, 12, n * 2),
    ids = new Uint16Array(buf, 12 + n * 4, nv),
    vs: V[] = [];
  const m = mesh();
  m.surface = 1;
  quad(
    m,
    [-81, 0.33, -61],
    [81, 0.33, -61],
    [81, 0.33, 61],
    [-81, 0.33, 61],
    col("ded1a6"),
    true,
  );
  m.surface = 0.89;
  for (let i = 0; i < n; i++) {
    const x = coords[i * 2]! / 300,
      z = coords[i * 2 + 1]! / 300;
    vs.push([x, elevation(x, z), z]);
  }
  for (let i = 0; i < nv; i += 3) {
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
  const boxes = outlines.rings.map((p): [number, number, number, number] => [
    Math.min(...p.map((i) => i[0])),
    Math.max(...p.map((i) => i[0])),
    Math.min(...p.map((i) => i[1])),
    Math.max(...p.map((i) => i[1])),
  ]);
  const onLand = (x: number, z: number) =>
    boxes.some(
      (a, i) =>
        x >= a[0] &&
        x <= a[1] &&
        z >= a[2] &&
        z <= a[3] &&
        inside(x, z, outlines.rings[i]!),
    );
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
  const way = dense(pathPoints, 0.26);
  ribbon(m, way, 0.29, col("a7762c"), 0.21);
  ribbon(m, way, 0.17, col("ffdc32"), 0.25);
  let seed = 66;
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const nearestRoad = (x: number, z: number) =>
    way.some((p, i) => i % 4 === 0 && (p[0] - x) ** 2 + (p[1] - z) ** 2 < 0.75);
  for (let k = 0; k < 3700; k++) {
    const x = rand() * 98 - 50,
      z = rand() * 59 - 31;
    if (
      !onLand(x, z) ||
      nearestRoad(x, z) ||
      routePoints.some((p) => Math.hypot(p[0] - x, p[1] - z) < 2.2)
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
    const s = i % 2 ? 1 : -1;
    footprint(m, x + s * 1.08, z - 0.94, 1.75, 1.22);
    station(m, x + s * 1.08, z - 0.94, i);
  });
  return new Float32Array(m.data);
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
export type Pin = { x: number; y: number; hidden: boolean };
export async function createWorld(
  canvas: HTMLCanvasElement,
  pins: (p: Pin[]) => void,
  nointro: boolean,
  mode: (m: string) => void,
  signal: AbortSignal,
): Promise<WorldHandle> {
  const response = await fetch("/experiments/route/relief.fdmap", { signal });
  if (!response.ok) throw Error("Atlas unavailable");
  const af = await response.arrayBuffer();
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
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
  image.src = "/experiments/route/atlas-surface.webp";
  const textureReady = image
    .decode()
    .then(() => true)
    .catch(() => false);
  const target: Cam = { x: -7, z: 1.8, scale: 1, yaw: -0.055, pitch: 0.81 },
    cam = { ...target };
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
    current = 0,
    targetU = 0,
    fromU = 0,
    start = 0,
    ride = 0,
    which = 0;
  let terrainBuffer: WebGLBuffer | null = null,
    terrainCount = 0,
    vehiclesB: { buf: WebGLBuffer | null; count: number }[] = [],
    program: WebGLProgram | null = null;
  let tex: WebGLTexture | null = null,
    mat = 0;
  let position = 0,
    color = 0,
    u = {
      cam: null,
      cs: null,
      model: null,
      scale: null,
      eye: null,
      shadow: null,
    } as Record<
      "cam" | "cs" | "model" | "scale" | "eye" | "shadow",
      WebGLUniformLocation | null
    >;
  const shaders: WebGLShader[] = [];
  if (gl) {
    const g = gl;
    const vs =
      "attribute vec3 p;attribute vec3 c;attribute float material;varying float surface;varying vec2 uv;uniform vec4 cam,cs,model,scale;uniform vec3 eye;uniform float shadow;varying vec3 color;void main(){vec3 q=p*model.w;float x=q.x*scale.z-q.z*scale.w;float z=q.x*scale.w+q.z*scale.z;q=vec3(x,q.y,z)+model.xyz;if(shadow>.5){q=vec3(q.x+1.2,-1.1,q.z+1.2);}float a=q.x-cam.x,b=q.z-cam.y;float rx=a*cs.x-b*cs.y,db=a*cs.y+b*cs.x;float ry=q.y*cs.z-db*cs.w;float dep=db*cs.z+q.y*cs.w;gl_Position=vec4(rx*scale.x,ry*scale.y,-dep*.008,max(.27,1.0-dep*.0072));color=shadow>.5?eye:c;surface=material;uv=vec2((p.x+80.0)/160.0,(p.z+60.0)/120.0);}";
    const fs =
      "precision mediump float;varying vec3 color;varying float surface;varying vec2 uv;uniform sampler2D tex;uniform float texOk;void main(){vec3 paint=color;if(surface>0.0 && texOk>.5){vec3 land=texture2D(tex,uv).rgb;float light=.84+.22*dot(color,vec3(.33));if(surface>.975){float sea=smoothstep(.015,.060,land.b-land.r)*smoothstep(.005,.030,land.b-land.g);vec3 paper=mix(vec3(.88,.78,.57),vec3(.55,.40,.28),smoothstep(.37,.70,uv.y));paint=mix(mix(paper,land,.14),mix(land,vec3(.21,.38,.58),.28),sea);}else{float west=(1.0-smoothstep(.27,.54,uv.x))*smoothstep(.33,.53,uv.y);vec3 pigment=land*vec3(1.01,.98,.94)+west*vec3(.065,-.036,-.074);paint=mix(color,pigment*light,surface);} }gl_FragColor=vec4(paint,1.0);}";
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
    position = g.getAttribLocation(program, "p");
    color = g.getAttribLocation(program, "c");
    mat = g.getAttribLocation(program, "material");
    for (const k of ["cam", "cs", "model", "scale", "eye", "shadow"] as const)
      u[k] = g.getUniformLocation(program, k);
    const buffer = (data: Float32Array) => {
      const b = g.createBuffer();
      g.bindBuffer(g.ARRAY_BUFFER, b);
      g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW);
      return { buf: b, count: data.length / 7 };
    };
    const ground = buffer(makeGround(af));
    terrainBuffer = ground.buf;
    terrainCount = ground.count;
    vehiclesB = [0, 1, 2].map((i) => buffer(makeVehicle(i)));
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
    mode("3d");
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
    mode("2d");
  }
  const project = (x: number, y: number, z: number): XZ => {
    const a = x - cam.x,
      b = z - cam.z,
      co = Math.cos(cam.yaw),
      si = Math.sin(cam.yaw),
      p = Math.cos(cam.pitch),
      s = Math.sin(cam.pitch),
      d = a * si + b * co,
      dep = d * p + y * s,
      w = Math.max(0.27, 1 - dep * 0.0072);
    return [
      width / 2 + ((a * co - b * si) * factor * cam.scale) / w,
      height / 2 - ((y * p - d * s) * factor * cam.scale) / w,
    ];
  };
  function draw2() {
    if (!ctx) return;
    const c = ctx;
    c.setTransform(pixel, 0, 0, pixel, 0, 0);
    c.clearRect(0, 0, width, height);
    if (textureLoaded) {
      const a = project(-80, 0.5, -60),
        b = project(80, 0.5, -60),
        d = project(-80, 0.5, 60);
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
    c.beginPath();
    pathPoints.forEach(([x, z], i) => {
      const [px, py] = project(x, elevation(x, z) + 0.3, z);
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    });
    c.strokeStyle = "#f5d233";
    c.lineWidth = Math.max(2, cam.scale * 2);
    c.stroke();
    const car = pathAt(current);
    const [cx, cy] = project(car.x, elevation(car.x, car.z) + 0.29, car.z);
    c.save();
    c.translate(cx, cy);
    c.rotate(car.angle);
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
  const render = (now: number) => {
    frame = 0;
    if (destroyed || document.hidden) return;
    const dt = last ? Math.min(52, now - last) : 16;
    last = now;
    const t = nointro ? 1 : 1 - Math.exp(-dt * 0.011);
    let moving = false;
    for (const k of ["x", "z", "scale", "yaw", "pitch"] as const) {
      const diff = target[k] - cam[k];
      if (Math.abs(diff) > 0.0004) {
        cam[k] += diff * t;
        moving = true;
      } else cam[k] = target[k];
    }
    if (ride) {
      const r = nointro ? 1 : clamp((now - start) / ride, 0, 1);
      current = fromU + (targetU - fromU) * smooth(r);
      if (r < 1) moving = true;
      else ride = 0;
    }
    if (gl && program) {
      const g = gl;
      g.viewport(0, 0, canvas.width, canvas.height);
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.useProgram(program);
      g.uniform4f(u.cam, cam.x, cam.z, 0, 0);
      g.uniform4f(
        u.cs,
        Math.cos(cam.yaw),
        Math.sin(cam.yaw),
        Math.cos(cam.pitch),
        Math.sin(cam.pitch),
      );
      g.uniform3f(u.eye, 0.63, 0.64, 0.51);
      function draw(
        buf: WebGLBuffer | null,
        count: number,
        x: number,
        y: number,
        z: number,
        angle: number,
        size: number,
        shadow: number,
      ) {
        g.bindBuffer(g.ARRAY_BUFFER, buf);
        g.vertexAttribPointer(position, 3, g.FLOAT, false, 28, 0);
        g.vertexAttribPointer(color, 3, g.FLOAT, false, 28, 12);
        g.vertexAttribPointer(mat, 1, g.FLOAT, false, 28, 24);
        g.uniform4f(u.model, x, y, z, size);
        g.uniform4f(
          u.scale,
          (2 * factor * cam.scale) / width,
          (2 * factor * cam.scale) / height,
          Math.cos(angle),
          Math.sin(angle),
        );
        g.uniform1f(u.shadow, shadow);
        g.drawArrays(g.TRIANGLES, 0, count);
      }
      draw(terrainBuffer, terrainCount, 0, 0, 0, 0, 1, 0);
      const cp = pathAt(current),
        vb = vehiclesB[which]!;
      // Park beside the first sign, then merge onto the spline as the trip begins.
      const shoulder = 1 - smooth(clamp(current / 0.035, 0, 1));
      cp.x += shoulder * 0.69;
      cp.z -= shoulder * 0.93;
      draw(
        vb.buf,
        vb.count,
        cp.x,
        elevation(cp.x, cp.z) + 0.34,
        cp.z,
        cp.angle,
        Math.max(1.55, 2.55 / cam.scale),
        0,
      );
    } else draw2();
    const active = routePoints.map(([x, z]) => {
      const [a, b] = project(x, elevation(x, z) + 0.45, z);
      return {
        x: a,
        y: b,
        hidden: a < -15 || b < -15 || a > width + 15 || b > height + 15,
      };
    });
    pins(active);
    if (moving || first) {
      first = false;
      frame = requestAnimationFrame(render);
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
    factor = Math.min(
      width / (width < 650 ? 30 : 96),
      height / (width < 650 ? 42 : 49),
    );
    if (first) {
      cam.x = target.x = width < 650 ? -7 : -1;
      cam.z = target.z = width < 650 ? 1.8 : -1;
    }
    redraw();
  }
  const obs = new ResizeObserver(resize);
  obs.observe(canvas);
  resize();
  const visible = () => {
    if (!document.hidden) {
      last = 0;
      redraw();
    }
  };
  document.addEventListener("visibilitychange", visible);
  const contextLost = (e: Event) => {
    e.preventDefault();
    mode("list");
  };
  canvas.addEventListener("webglcontextlost", contextLost);
  const handle: WorldHandle = {
    select(n) {
      const p = routePoints[n]!;
      if (!p) return;
      target.x = p[0];
      target.z = p[1] + (width < 650 ? 1.5 : 2);
      target.scale = width < 650 ? 1.8 : 2.18;
      target.pitch = 0.66;
      target.yaw = -0.08;
      fromU = current;
      targetU = chapters[n]!;
      start = performance.now();
      ride = nointro ? 1 : 900 + Math.abs(targetU - fromU) * 1150;
      redraw();
    },
    vehicle(n) {
      which = clamp(n | 0, 0, 2);
      redraw();
    },
    zoom(n) {
      target.scale = clamp(target.scale * n, 0.8, 5);
      redraw();
    },
    pan(dx, dy) {
      const k = factor * cam.scale;
      target.x -= dx / k;
      target.z -= dy / (k * Math.sin(cam.pitch));
      target.x = clamp(target.x, -55, 54);
      target.z = clamp(target.z, -38, 38);
      redraw();
    },
    reset() {
      Object.assign(target, {
        x: width < 650 ? -7 : -1,
        z: width < 650 ? 1.8 : -1,
        scale: 1,
        yaw: -0.055,
        pitch: 0.81,
      });
      redraw();
    },
    dispose() {
      destroyed = true;
      canvas.removeEventListener("webglcontextlost", contextLost);
      cancelAnimationFrame(frame);
      obs.disconnect();
      document.removeEventListener("visibilitychange", visible);
      if (gl) {
        gl.deleteTexture(tex);
        gl.deleteBuffer(terrainBuffer);
        vehiclesB.forEach((v) => gl!.deleteBuffer(v.buf));
        shaders.forEach((s) => gl!.deleteShader(s));
        gl.deleteProgram(program);
      }
    },
  };
  signal.addEventListener("abort", handle.dispose, { once: true });
  return handle;
}
