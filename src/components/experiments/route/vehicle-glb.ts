/** Build-time converter for local, self-contained, opaque static Blender GLBs. */
import {
  decodeVehicleMesh,
  vehicleParkingEnvelope,
  vertexStride,
} from "./vehicle-mesh";

type Vec3 = [number, number, number];
type Axis = "+X" | "-X" | "+Y" | "-Y" | "+Z" | "-Z";
type Accessor = {
  bufferView: number;
  byteOffset?: number;
  componentType: number;
  normalized?: boolean;
  count: number;
  type: string;
  sparse?: unknown;
};
type View = {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride?: number;
};
type Primitive = {
  attributes: Record<string, number>;
  indices?: number;
  material?: number;
  mode?: number;
  extensions?: object;
  targets?: unknown[];
};
type Node = {
  matrix?: number[];
  translation?: number[];
  rotation?: number[];
  scale?: number[];
  mesh?: number;
  children?: number[];
  skin?: number;
};
type Material = {
  alphaMode?: string;
  pbrMetallicRoughness?: {
    baseColorFactor?: number[];
    baseColorTexture?: unknown;
  };
};
type Document = {
  asset?: { version?: string };
  scene?: number;
  scenes?: { nodes?: number[] }[];
  buffers?: { byteLength: number; uri?: string }[];
  bufferViews?: View[];
  accessors?: Accessor[];
  meshes?: { primitives: Primitive[] }[];
  nodes?: Node[];
  materials?: Material[];
  images?: unknown[];
  textures?: unknown[];
  skins?: unknown[];
  animations?: unknown[];
  extensionsRequired?: string[];
};
export const maxVehicleGlbBytes = 32 * 1024 * 1024;
const MAX_TRIS = 40_000;
const MAX_VERTICES = 50_000;
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const fail = (why: string): never => {
  throw new Error("Field Drive GLB: " + why);
};
const int = (x: unknown, max: number): x is number =>
  typeof x === "number" && Number.isSafeInteger(x) && x >= 0 && x <= max;
const array = (a: unknown, n: number, label: string): number[] =>
  Array.isArray(a) && a.length === n && a.every((x) => Number.isFinite(x))
    ? a
    : fail("invalid " + label);
const list = <T>(a: T[] | undefined, max: number, label: string): T[] => {
  if (a === undefined) return [];
  if (!Array.isArray(a) || a.length > max) fail("invalid " + label + " list");
  return a;
};
const at = <T>(a: T[], i: number, label: string): T => {
  if (!int(i, a.length - 1) || a[i] === null || a[i] === undefined)
    fail("invalid " + label + " index");
  return a[i]!;
};
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a);
  return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0];
};
const sun = norm([0.53, 0.79, 0.62]),
  fill = norm([-0.6, 0.36, -0.69]);
const gamut = (x: number) =>
  x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055;
