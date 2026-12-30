import {
  Bone,
  Matrix4,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  DoubleSide,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  TextureLoader,
  Texture,
  MathUtils,
} from "three";

// Front and profile photographs share the same vertical landmarks.
// Each scan line describes y, half width, rear contour, forward contour,
// all in pixels of the two 1672 x 941 sheets.
type Section = [number, number, number, number];
const helmetRows: Section[] = [
  [11, 2, 370, 379],
  [21, 119, 283, 477],
  [45, 198, 206, 568],
  [75, 247, 157, 677],
  [123, 274, 105, 719],
  [181, 291, 72, 751],
  [219, 304, 54, 760],
  [242, 329, 45, 740],
  [252, 332, 42, 727],
  [282, 333, 34, 744],
  [319, 334, 25, 773],
  [332, 341, 21, 768],
  [343, 346, 20, 742],
  [352, 348, 19, 730],
  [375, 351, 18, 730],
  [395, 354, 18, 719],
  [412, 357, 20, 722],
  [435, 359, 22, 734],
  [470, 362, 26, 759],
  [486, 363, 28, 775],
  [516, 361, 34, 791],
  [534, 333, 38, 802],
  [560, 328, 46, 807],
  [580, 325, 69, 797],
  [625, 307, 151, 778],
  [644, 250, 169, 767],
  [662, 233, 181, 765],
  [705, 211, 187, 755],
  [760, 180, 173, 741],
  [800, 157, 172, 701],
  [842, 124, 172, 656],
  [875, 91, 170, 614],
  [899, 10, 283, 490],
];
const knitRows: Section[] = [
  [12, 2, 1215, 1225],
  [23, 83, 1126, 1315],
  [51, 153, 1054, 1398],
  [98, 207, 998, 1461],
  [164, 247, 945, 1509],
  [240, 268, 909, 1541],
  [320, 276, 891, 1562],
  [365, 279, 885, 1571],
  [390, 280, 883, 1570],
  [404, 281, 883, 1551],
  [421, 282, 884, 1551],
  [459, 282, 891, 1575],
  [480, 278, 895, 1593],
  [523, 274, 908, 1622],
  [548, 270, 919, 1630],
  [583, 259, 936, 1614],
  [631, 245, 954, 1601],
  [659, 235, 963, 1587],
  [687, 228, 969, 1573],
  [707, 221, 971, 1576],
  [730, 218, 969, 1565],
  [756, 213, 955, 1568],
  [784, 205, 962, 1570],
  [826, 191, 984, 1552],
  [855, 163, 1042, 1512],
  [878, 103, 1157, 1443],
  [890, 4, 1303, 1330],
];

