import { retryAsset, retryUrl } from "./assetRetry";
import {
  Color,
  Group,
  InstancedMesh,
  Mesh,
  Object3D,
  PlaneGeometry,
  type BufferGeometry,
  type Material,
  type Matrix4,
  type WebGLRenderer,
  type Frustum,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { ground, terrain } from "./valley";
import { random, type Surfaces } from "./materials";
import { forestMaterials, loadForestMaps, type ForestMaterials } from "./forestMaterials";
import { sunlight } from "./forestLight";
import { instanceWindow } from "./instanceWindow";
import { Timber } from "./timber";
import { trail, doorAt, platformDistance, galleryClearance } from "./route";

const scans = {
  sapling: "shrub02",
  willow: "shrub02",
  nettle: "shrub03",
  fern: "fern",
  bracken: "fern",
  grass: "grass",
  sorrel: "sorrel",
  bank: "bank",
  log: "log",
  stump: "stump",
  roots: "roots",
  stick: "branch",
  branch: "branch",
  boulder: "stone",
  stone: "stone",
  slab: "stone",
} as const;
type Model = keyof typeof scans | "sprig" | "leaf" | "crown" | "ivy";
type Source = {
  geometry: BufferGeometry;
  material: Material;
  transform?: Matrix4;
};
type Library = Map<Model, Source>;

// Each scan has its own UVs, pivot and scale. Retain the node transform
// that decodes the quantized vertex positions when instancing it.
async function loadScans() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  try {
    const { scene } = await retryAsset((attempt) =>
      loader.loadAsync(retryUrl("/meadow/woods/understory.glb", attempt)),
    );
    return scene;
  } catch (error) {
    console.warn("Understory scans unavailable", error);
    return new Group();
  }
}

function card(left: number, bottom: number, right: number, top: number) {
  const geometry = new PlaneGeometry(1, 1, 2, 2);
  const uv = geometry.getAttribute("uv"),
    pos = geometry.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = uv.getX(i),
      y = uv.getY(i);
    pos.setXYZ(i, x - 0.5, y, 0.22 * y * y - 0.38 * (x - 0.5) ** 2);
    uv.setXY(i, left + x * (right - left), bottom + y * (top - bottom));
  }
  geometry.computeVertexNormals();
  return geometry;
}

function library(scene: Group, m: ForestMaterials) {
  const models: Library = new Map();
  scene.traverse((node) => {
    const obj = node as Mesh<BufferGeometry, Material>;
    if (!obj.isMesh) return;
    const id = obj.name as keyof typeof scans;
    obj.updateMatrix();
    models.set(id, {
      geometry: obj.geometry,
      material: m[scans[id]],
      transform: obj.matrix.clone(),
    });
    obj.material.dispose();
  });
  models.set("sprig", {
    geometry: card(0.29, 0.79, 0.643, 0.399),
    material: m.bough,
  });
  models.set("leaf", {
    geometry: card(0.045, 0.715, 0.207, 0.588),
    material: m.twig,
  });
  models.set("ivy", {
    geometry: card(0.045, 0.715, 0.207, 0.588),
    material: m.twig,
  });
  models.set("crown", {
    geometry: card(0.512, 0.532, 0.989, 0.992),
    material: m.crown,
  });
  return models;
}