function axis(s: Axis): Vec3 {
  if (!/^[+-][XYZ]$/.test(s)) fail("use an axis such as +Y or -Z");
  const v: Vec3 = [0, 0, 0];
  v["XYZ".indexOf(s[1]!)] = s[0] === "+" ? 1 : -1;
  return v;
}
function multiply(a: number[], b: number[]) {
  return Array.from({ length: 16 }, (_, i) => {
    const row = i % 4,
      c = i - row;
    return (
      a[row]! * b[c]! +
      a[row + 4]! * b[c + 1]! +
      a[row + 8]! * b[c + 2]! +
      a[row + 12]! * b[c + 3]!
    );
  });
}
function local(n: Node) {
  if (n.matrix !== undefined) {
    const m = array(n.matrix, 16, "node matrix");
    if (m[3] !== 0 || m[7] !== 0 || m[11] !== 0 || m[15] !== 1)
      fail("non-affine node matrix");
    return m;
  }
  const [x, y, z] =
    n.translation === undefined
      ? [0, 0, 0]
      : array(n.translation, 3, "translation");
  const [sx, sy, sz] =
    n.scale === undefined ? [1, 1, 1] : array(n.scale, 3, "scale");
  const q =
    n.rotation === undefined ? [0, 0, 0, 1] : array(n.rotation, 4, "rotation");
  const qlen = Math.hypot(...q);
  if (qlen < 1e-10) fail("empty node rotation");
  const a = q[0]! / qlen,
    b = q[1]! / qlen,
    c = q[2]! / qlen,
    w = q[3]! / qlen;
  return [
    (1 - 2 * (b * b + c * c)) * sx!,
    2 * (a * b + w * c) * sx!,
    2 * (a * c - w * b) * sx!,
    0,
    2 * (a * b - w * c) * sy!,
    (1 - 2 * (a * a + c * c)) * sy!,
    2 * (b * c + w * a) * sy!,
    0,
    2 * (a * c + w * b) * sz!,
    2 * (b * c - w * a) * sz!,
    (1 - 2 * (a * a + b * b)) * sz!,
    0,
    x!,
    y!,
    z!,
    1,
  ];
}
function point(m: number[], p: number[]): Vec3 {
  return [
    m[0]! * p[0]! + m[4]! * p[1]! + m[8]! * p[2]! + m[12]!,
    m[1]! * p[0]! + m[5]! * p[1]! + m[9]! * p[2]! + m[13]!,
    m[2]! * p[0]! + m[6]! * p[1]! + m[10]! * p[2]! + m[14]!,
  ];
}
function parse(input: Uint8Array) {
  if (input.byteLength < 28 || input.byteLength > maxVehicleGlbBytes)
    fail("input must be a self-contained .glb no larger than 32 MiB");
  const v = new DataView(input.buffer, input.byteOffset, input.byteLength);
  if (
    v.getUint32(0, true) !== 0x46546c67 ||
    v.getUint32(4, true) !== 2 ||
    v.getUint32(8, true) !== v.byteLength ||
    v.getUint32(16, true) !== 0x4e4f534a
  )
    fail("expected a GLB 2.0 file");
  const size = v.getUint32(12, true);
  const offset = 20 + size;
  if (
    size > 2 * 1024 * 1024 ||
    size % 4 ||
    offset + 8 > v.byteLength ||
    v.getUint32(offset + 4, true) !== 0x004e4942
  )
    fail("invalid or unsupported embedded buffer");
  const bytes = v.getUint32(offset, true);
  if (bytes % 4 || offset + 8 + bytes !== v.byteLength)
    fail("truncated or unsupported GLB chunks");
  let g: Document;
  try {
    g = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(
        input.subarray(20, offset),
      ),
    ) as Document;
  } catch {
    return fail("invalid JSON metadata");
  }
  if (!g || typeof g !== "object" || g.asset?.version !== "2.0")
    fail("invalid GLB metadata");
  const buffers = list(g.buffers, 1, "buffer");
  if (
    buffers.length !== 1 ||
    buffers[0]?.uri !== undefined ||
    !int(buffers[0]?.byteLength, bytes) ||
    bytes - buffers[0].byteLength > 3
  )
    fail("external buffers are not supported");
  if (
    list(g.images, 1000, "image").length ||
    list(g.textures, 1000, "texture").length
  )
    fail(
      "image textures are not supported; export material colors or bake textures into vertex colors",
    );
  if (
    list(g.skins, 1000, "skin").length ||
    list(g.animations, 1000, "animation").length
  )
    fail("export a static model without armatures or animations");
  if (list(g.extensionsRequired, 100, "extension").length)
    fail("export without required extensions or mesh compression");
  return {
    g,
    bin: new DataView(
      input.buffer,
      input.byteOffset + offset + 8,
      buffers[0]!.byteLength,
    ),
  };
}
type Reader = {
  count: number;
  components: number;
  get: (i: number) => number[];
};
function read(
  a: Accessor,
  views: View[],
  bin: DataView,
  role: "position" | "normal" | "color" | "index",
): Reader {
  if (a.sparse !== undefined || !int(a.count, MAX_TRIS * 3) || a.count < 1)
    fail("unsupported or excessive " + role + " accessor");
  const v = at(views, a.bufferView, "buffer view");
  const comp =
    a.type === "SCALAR" ? 1 : a.type === "VEC3" ? 3 : a.type === "VEC4" ? 4 : 0;
  const t = a.componentType;
  if (
    (role === "position" || role === "normal") &&
    (t !== 5126 || comp !== 3 || a.normalized)
  )
    fail("positions/normals must be float VEC3");
  if (
    role === "index" &&
    (comp !== 1 || ![5121, 5123, 5125].includes(t) || a.normalized)
  )
    fail("only unsigned triangle indices are supported");
  if (
    role === "color" &&
    (![3, 4].includes(comp) ||
      (t !== 5126 && (![5121, 5123].includes(t) || !a.normalized)))
  )
    fail("unsupported vertex color accessor");
  const unit = t === 5121 ? 1 : t === 5123 ? 2 : 4,
    row = unit * comp;
  const viewStart = v.byteOffset ?? 0,
    start = a.byteOffset ?? 0,
    stride = v.byteStride ?? row;
  if (
    v.buffer !== 0 ||
    !int(v.byteLength, bin.byteLength) ||
    !int(viewStart, bin.byteLength) ||
    !int(start, v.byteLength) ||
    !int(stride, 252) ||
    stride < row ||
    stride % unit ||
    (viewStart + start) % unit ||
    viewStart + v.byteLength > bin.byteLength ||
    start + (a.count - 1) * stride + row > v.byteLength
  )
    fail("accessor exceeds its buffer");
  const sample = (o: number) =>
    t === 5126
      ? bin.getFloat32(o, true)
      : t === 5125
        ? bin.getUint32(o, true)
        : t === 5123
          ? bin.getUint16(o, true) / (a.normalized ? 65535 : 1)
          : bin.getUint8(o) / (a.normalized ? 255 : 1);
  return {
    count: a.count,
    components: comp,
    get: (i) => {
      if (!int(i, a.count - 1)) fail("triangle index out of range");
      const s = viewStart + start + i * stride;
      const n = Array.from({ length: comp }, (_, k) => sample(s + k * unit));
      if (n.some((x) => !Number.isFinite(x))) fail("non-finite " + role);
      return n;
    },
  };
}
type Corner = { p: Vec3; rgb: Vec3 };
export function compileVehicleGlb(
  input: Uint8Array,
  options: { front?: Axis; up?: Axis } = {},
) {
  const { g, bin } = parse(input),
    fwd = axis(options.front ?? "+Z"),
    up = axis(options.up ?? "+Y");
  if (Math.abs(dot(fwd, up)) > 0.5) fail("front and up must be different axes");
  const side = cross(fwd, up);
  const axes = (p: Vec3): Vec3 => [dot(p, fwd), dot(p, up), dot(p, side)];
  const views = list(g.bufferViews, 2048, "buffer view"),
    ac = list(g.accessors, 2048, "accessor");
  const meshes = list(g.meshes, 512, "mesh"),
    nodes = list(g.nodes, 1024, "node");
  const scenes = list(g.scenes, 128, "scene"),
    mats = list(g.materials, 256, "material");
  const roots = list(
    at(scenes, g.scene ?? 0, "scene").nodes,
    1024,
    "scene node",
  );
  const corners: Corner[] = [];
  const visited = new Set<number>();
  let triangleCount = 0;
  const walk = (id: number, parent: number[], depth: number) => {
    if (depth > 64 || visited.has(id)) fail("repeated or too-deep scene node");
    const n = at(nodes, id, "node");
    visited.add(id);
    if (n.skin !== undefined) fail("skinned model is not static");
    const m = multiply(parent, local(n));
    if (m.some((x) => !Number.isFinite(x) || Math.abs(x) > 1e12))
      fail("unsupported scene transform");
    if (n.mesh !== undefined) {
      const body = at(meshes, n.mesh, "mesh");
      const a: Vec3 = [m[0]!, m[1]!, m[2]!],
        b: Vec3 = [m[4]!, m[5]!, m[6]!],
        c: Vec3 = [m[8]!, m[9]!, m[10]!];
      const n0 = cross(b, c),
        n1 = cross(c, a),
        n2 = cross(a, b),
        d = dot(a, n0);
      if (Math.abs(d) < 1e-30) fail("collapsed mesh transform");
      for (const p of list(body.primitives, 256, "primitive")) {
        if (
          (p.mode ?? 4) !== 4 ||
          p.extensions !== undefined ||
          p.targets?.length
        )
          fail(
            "export plain indexed triangle meshes without morph targets or compression",
          );
        const pos = read(
          at(ac, p.attributes?.["POSITION"] ?? -1, "position"),
          views,
          bin,
          "position",
        );
        const na = p.attributes["NORMAL"];
        const normal =
          na === undefined
            ? null
            : read(at(ac, na, "normal"), views, bin, "normal");
        const ca = p.attributes["COLOR_0"];
        const tint =
          ca === undefined
            ? null
            : read(at(ac, ca, "color"), views, bin, "color");
        const ix =
          p.indices === undefined
            ? null
            : read(at(ac, p.indices, "index"), views, bin, "index");
        if (
          (normal && normal.count !== pos.count) ||
          (tint && tint.count !== pos.count)
        )
          fail("vertex attribute counts do not match");
        const count = ix?.count ?? pos.count;
        triangleCount += count / 3;
        if (count % 3 || triangleCount > MAX_TRIS)
          fail(
            "reduce the model to 40,000 triangles or fewer before uploading",
          );
        const mat =
          p.material === undefined ? null : at(mats, p.material, "material");
        if (
          mat &&
          ((mat.alphaMode ?? "OPAQUE") !== "OPAQUE" ||
            mat.pbrMetallicRoughness?.baseColorTexture !== undefined)
        )
          fail("use opaque, untextured materials");
        const base =
          mat?.pbrMetallicRoughness?.baseColorFactor === undefined
            ? [1, 1, 1, 1]
            : array(mat.pbrMetallicRoughness.baseColorFactor, 4, "base color");
        if (base.some((x) => x < 0 || x > 1) || base[3] !== 1)
          fail("use opaque material colors");
        const transformed = new Map<number, Vec3>(),
          shades = new Map<number, number>();
        const locate = (j: number) => {
          let v = transformed.get(j);
          if (v) return v;
          v = axes(point(m, pos.get(j)));
          if (v.some((x) => !Number.isFinite(x) || Math.abs(x) > 1e15))
            fail("invalid vertex transformed position");
          transformed.set(j, v);
          return v;
        };
        const shade = (v: Vec3) =>
          0.7 +
          0.23 * Math.max(0, dot(v, sun)) +
          0.12 * Math.max(0, dot(v, fill));
        for (let k = 0; k < count; k += 3) {
          const ids = [0, 1, 2].map((off) =>
            ix ? ix.get(k + off)[0]! : k + off,
          );
          if (d < 0) ids.reverse();
          const ps = ids.map(locate);
          const flat = cross(sub(ps[1]!, ps[0]!), sub(ps[2]!, ps[0]!));
          if (Math.hypot(...flat) < 1e-22) continue;
          for (let corner = 0; corner < 3; corner++) {
            const j = ids[corner]!;
            let s = shades.get(j);
            if (s === undefined) {
              if (normal) {
                const v = normal.get(j);
                s = shade(
                  norm(
                    axes(
                      [0, 1, 2].map(
                        (l) =>
                          (n0[l]! * v[0]! + n1[l]! * v[1]! + n2[l]! * v[2]!) /
                          d,
                      ) as Vec3,
                    ),
                  ),
                );
                shades.set(j, s);
              } else s = shade(norm(flat));
            }
            const t = tint?.get(j) ?? [1, 1, 1];
            if (t.some((x) => x < 0 || x > 1) || (t.length === 4 && t[3] !== 1))
              fail("use opaque vertex colors");
            const rgb = [0, 1, 2].map((l) =>
              Math.round(255 * clamp(gamut(clamp(base[l]! * t[l]!)) * s!)),
            ) as Vec3;
            corners.push({ p: ps[corner]!, rgb });
          }
        }
      }
    }
    for (const child of list(n.children, 1024, "child"))
      walk(child, m, depth + 1);
  };
  for (const i of roots) walk(i, ID, 0);
  if (!corners.length)
    fail("no usable surface triangles in the selected scene");
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (const { p } of corners)
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i]!, p[i]!);
      hi[i] = Math.max(hi[i]!, p[i]!);
    }
  const dx = hi[0]! - lo[0]!,
    dy = hi[1]! - lo[1]!,
    dz = hi[2]! - lo[2]!;
  if (Math.min(dx, dy, dz) < 1e-10) fail("model must have three dimensions");
  const scale = Math.min(
      2.12 / dx,
      (2 * vehicleParkingEnvelope.maxZ - 0.01) / dz,
      1.51 / dy,
    ),
    center = [(lo[0]! + hi[0]!) / 2, lo[1]!, (lo[2]! + hi[2]!) / 2];
  if (dx * scale < 1.5 || dz * scale < 0.5 || dy * scale < 0.2)
    fail(
      "model proportions do not fit; check the front/up axes and remove detached helper geometry",
    );
  const vertices: Corner[] = [];
  const lookup = new Map<string, number>(),
    indices = new Uint16Array(corners.length);
  for (let i = 0; i < corners.length; i++) {
    const c = corners[i]!,
      p = c.p.map(
        (x, j) => Math.round(1e6 * (x - center[j]!) * scale) / 1e6,
      ) as Vec3;
    const key = p.join(",") + ":" + c.rgb.join(",");
    let v = lookup.get(key);
    if (v === undefined) {
      v = vertices.length;
      if (v >= MAX_VERTICES)
        fail(
          "mesh exceeds 50,000 vertices after conversion; reduce it before uploading",
        );
      lookup.set(key, v);
      vertices.push({ p, rgb: c.rgb });
    }
    indices[i] = v;
  }
  const bytes = new ArrayBuffer(
      16 + vertices.length * vertexStride + 2 * indices.length,
    ),
    view = new DataView(bytes);
  view.setUint32(0, 0x46445631);
  view.setUint32(4, vertices.length, true);
  view.setUint32(8, indices.length, true);
  vertices.forEach(({ p, rgb }, i) => {
    const j = 16 + i * vertexStride;
    p.forEach((x, k) => view.setFloat32(j + 4 * k, x, true));
    rgb.forEach((x, k) => view.setUint8(j + 20 + k, x));
    view.setUint8(j + 23, 255);
  });
  indices.forEach((j, i) =>
    view.setUint16(16 + vertices.length * vertexStride + 2 * i, j, true),
  );
  decodeVehicleMesh(bytes);
  return new Uint8Array(bytes);
}