export function patrolMaps() {
  const loader = new TextureLoader();
  const load = (name: string) => {
    const t = loader.load("/meadow/patrol-" + name + ".png");
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return { front: load("faces"), side: load("profiles"), gear: load("gear"), legs: load("legs") };
}
export type PatrolMaps = ReturnType<typeof patrolMaps>;

function geometry(vertices: number[], uv: number[], segments: number) {
  const g = new BufferGeometry();
  const indices: number[] = [];
  for (let i = 0; i < vertices.length / 3 - segments - 1; i++) {
    if ((i + 1) % (segments + 1) === 0) continue;
    const j = i + segments + 1;
    indices.push(i, j, i + 1, i + 1, j, j + 1);
  }
  g.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Build the full skull in object space. The two texture projections are
// fixed on the mesh, so a turn exposes the headset and back of the hood.
export function portrait(helmet: boolean, maps: PatrolMaps) {
  const rows = helmet ? helmetRows : knitRows;
  const vertices: number[] = [],
    uv: number[] = [],
    profile: number[] = [],
    optics: number[] = [];
  const segments = 96;
  const scale = helmet ? 0.000308 : 0.000283;
  const bell = (x: number, s: number) => Math.exp(-(x * x) / (s * s));
  for (let j = 0; j < rows.length - 1; j++) {
    const a = rows[j]!,
      b = rows[j + 1]!;
    const n = Math.ceil((b[0] - a[0]) / 10);
    for (let r = 0; r < n + (j === rows.length - 2 ? 1 : 0); r++) {
      const at = (i: number) => MathUtils.lerp(a[i]!, b[i]!, r / n);
      const y = at(0),
        w = at(1),
        rear = at(2),
        tip = at(3);
      for (let i = 0; i <= segments; i++) {
        const t = (i / segments - 0.5) * 2 * Math.PI;
        const cos = Math.cos(t),
          sin = Math.sin(t),
          x = sin * w;
        const centre = (rear + tip) / 2;
        const face = Math.max(cos, 0);
        const nose = (bell(y - 530, 84) * 85 + bell(y - 440, 58) * 28) * (bell(x, 72) - 1);
        const orbit = -27 * bell(Math.abs(x) - 109, 62) * bell(y - 413, 32);
        const cheeks = 14 * bell(Math.abs(x) - 136, 92) * bell(y - 483, 50);
        const lip = !helmet ? -11 * bell(y - 690, 21) * bell(x, 94) : 0;
        const visor = helmet ? 18 * bell(y - 225, 25) * bell(x, 225) : 0;
        const z = centre + cos * (tip - centre) + face * (nose + orbit + cheeks + lip + visor);
        const jaw = MathUtils.smoothstep(y, 580, 888);
        const bevel = helmet ? bell(y - 570, 97) * 0.095 : 0.018 * bell(y - 718, 102);
        vertices.push(
          x * scale * (1 - bevel),
          (412 - y) * scale + 0.093 + jaw * (1 - cos) * 0.019 * MathUtils.smoothstep(w, 2, 100),
          (z - (helmet ? 363 : 1217)) * scale,
        );
        uv.push(((helmet ? 450 : 1245) + x) / 1672, 1 - y / 941);
        // Align the side strap with the front seam. Let the front reference
        // supply the entire eye opening, including the outer corners.
        const seam = MathUtils.smoothstep(y, 284, 365) * (1 - MathUtils.smoothstep(y, 514, 765));
        const temple = 514 + 0.14 * (y - 413) + (0.66 - Math.abs(t)) * 281;
        const remap = helmet ? seam * (1 - MathUtils.smoothstep(Math.abs(t), 0.69, 1.47)) : 0;
        const sideU = MathUtils.clamp(MathUtils.lerp(z, temple, remap), rear + 2, tip - 1);
        const blend = MathUtils.smoothstep(Math.abs(t), helmet ? 0.64 : 0.83, helmet ? 1.04 : 1.24);
        profile.push(sideU / 1672, 1 - (y + 9 * bell(y - 413, 85)) / 941, blend);
        const underLens = 214 + Math.abs(x) * 0.12 - 63 * bell(x, 63);
        optics.push(
          helmet && y > 37 + 0.0017 * x * x && y < underLens && Math.abs(t) < 1.03 ? 1 : 0,
        );
      }
    }
  }
  const g = geometry(vertices, uv, segments);
  g.setAttribute("profile", new Float32BufferAttribute(profile, 3));
  g.setAttribute("lens", new Float32BufferAttribute(optics, 1));
  const m = new MeshStandardMaterial({ map: maps.front, roughness: 0.87, envMapIntensity: 0.39 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms["sidePortrait"] = { value: maps.side };
    shader.vertexShader =
      "attribute vec3 profile;attribute float lens;varying vec3 vProfile;varying float vLens;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vProfile=profile;vLens=lens;",
      );
    shader.fragmentShader =
      "uniform sampler2D sidePortrait; varying vec3 vProfile;varying float vLens;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `vec3 fabric=mix(texture2D(map,vMapUv).rgb,texture2D(sidePortrait,vProfile.xy).rgb,vProfile.z);
       diffuseColor.rgb*=fabric*1.04;`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\n roughnessFactor=mix(.91,.24,vLens);",
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\n totalEmissiveRadiance+=fabric*.21;",
        );
  };
  const mesh = new Mesh(g, m);
  mesh.name = helmet ? "Helmet and respirator" : "Knit hood";
  mesh.receiveShadow = true;
  return mesh;
}

// Chest cross sections run from the collar to the belt. Pockets stand
// proud of the webbing and crease the underlayer instead of floating over it.
export function uniform(helmet: boolean, map: Texture) {
  const v: number[] = [],
    uv: number[] = [];
  const rings = [
    [0, 0.084, 0.079],
    [0.055, 0.108, 0.093],
    [0.1, 0.195, 0.109],
    [0.155, 0.233, 0.125],
    [0.26, 0.227, 0.144],
    [0.44, 0.209, 0.148],
    [0.72, 0.188, 0.14],
    [0.91, 0.182, 0.131],
    [0.95, 0.191, 0.14],
    [1, 0.183, 0.133],
  ] as const;
  const seg = 88;
  const seam: number[] = [];
  for (let k = 0; k <= 96; k++) {
    const h = k / 96;
    const next = rings.findIndex((row) => row[0] >= h);
    const a = rings[Math.max(0, next - 1)]!,
      b = rings[next]!;
    const f = (h - a[0]) / (b[0] - a[0] || 1);
    const width = MathUtils.lerp(a[1], b[1], f),
      depth = MathUtils.lerp(a[2], b[2], f);
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg - 0.5) * 2 * Math.PI;
      const curved = (q: number) => Math.sign(q) * Math.abs(q) ** 0.73;
      const x = curved(Math.sin(t));
      const w = width * x;
      const y = h * 874 + 6;
      const u = (helmet ? 448 : 1342) + w * 1390;
      const limit = MathUtils.smoothstep(Math.abs(w), 0.075, 0.22);
      const frontV = Math.max(y, 21 + 126 * limit);
      const pocket = (cx: number, cy: number, rx: number, ry: number) =>
        Math.exp(-(((u - cx) / rx) ** 8 + ((y - cy) / ry) ** 8));
      const gear = helmet
        ? 0.046 *
            (pocket(324, 631, 56, 151) + pocket(434, 631, 53, 151) + pocket(550, 631, 54, 151)) +
          0.034 * pocket(623, 450, 54, 81)
        : 0.038 * (pocket(1135, 674, 61, 124) + pocket(1261, 674, 60, 124)) +
          0.024 * pocket(1164, 396, 99, 104) +
          0.024 * pocket(1489, 396, 96, 105) +
          0.028 * Math.exp(-(((u - 1106 - 0.65 * y) / 55) ** 2));
      const z = curved(Math.cos(t));
      v.push(
        w,
        0.588 - 0.606 * h,
        depth * z + Math.max(0, z) * gear + 0.003 * Math.sin(27 * t + 61 * h),
      );
      uv.push(u / 1774, 1 - frontV / 887);
      // Wrap a continuous strip of canvas around the shoulders and nape.
      seam.push(
        ((helmet ? 793 : 1675) + 49 * Math.sin(t * 3.1 + h * 0.28)) / 1774,
        1 - (358 + 398 * h + 52 * Math.cos(t * 3)) / 887,
        (1 - MathUtils.smoothstep(z, 0.06, 0.63)) *
          (1 - MathUtils.smoothstep(h, 0.72, 0.98) * Math.max(0, z)),
      );
    }
  }
  const m = new MeshStandardMaterial({ map, roughness: 0.89, envMapIntensity: 0.48 });
  const jacket = geometry(v, uv, seg);
  jacket.setAttribute("seam", new Float32BufferAttribute(seam, 3));
  m.side = DoubleSide;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec3 seam;varying vec3 vSeam;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vSeam=seam;",
      );
    shader.fragmentShader =
      "varying vec3 vSeam;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        "diffuseColor.rgb*=mix(texture2D(map,vMapUv).rgb,texture2D(map,vSeam.xy).rgb,vSeam.z);",
      );
  };
  const mesh = new Mesh(jacket, m);
  mesh.receiveShadow = true;
  return mesh;
}

// Fit the cloth, straps and knee pad to the same contours. Bending a
// knee moves the whole pad with the shin without separating the bands.
export function trouser(
  helmet: boolean,
  side: number,
  map: Texture,
  thigh?: { pelvis: Bone; hip: Bone },
) {
  const rows: Section[] = thigh
    ? [
        [-0.07, 0.176, 0.121, 18],
        [-0.024, 0.183, 0.122, 60],
        [0.018, 0.193, 0.131, 93],
        [0.051, 0.199, 0.134, 122],
        [0.08, 0.199, 0.13, 145],
        [0.106, 0.193, 0.121, 174],
        [0.136, 0.109, 0.118, 198],
        [0.167, 0.109, 0.116, 223],
        [0.221, 0.103, 0.109, 280],
        [0.242, 0.106, 0.108, 302],
        [0.269, 0.099, 0.101, 333],
        [0.312, 0.099, 0.103, 382],
        [0.338, 0.095, 0.099, 410],
        [0.362, 0.091, 0.093, 438],
        [0.4, 0.086, 0.092, 477],
        [0.454, 0.069, 0.073, 500],
        [0.486, 0.02, 0.028, 506],
      ]
    : [
        [-0.091, 0.023, 0.021, 477],
        [-0.071, 0.065, 0.06, 499],
        [-0.042, 0.08, 0.077, 530],
        [0, 0.081, 0.082, 584],
        [0.053, 0.078, 0.075, 644],
        [0.089, 0.076, 0.071, 689],
        [0.142, 0.081, 0.087, 743],
        [0.186, 0.081, 0.081, 806],
        [0.215, 0.072, 0.078, 858],
        [0.249, 0.07, 0.067, 902],
        [0.257, 0.055, 0.058, 921],
        [0.343, 0.056, 0.062, 1012],
        [0.389, 0.061, 0.072, 1062],
        [0.433, 0.053, 0.061, 1108],
      ];
  const p: number[] = [],
    uv: number[] = [],
    seg = 48;
  const weights: number[] = [],
    bones: number[] = [];
  for (let j = 0; j < rows.length - 1; j++) {
    const a = rows[j]!,
      b = rows[j + 1]!;
    for (let q = 0; q < (j === rows.length - 2 ? 5 : 4); q++) {
      const sample = (i: number) => MathUtils.lerp(a[i]!, b[i]!, q / 4);
      const dist = sample(0),
        v = sample(3);
      for (let i = 0; i <= seg; i++) {
        const t = (i / seg - 0.5) * Math.PI * 2;
        const x = Math.sin(t),
          z = Math.cos(t);
        const fold =
          (v > 660 && v < 915) || (v > 77 && v < 489)
            ? 0.004 * Math.sin(7 * t + dist * 129) * Math.cos(t * 2 - dist * 19)
            : 0;
        const pad =
          !thigh && z > 0 ? 0.037 * Math.exp(-(((v - 589) / 90) ** 6 + (x / 0.742) ** 6)) : 0;
        const pouch = thigh
          ? 0.02 * Math.exp(-(((v - 289) / 112) ** 8 + ((x - side) / 0.26) ** 2))
          : 0;
        const center = helmet ? 403 : 834;
        const width = thigh ? (v < 278 ? 104 : 88) : v < 900 ? 74 : 49;
        const u = -side * x * width;
        let clothU = z < 0 ? (helmet ? 453 : 887) + x * 29 : center + u;
        let clothV = z < 0 ? 183 + v * 0.08 : v;
        let px = x * (sample(1) + fold + pouch);
        let pz = z * (sample(2) + fold) + pad;
        if (thigh) {
          // The upper rings form two halves of a single waist. Their
          // inner edges coincide until the inseam divides into two legs.
          const phi = MathUtils.euclideanModulo(side * t + Math.PI / 4, 2 * Math.PI);
          const outer = phi <= 1.5 * Math.PI;
          const theta = outer ? (phi * 2) / 3 : (phi - 1.5 * Math.PI) * 2 + Math.PI;
          const across = outer ? Math.max(0, Math.sin(theta)) : 0;
          const waist = 1 - MathUtils.smoothstep(dist, 0.071, 0.158);
          const hipWidth = dist < 0.08 ? sample(1) : 0.199;
          const seat = Math.exp(-(((across - 0.43) / 0.38) ** 2 + ((dist - 0.052) / 0.065) ** 2));
          const depth = sample(2) + (Math.cos(theta) < 0 ? 0.019 * seat : -0.009);
          const waistZ =
            Math.cos(theta) *
            depth *
            (1 - 0.16 * MathUtils.smoothstep(dist, 0.067, 0.132) * (1 - across));
          px = MathUtils.lerp(
            x * (Math.min(0.109, sample(1)) + fold + pouch),
            side * (across * hipWidth - 0.093),
            waist,
          );
          pz = MathUtils.lerp(pz, waistZ, waist);
          // The belt follows the pelvis. Further down, the fabric follows
          // its own thigh. Keep the shared centre line on the pelvis.
          const leg = MathUtils.smoothstep(dist, -0.021, 0.156);
          const influence = leg * (1 - waist * (1 - MathUtils.smoothstep(across, 0, 0.31)));
          weights.push(1 - influence, influence, 0, 0);
          bones.push(0, 1, 0, 0);
          // Continue a single camouflage panel across the waistband.
          // Blend into the leg panels before the cargo pockets and straps.
          const upper = 1 - MathUtils.smoothstep(dist, 0.07, 0.178);
          const arc = outer ? 1 - Math.abs((theta / Math.PI) * 2 - 1) : 0;
          const panel = 0.46 - 1.49 * arc + side * 0.2 * Math.sin(Math.PI * arc);
          const around = 1 - (2 * Math.acos(MathUtils.clamp(-side * x, -1, 1))) / Math.PI;
          clothU = center + MathUtils.lerp(around * (v < 278 ? 113 : 94), panel * 102, upper);
          clothV = v + side * upper * across * MathUtils.smoothstep(v, 60, 135) * 27;
        }
        p.push(px, -dist, pz);
        if (v > 920 && z < 0) {
          uv.push((center + x * 36) / 1254, 1 - (1164 + (v - 1020) * 0.19) / 1254);
          continue;
        }
        uv.push(clothU / 1254, 1 - clothV / 1254);
      }
    }
  }
  const g = geometry(p, uv, seg);
  const material = new MeshStandardMaterial({ map, roughness: 0.84, envMapIntensity: 0.5 });
  if (thigh) {
    g.setAttribute("skinIndex", new Uint16BufferAttribute(bones, 4));
    g.setAttribute("skinWeight", new Float32BufferAttribute(weights, 4));
    const mesh = new SkinnedMesh(g, material);
    // Rest vertices are relative to this hip, 93 mm from the pelvis.
    const skeleton = new Skeleton(
      [thigh.pelvis, thigh.hip],
      [new Matrix4().makeTranslation(side * 0.093, 0, 0), new Matrix4()],
    );
    mesh.bind(skeleton, new Matrix4());
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    g.addEventListener("dispose", () => skeleton.dispose());
    return mesh;
  }
  const mesh = new Mesh(g, material);
  mesh.receiveShadow = true;
  return mesh;
}

// Boot sections are relative to the ankle. Keep both insteps centred
// on the laces regardless of the distance between the feet.
export function boot(helmet: boolean, map: Texture) {
  // Height above ground, half width, heel, toe and vertical texture coordinate.
  const rows = [
    [0.164, 0, 0, 0, 1015],
    [0.152, 0.052, -0.064, 0.071, 1030],
    [0.12, 0.061, -0.081, 0.088, 1063],
    [0.099, 0.063, -0.086, 0.119, 1095],
    [0.083, 0.066, -0.086, 0.165, 1122],
    [0.071, 0.067, -0.087, 0.19, 1140],
    [0.056, 0.069, -0.087, 0.201, 1162],
    [0.037, 0.069, -0.088, 0.201, 1188],
    [0.034, 0.073, -0.092, 0.206, 1194],
    [0.025, 0.074, -0.093, 0.207, 1202],
    [0.004, 0.072, -0.091, 0.203, 1223],
    [0.003, 0, 0, 0, 1223],
  ] as const;
  const p: number[] = [],
    uv: number[] = [],
    segments = 48;
  for (const [y, w, heel, toe, v] of rows) {
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments - 0.5) * Math.PI * 2;
      const x = Math.sin(a),
        z = Math.cos(a);
      const round = (k: number) => Math.sign(k) * Math.pow(Math.abs(k), 0.68);
      const depth = MathUtils.lerp(heel, toe, (round(z) + 1) / 2);
      p.push(round(x) * w * (0.94 + 0.06 * z), y - 0.12, depth);
      const u = (helmet ? 401 : 831) + x * (v < 1100 ? 45 : 62);
      const leather = 1160 + (v - 1100) * 0.19 + 12 * z;
      const row = MathUtils.lerp(leather, v, MathUtils.smoothstep(z, 0, 0.75));
      uv.push(u / 1254, 1 - (v > 1188 ? v : row) / 1254);
    }
  }
  const mesh = new Mesh(
    geometry(p, uv, segments),
    new MeshStandardMaterial({ map, roughness: 0.72 }),
  );
  mesh.receiveShadow = true;
  return mesh;
}