class Scatter {
  private batches = new Map<Model, Array<{ matrix: Matrix4; color: Color }>>();
  private obj = new Object3D();
  constructor(
    private source: Library,
    private rand: () => number,
  ) {}
  place(
    id: Model,
    x: number,
    y: number,
    d: number,
    scale: number,
    yaw = this.rand() * 6.28,
    tilt = 0,
    roll = 0,
    stretch = 1,
  ) {
    if (
      ["boulder", "stone", "slab", "bank", "stump", "log"].includes(id) &&
      !galleryClearance(x, d, scale * (id === "log" ? 2.4 : id === "bank" ? 1.9 : 1.2))
    )
      return;
    const obj = this.obj;
    obj.position.set(x, y, -d);
    obj.scale.set(scale * stretch, scale, scale);
    obj.rotation.set(tilt, yaw, roll, "YXZ");
    obj.updateMatrix();
    const source = this.source.get(id);
    if (!source) return;
    const { transform } = source;
    if (transform) obj.matrix.multiply(transform);
    const warmth = this.rand();
    const shade = 0.74 + this.rand() * 0.39;
    if (y < 2 && platformDistance(x, d) < 0.42) return;
    const color =
      id === "roots"
        ? new Color(1.62, 1.57, 1.49)
        : id === "leaf"
          ? new Color(1.59, 0.81, 0.47)
          : id === "ivy"
            ? new Color(1.03, 1.18, 1.08)
            : id === "fern" || id === "bracken"
              ? new Color(0.95 + warmth ** 6 * 0.51, 1 - warmth ** 6 * 0.22, 1.19 - warmth * 0.31)
              : new Color(0.87 + warmth * 0.28, 0.95 + warmth * 0.06, 1.18 - warmth * 0.34);
    if (!this.batches.has(id)) this.batches.set(id, []);
    this.batches.get(id)!.push({ matrix: obj.matrix.clone(), color: color.multiplyScalar(shade) });
  }
  finish(group: Group, windows: Map<InstancedMesh, ReturnType<typeof instanceWindow>>) {
    for (const [id, items] of this.batches) {
      const { geometry, material } = this.source.get(id)!;
      const batch = new InstancedMesh(geometry, material, items.length);
      batch.name = id;
      // Keep the tall silhouettes to the fog limit. Low detail such as leaf
      // litter disappears sooner, with the shader tapering it out first.
      batch.userData["reach"] = ["leaf", "grass", "sorrel", "branch", "stick", "ivy"].includes(id)
        ? 18
        : 36;
      items.forEach(({ matrix, color }, i) => {
        batch.setMatrixAt(i, matrix);
        batch.setColorAt(i, color);
      });
      // Cull individual scans inside the broad ten-metre forest chunks.
      // Tiny leaf cards cost less to draw than to copy on every scroll.
      if (items.length >= 12 && id in scans) {
        batch.computeBoundingSphere();
        const bounds = new Float32Array(items.length * 4);
        const sphere = geometry.boundingSphere!.clone();
        items.forEach(({ matrix }, i) => {
          sphere.copy(geometry.boundingSphere!).applyMatrix4(matrix);
          // Include the pivot used by the distance fade and the full wind sway.
          sphere.expandByPoint(this.obj.position.setFromMatrixPosition(matrix));
          sphere.center.toArray(bounds, 4 * i);
          bounds[4 * i + 3] = sphere.radius * 1.04 + 0.05;
        });
        windows.set(batch, instanceWindow(bounds, batch.instanceMatrix, batch.instanceColor!));
      }
      group.add(batch);
    }
  }
}

