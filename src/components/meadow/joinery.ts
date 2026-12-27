import { retryAsset, retryUrl } from "./assetRetry";
import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";
import { random } from "./materials";

const finishes = ["oak", "aged", "steel", "concrete", "hide", "bed"] as const;
type Finish = (typeof finishes)[number];
export const finishCount = finishes.length * 4;
export async function loadFinishes(loadedOne: () => void) {
  const loader = new TextureLoader();
  const fetchMap = async (name: string, srgb = false) => {
    const t = await retryAsset((attempt) =>
      loader.loadAsync(retryUrl("/meadow/workshop/" + name + ".webp", attempt)),
    );
    t.wrapS = t.wrapT = RepeatWrapping;
    loadedOne();
    if (srgb) t.colorSpace = SRGBColorSpace;
    t.anisotropy = srgb ? 4 : 2;
    return t;
  };
  async function load(name: Finish) {
    const [map, normalMap, roughnessMap, aoMap] = await Promise.all([
      fetchMap(name, true),
      fetchMap(name + "-n"),
      fetchMap(name + "-Rough"),
      fetchMap(name + "-AO"),
    ]);
    return { map, normalMap, roughnessMap, aoMap };
  }
  const loaded = {} as Record<Finish, Awaited<ReturnType<typeof load>>>;
  await Promise.all(
    finishes.map(async (name) => {
      loaded[name] = await load(name);
    }),
  );
  return loaded;
}
export type Finishes = Awaited<ReturnType<typeof loadFinishes>>;

export function coating(
  maps: Finishes,
  name: Finish,
  color: number,
  roughness: number,
  metalness = 0,
  relief = 1,
) {
  const material = new MeshStandardMaterial({
    ...maps[name],
    color,
    roughness,
    metalness,
    normalScale: new Vector2(relief, relief),
    aoMapIntensity: 1.05,
    vertexColors: true,
  });
  material.userData["finish"] = name;
  // Aged areas scatter more light. The tint includes each board's wear
  // and a small highlight on its eased edges.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      `#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.11*(1.-vColor.r),.09,1.);`,
    );
  };
  return material;
}

// Reuse the unit corner normals, but reconstruct each roundover in metres.
// Scaling a beveled unit cube would stretch its radius along the grain.
function roundedStock(segments: number) {
  // Index each face once. Keep the UV seams at corners so the end grain
  // can be mapped independently of the two long sides.
  const box = new RoundedBoxGeometry(1, 1, 1, segments, 0.1);
  const count = box.getAttribute("position").count;
  const faces = Float32Array.from({ length: count }, (_, i) =>
    Math.floor((i * 6) / count),
  );
  box.setAttribute("face", new Float32BufferAttribute(faces, 1));
  const indexed = mergeVertices(box);
  indexed.deleteAttribute("face");
  return indexed;
}
const template = roundedStock(1);
const softTemplate = roundedStock(3);
export function mill(
  w: number,
  h: number,
  l: number,
  radius: number,
  finish?: Finish,
  seed = 0,
) {
  const source = radius > 0.028 ? softTemplate : template;
  const geo = new BufferGeometry().copy(source);
  const pos = geo.getAttribute("position"),
    n = geo.getAttribute("normal"),
    uv = geo.getAttribute("uv");
  const size = [w, h, l] as const;
  const r = Math.min(radius, 0.48 * Math.min(w, h, l));
  const oak = finish === "oak",
    aged = finish === "aged";
  const scale = oak ? 2.45 : aged ? 2.6 : finish === "hide" ? 0.68 : 2.1;
  const rand = random(seed);
  const u = rand(),
    v = rand(),
    variation = finish ? 0.84 + 0.26 * rand() : 1;
  const warmth = (rand() - 0.5) * (aged ? 0.25 : 0.105);
  const colors = new Float32Array(pos.count * 3);
  const axis = w >= h && w >= l ? 0 : h >= l ? 1 : 2;
  for (let i = 0; i < pos.count; i++) {
    for (let j = 0; j < 3; j++) {
      let p =
        Math.sign(pos.getComponent(i, j)) * (size[j]! * 0.5 - r) +
        n.getComponent(i, j) * r;
      if (aged) p += 0.0019 * Math.sin(7.2 * p + seed + j * 1.93);
      pos.setComponent(i, j, p);
    }
    // Faces in BoxGeometry order. Both wood scans run parallel to V.
    const face = Math.floor((3 * i) / pos.count);
    const a = face === 0 ? 2 : 0,
      b = face === 1 ? 2 : 1;
    if (finish) {
      const x = pos.getComponent(i, a) / scale,
        y = pos.getComponent(i, b) / scale;
      if (axis === a) uv.setXY(i, u - y, v + x);
      else uv.setXY(i, u + x, v + y);
    }
    const bevel = 1 - Math.abs(n.getComponent(i, face));
    const wear = variation * (1 + bevel * (aged ? 0.44 : 0.14));
    colors.set([wear * (1 + warmth), wear, wear * (1 - warmth)], i * 3);
  }
  geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geo;
}