type Tree = { x: number; d: number; r: number };
function grow(tree: Tree, timber: Timber, plants: Scatter, random: () => number) {
  const { x, d, r } = tree;
  const y = ground(x, d);
  const near = Math.abs(x - trail(d)) < 8.5;
  const mature = r > 0.28;
  const height = 9 + 12 * r + random() * 10,
    lean = (random() - 0.5) * 3.6,
    drift = (random() - 0.5) * 3;
  const base = 0.75 + random() * 0.59;
  const twist = random() - 0.5;
  const sides = near ? (mature ? 21 : 11) : 8;
  const grain = 1 + random() * 0.63;
  const spine: Parameters<Timber["limb"]>[0] = [
    [x, y - 1, d, r * 1.83],
    [x, y + 0.06, d, r * 1.57],
    [x + twist * r * 0.28, y + 0.46, d, r * 1.23],
    [x + lean * 0.071 + twist * 0.26, y + 1.55, d + drift * 0.1, r * 1.045],
    [x + lean * 0.18 + twist * 0.47, y + 3.72, d + drift * 0.15, r],
    [x + lean * 0.42, y + height * 0.42, d + drift * 0.3, r * 0.87],
    [x + lean * 0.61, y + height * 0.66, d + drift * 0.73, r * 0.56],
    [x + lean, y + height, d + drift, 0.032],
  ];
  timber.limb(spine, sides, base, 0.66, grain);
  // Interpolate the actual trunk, including bends and taper, for every
  // attached twig and climbing shoot.
  function at(h: number) {
    const i = spine.findIndex((point) => point[1] >= y + h);
    const b = spine[i < 0 ? spine.length - 1 : i]!,
      a = spine[i < 0 ? spine.length - 2 : i - 1]!;
    const t = Math.min(1, (y + h - a[1]) / (b[1] - a[1]));
    return {
      ax: a[0] + (b[0] - a[0]) * t,
      az: a[2] + (b[2] - a[2]) * t,
      radius: a[3] + (b[3] - a[3]) * t,
    };
  }
  if (near && mature && Math.sin(d * 1.72 + x * 4) > 0.23) {
    const side = x > trail(d) ? -1 : 1;
    const vineHeight = 2.3 + 1.64 * Math.cos(d * 12);
    for (let i = 0; i < vineHeight * 13; i++) {
      const h = 0.18 + i * 0.077;
      const { ax, az, radius } = at(h);
      const a = side * 1.04 + 0.58 * Math.sin(h * 1.72 + x) + 0.34 * Math.sin(i * 2.4);
      const extent = radius * 1.04;
      plants.place(
        "ivy",
        ax + Math.sin(a) * extent,
        y + h,
        az - Math.cos(a) * extent,
        0.21 + 0.095 * Math.cos(i * 1.47),
        a,
        0.31,
        1.04 * Math.cos(i * 2.55),
      );
    }
  }
  if (near && mature) {
    for (let j = 0; j < 7; j++) {
      const angle = j * 0.89 + random() * 0.44;
      const length = r * (2.2 + random() * 2.45);
      const dx = Math.cos(angle),
        dz = Math.sin(angle);
      const u = x + dx * length,
        v = d + dz * length;
      if (Math.abs(u - trail(v)) < (v > 91 && v < 134 ? 1.3 : 0.65)) continue;
      timber.limb(
        [
          [x + dx * r * 0.6, y + r * 1.92, d + dz * r * 0.6, r * 0.39],
          [x + dx * r * 1.17, y + 0.54 * r, d + dz * r * 1.17, r * 0.375],
          [
            x + dx * length * 0.71,
            ground(x + dx * length * 0.71, d + dz * length * 0.71) + 0.06,
            d + dz * length * 0.71,
            r * 0.235,
          ],
          [u, ground(u, v) - 0.11, v, 0.04],
        ],
        9,
        base,
        1,
        0.84,
      );
    }
  }
  // Wispy dead lower limbs below the green canopy. Growth follows a
  // spiral, with staggered forks and individual drooping needle clusters.
  const count = near ? 10 : 6;
  const first = (mature ? 3.68 : 2.75) + random() * 4.3;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39 + x;
    const len = (1.24 + random() * 2.05) * (mature ? 1 : 0.75);
    const dx = Math.sin(angle),
      dz = -Math.cos(angle);
    const h = first + i * 0.91;
    const { ax, az } = at(h);
    const rise = 0.21 + random() * 0.97;
    const u = ax + len * dx,
      v = az + len * dz;
    const size = 0.054 + r * 0.12;
    const dry = i < 2 && random() < 0.68;
    timber.limb(
      [
        [ax, y + h, az, size],
        [ax + dx * len * 0.53, y + h + 0.13, az + dz * len * 0.53, size * 0.56],
        [u, y + h + rise, v, 0.012],
      ],
      near ? 7 : 4,
      base,
      0.21,
    );
    if (near && i < 6) {
      for (const side of [-1, 1]) {
        const t = 0.47 + random() * 0.26;
        const x0 = ax + dx * t * len,
          z0 = az + dz * t * len;
        const y0 = y + h + 0.13 + (t - 0.53) * rise;
        const a = angle + side * (0.52 + 0.7 * random());
        const distance = (1 - t) * len * 1.27;
        const x1 = x0 + distance * Math.sin(a),
          z1 = z0 - distance * Math.cos(a);
        timber.limb(
          [
            [x0, y0, z0, size * 0.47],
            [x1, y0 + 0.26, z1, 0.008],
          ],
          5,
          base,
        );
        if (!dry)
          for (let j = 0; j < 3; j++) {
            plants.place(
              "sprig",
              x0 + (x1 - x0) * j * 0.31,
              y0 + 0.087 * j,
              z0 + (z1 - z0) * j * 0.31,
              0.89 + random() * 0.83,
              a + random() - 0.5,
              1.28 + random() * 0.61,
              random() - 0.5,
            );
          }
      }
    }
    if (dry) continue;
    if (i > 2)
      plants.place(
        "crown",
        ax + dx * len * 0.36,
        y + h,
        az + dz * len * 0.36,
        1.96 + random() * 2.46,
        angle,
        1.28 + random() * 0.6,
        twist,
        1.33,
      );
    if (near)
      for (let j = 0; j < 4; j++)
        plants.place(
          "sprig",
          u - dx * j * 0.21,
          y + h + rise - j * 0.08,
          v - dz * j * 0.21,
          1.25 + random(),
          angle + random() * 1.9 - 0.95,
          1.26 + random() * 0.66,
          random() - 0.5,
        );
  }
}

// Follow both axes of the actual bank so fallen wood makes contact at
// each end, even where the trail winds across a steep hillside.
function settle(
  scatter: Scatter,
  id: Model,
  x: number,
  d: number,
  size: number,
  yaw: number,
  length: number,
  lift: number,
) {
  const dx = Math.cos(yaw) * length * 0.5,
    dz = Math.sin(yaw) * length * 0.5;
  const a = ground(x - dx, d - dz),
    b = ground(x + dx, d + dz);
  scatter.place(
    id,
    x,
    Math.min(ground(x, d) + 0.04 * size, (a + b) * 0.5 + lift * size),
    d,
    size,
    yaw,
    0,
    Math.atan2(b - a, length),
  );
}

function floor(plants: Scatter, start: number, rng: () => number) {
  for (let i = 0; i < 142; i++) {
    const d = start + 10 * rng();
    if (d < 85.2 || d > 154.8) continue;
    const offset = (rng() < 0.5 ? 1 : -1) * ((d > 91 && d < 134 ? 1.35 : 0.78) + 9 * rng() ** 1.65);
    const x = trail(d) + offset;
    const bank = Math.abs(offset);
    const cover = 0.5 + 0.25 * Math.sin(1.7 * x + 0.92 * d) + 0.25 * Math.cos(0.62 * d - x);
    const y = ground(x, d);
    if (i < 23 && bank > 1.42) {
      const size = (0.23 + rng() ** 1.5 * 1.19) * Math.min(1, bank * 0.46);
      const id = i % 3 === 0 ? "boulder" : i % 3 === 1 ? "slab" : "stone";
      plants.place(
        id,
        x,
        y - size * (id === "slab" ? 0.09 : 0.17),
        d,
        size,
        rng() * 6,
        rng() * 0.49 - 0.21,
        rng() * 0.3 - 0.15,
      );
    }
    if (cover > 0.26 && bank < 6.5) {
      const growth = (0.96 + 1.53 * rng()) * Math.min(1, bank * 0.78);
      const size = d > 91 && d < 134 ? Math.min(growth, (bank - 0.64) * 1.3) : growth;
      plants.place(
        i % 3 ? "fern" : "bracken",
        x,
        y - 0.034,
        d,
        size,
        rng() * 6,
        rng() * 0.32 - 0.16,
        rng() * 0.4 - 0.2,
      );
    }
    if (bank > 6.7 && cover > 0.36)
      plants.place("crown", x, y - 0.08, d, 1.04 + 1.53 * rng(), rng() * 6, 0.36);
    if (bank < 3) {
      for (let j = 0; j < 3; j++) {
        const px = x + rng() * 0.69 - 0.345,
          pd = d + rng() * 0.62 - 0.31;
        if (rng() >= 0.36) continue;
        plants.place("sorrel", px, ground(px, pd) - 0.017, pd, 1.78 + rng() * 1.45);
      }
    }
  }
  // Saplings grow in colonies rather than a grid, mixed with nettles
  // along the areas where the ground rises at the edge of the path.
  const patch = random(4621 + start);
  for (let j = 0; j < 18; j++) {
    const distance = start + patch() * 9.5;
    if (distance < 86 || distance > 152) continue;
    const sign = patch() < 0.5 ? -1 : 1;
    const offset = 1.19 + patch() ** 1.4 * 6.7;
    const angle = patch() * 6.28;
    for (let k = 0; k < 4; k++) {
      const d = distance + patch() * 0.93;
      const x = trail(d) + sign * (offset + patch() * 0.72);
      const species = offset < 2.3 || k === 3 ? "nettle" : k === 2 ? "willow" : "sapling";
      const scale = species === "nettle" ? 0.52 + patch() * 1.25 : 0.45 + patch() * 0.83;
      plants.place(
        species,
        x,
        ground(x, d) - 0.06,
        d,
        scale,
        angle + k * 2.4,
        0.55 * patch() - 0.2,
        0.95 * patch() - 0.42,
      );
    }
  }
  // Short fronds growing in the humus at the foot of larger plants.
  for (let j = 0; j < 16; j++) {
    const d = start + patch() * 9.56;
    if (d < 85.6 || d > 154) continue;
    const side = patch() < 0.5 ? -1 : 1;
    const margin = 0.97 + patch() * 1.47;
    for (let k = 0; k < 3; k++) {
      const z = d + patch() * 0.52,
        x = trail(z) + side * (margin + patch() * 0.64);
      plants.place(
        "bracken",
        x,
        ground(x, z) - 0.02,
        z,
        0.58 + patch() * 1.35,
        patch() * 6.28,
        patch() * 0.63 - 0.31,
      );
    }
  }
  for (let j = 0; j < 190; j++) {
    const d = start + 10 * rng();
    if (d < 85 || d > 154.6) continue;
    const x = trail(d) + (rng() - 0.5) * 5.65;
    const y = ground(x, d);
    const angle = rng() * Math.PI * 2;
    if (j < 22)
      plants.place(
        j % 3 ? "stick" : "branch",
        x,
        y + 0.033,
        d,
        0.23 + rng() * 0.51,
        angle,
        0,
        rng() * 0.7,
      );
    else if (j < 53) plants.place("stone", x, y - 0.008, d, 0.025 + rng() * 0.08, angle);
    else
      plants.place(
        "leaf",
        x,
        y + 0.017,
        d,
        0.045 + rng() * 0.102,
        angle,
        1.5 + rng() * 0.12,
        rng() - 0.5,
        0.7,
      );
  }
}