export type Point = [number, number, number];
export function workshop(maps: Finishes) {
  const group = new Group();
  const rand = random(2043);
  const paints = new Map<number, MeshStandardMaterial>();
  function mat(color: number) {
    if (!paints.has(color))
      paints.set(color, new MeshStandardMaterial({ color, roughness: 0.72 }));
    return paints.get(color)!;
  }
  const timber = coating(maps, "oak", 0xe9b185, 0.91, 0, 1.3);
  const slat = coating(maps, "oak", 0x926143, 1.06);
  const black = coating(maps, "steel", 0x606a6e, 0.9, 0.66, 0.4);
  const brass = coating(maps, "steel", 0xffcf78, 0.74, 0.74, 0.27);
  const white = mat(0xe6ddd0);
  const light = new MeshBasicMaterial({
    color: new Color(0xffe8bd).multiplyScalar(2.5),
  });
  const warm = new MeshBasicMaterial({
    color: new Color(0xffad5c).multiplyScalar(1.8),
  });
  const post = coating(maps, "aged", 0xe1c4a4, 1.16, 0, 0.83);
  const batches = new Map<Material, Mesh[]>();
  function add(
    material: Material,
    geo: BufferGeometry,
    x: number,
    y: number,
    d: number,
  ) {
    const obj = new Mesh(geo, material);
    obj.position.set(x, y, -d);
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material)!.push(obj);
    return obj;
  }
  function box(
    material: Material,
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    z: number,
    rotation = 0,
    radius = 0.009,
  ) {
    const geo = mill(
      w,
      h,
      z,
      Math.min(radius, 0.26 * Math.min(w, h, z)),
      material.userData["finish"],
      Math.floor(rand() * 1e6),
    );
    const obj = add(material, geo, x, y, d);
    obj.rotation.y = rotation;
    return obj;
  }
  function round(
    material: Material,
    x: number,
    y: number,
    d: number,
    r: number,
    h: number,
    top = r,
    sides = 20,
  ) {
    return add(material, new CylinderGeometry(top, r, h, sides), x, y, d);
  }
  function ball(
    material: Material,
    x: number,
    y: number,
    d: number,
    r: number,
  ) {
    return add(material, new SphereGeometry(r, 16, 10), x, y, d);
  }
  function ring(
    material: Material,
    x: number,
    y: number,
    d: number,
    r: number,
    tube: number,
  ) {
    return add(material, new TorusGeometry(r, tube, 7, 36), x, y, d);
  }
  // All location arguments are x, elevation, forward distance (negative world Z).
  function line(material: Material, r: number, ...points: Point[]) {
    const curve = new CatmullRomCurve3(
      points.map(([x, y, d]) => new Vector3(x, y, -d)),
    );
    return add(
      material,
      new TubeGeometry(
        curve,
        points.length === 2 ? 1 : points.length * 4,
        r,
        8,
      ),
      0,
      0,
      0,
    );
  }
  // Broad indirect shadow at each footprint, in addition to the sun and
  // screen-space contact occlusion. Flush with the receiving surface.
  let shadowMaterial: MeshBasicMaterial | undefined;
  function shade(
    x: number,
    y: number,
    d: number,
    w: number,
    l: number,
    angle = 0,
  ) {
    if (!shadowMaterial) {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const ctx = c.getContext("2d")!,
        gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      gradient.addColorStop(0, "#090600bf");
      gradient.addColorStop(0.5, "#100b066d");
      gradient.addColorStop(1, "#140e0700");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 128, 128);
      shadowMaterial = new MeshBasicMaterial({
        map: new CanvasTexture(c),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
    }
    const shadow = add(
      shadowMaterial,
      new PlaneGeometry(w, l).rotateX(-Math.PI / 2),
      x,
      y + 0.001,
      d,
    );
    shadow.rotation.y = angle;
    return shadow;
  }
  function finish() {
    for (const [material, objects] of batches) {
      const pieces = objects.map((obj) => {
        obj.updateMatrix();
        const g = obj.geometry;
        if (!g.hasAttribute("color"))
          g.setAttribute(
            "color",
            new Float32BufferAttribute(
              new Float32Array(g.getAttribute("position").count * 3).fill(1),
              3,
            ),
          );
        return g.applyMatrix4(obj.matrix);
      });
      const mesh = new Mesh(mergeGeometries(pieces), material);
      mesh.receiveShadow = !material.transparent;
      mesh.castShadow =
        !material.transparent && !(material instanceof MeshBasicMaterial);
      group.add(mesh);
    }
    batches.clear();
    return group;
  }
  return {
    mat,
    timber,
    slat,
    black,
    brass,
    white,
    light,
    warm,
    post,
    group,
    box,
    add,
    round,
    ring,
    ball,
    line,
    shade,
    finish,
  };
}