export function loadForest(loadedOne: () => void) {
  return Promise.all([
    loadScans().then((model) => {
      loadedOne();
      return model;
    }),
    loadForestMaps(loadedOne),
  ]);
}

export async function forest(
  s: Surfaces,
  mobile: boolean,
  [models, maps]: Awaited<ReturnType<typeof loadForest>>,
) {
  const sun = sunlight(mobile);
  const m = forestMaterials(s, sun.depth, maps);
  const sources = library(models, m);
  const group = new Group();
  const trees: Tree[] = [];
  const chunks: Group[] = [];
  const windows = new Map<InstancedMesh, ReturnType<typeof instanceWindow>>();
  for (let i = 0; i < 8; i++) {
    // Give scrolling and input a turn between sections of the forest.
    await new Promise((resolve) => setTimeout(resolve, 0));
    const start = 80 + i * 10,
      randomAt = random(7529 + start),
      layout = random(982 + start);
    const section = new Group();
    const land = terrain(s, start, Math.min(doorAt, start + 10));
    land.material = m.ground;
    section.add(land);
    const treesHere = new Timber();
    const flora = new Scatter(sources, random(3972 + start));
    for (let k = 0; k < 97; k++) {
      const d = start + layout() * 10;
      if (d < 86.7 || d > 155) continue;
      const x = trail(d) + (layout() - 0.5) * 42;
      const offset = Math.abs(x - trail(d));
      const r = 0.064 + layout() ** 2.14 * 0.74;
      if (d > 93 && d < 100 && x > 0 && x < 4) continue;
      if (d > 91 && d < 134 && offset < 2.4 + 1.4 * r) continue;
      if (offset < 1.63 + 1.38 * r || (d > 136 && Math.hypot(x, 155 - d) < 10.4)) continue;
      if (trees.some((t) => Math.hypot(t.x - x, t.d - d) < r + t.r + 0.77)) continue;
      const tree = { x, d, r };
      trees.push(tree);
      grow(tree, treesHere, flora, randomAt);
    }
    section.add(treesHere.mesh(m.bark));
    floor(flora, start, random(5782 + start));
    for (const [d, side, angle, size] of [
      [92, -1, 0.8, 0.68],
      [103, 1, 1.67, 1.09],
      [112, -1, -0.51, 0.82],
      [120, 1, 0.84, 0.73],
      [131, -1, 1.2, 1.18],
      [139, 1, 0.16, 1.24],
    ] as const) {
      if (d < start || d >= start + 10) continue;
      const x = trail(d) + side * 3.66;
      settle(flora, "log", x, d, size, angle, 3.84 * size, -0.244);
      const stump = trail(d) - side * 2;
      flora.place("stump", stump, ground(stump, d) - 0.13, d, 0.68 + randomAt() * 0.54);
    }
    for (const d of [89.2, 134.1, 138, 145.8, 150.2]) {
      if (d < start || d >= start + 10) continue;
      const x = trail(d) + randomAt() * 1.26 - 0.63;
      settle(flora, "roots", x, d, 0.81 + randomAt() * 0.45, randomAt() - 0.5, 1.45, -0.027);
    }
    // Eroded walls of intertwined roots where the trail cuts into a bank.
    for (const [d, side, size] of [
      [91, 1, 0.85],
      [97, -1, 0.75],
      [104, 1, 0.69],
      [113, 1, 0.84],
      [119, -1, 0.84],
      [129, 1, 0.96],
      [137, -1, 0.74],
      [148, 1, 0.81],
    ] as const) {
      if (d < start || d >= start + 10) continue;
      const x = trail(d) + side * 2.92;
      const angle = (-side * Math.PI) / 2 - Math.atan2(trail(d + 1) - trail(d - 1), 2);
      settle(flora, "bank", x, d, size, angle, 3.76 * size, -0.46);
    }
    if (start === 150) {
      // Fine trailing leaves catch the light between the moss and arch.
      for (const side of [-1, 1]) {
        for (let j = 0; j < 12; j++) {
          const x = side * (1.16 + 0.088 * j),
            top = 5.24 + randomAt() * 0.73;
          const length = 6 + randomAt() * 17;
          for (let k = 0; k < length; k++) {
            flora.place(
              "ivy",
              x + 0.049 * Math.sin(k * 2.2),
              top - k * 0.101,
              doorAt - 0.32 - j * 0.102,
              0.17 + randomAt() * 0.13,
              randomAt() - 0.5,
              -0.12,
              Math.PI + Math.sin(k * 2.4),
            );
          }
        }
      }
    }
    flora.finish(section, windows);
    group.add(section);
    chunks.push(section);
  }
  return {
    group,
    m,
    sun,
    resetSun() {
      // The sunlight pass needs all occluders, including off-camera ones.
      for (const [mesh, select] of windows) mesh.count = select();
      sun.reset();
    },
    update(renderer: WebGLRenderer, d: number, view: Frustum, reflection?: Frustum) {
      group.visible = d > 45;
      if (!group.visible) return;
      sun.bake(renderer, group);
      chunks.forEach((chunk, i) => {
        const delta = 80 + 10 * i - d;
        const reverse = d > 154;
        chunk.visible = delta < (reverse ? 14 : 40) && delta > (reverse ? -48 : -19);
        if (!chunk.visible) return;
        const distance = reverse ? -delta - 10 : delta;
        for (const mesh of chunk.children) {
          mesh.visible = distance < (mesh.userData["reach"] ?? 40);
          if (mesh.visible && mesh instanceof InstancedMesh) {
            const select = windows.get(mesh);
            if (select) mesh.count = select(view, reflection);
          }
        }
      });
    },
    dispose() {
      m.dispose();
      sun.dispose();
    },
  };
}
