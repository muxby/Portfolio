import type { SightBuilder } from "./landmark-sights";

type Point = [number, number, number];
const ivory = "#e2c99d",
  sand = "#b8a881",
  clay = "#ab7453",
  sienna = "#a15644",
  copper = "#9d6948",
  ochre = "#cc9b57",
  brass = "#c2a166",
  wood = "#785944",
  olive = "#738268",
  sage = "#879470",
  leaf = "#a0a26b",
  green = "#527c73",
  mint = "#94aca1",
  sky = "#719a9d",
  ink = "#344f55",
  shade = "#466469",
  pane = "#85a3aa",
  dark = "#3f504c",
  PALE_LAMP = "#efd2a0",
  tau = Math.PI * 2;

// Camera/terrain integration can use this envelope; all positions are relative
// to the original project anchor. +Z remains the public-trail approach.
export const districtCampusEnvelope = {
  halfWidth: 2.45,
  halfDepth: 1.8,
  maxHeight: 2.75,
} as const;
export const districtCampusWings = [
  [
    { title: "Paper conservation house", at: [-1.76, 0.2] },
    { title: "Public reading loggia", at: [1.74, 0.45] },
  ],
  [
    { title: "Signal observatory", at: [-1.74, 0.23] },
    { title: "Solar client hall", at: [1.79, 0.51] },
  ],
  [
    { title: "Freight dispatch shed", at: [-1.77, 0.23] },
    { title: "Circular pickup pavilion", at: [1.76, 0.54] },
  ],
  [
    { title: "Public hearing hall", at: [-1.76, 0.23] },
    { title: "Civic conservatory", at: [1.76, 0.52] },
  ],
  [
    { title: "Scenery workshop", at: [-1.77, 0.14] },
    { title: "Outdoor rehearsal stage", at: [1.82, 0.52] },
  ],
] as const;

export function addDistrictCampusWings(m: SightBuilder, index: number) {
  const plan = districtCampusWings[index];
  if (!plan) return;
  const { box, rounded, beam, cone } = m;
  const face = (a: Point, b: Point, c: Point, color: string) =>
    m.face?.(a, b, c, color);
  const quad = (a: Point, b: Point, c: Point, d: Point, color: string) => {
    face(a, b, c, color);
    face(a, c, d, color);
  };
  const join = (a: Point, b: Point, w: number, co: string) =>
    beam(...a, ...b, w, co);
  const column = (
    x: number,
    y: number,
    z: number,
    h: number,
    co = ivory,
    r = 0.037,
  ) => cone(x, y, z, r, r, h, co, 12, 0.87);
  function facade(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    co = pane,
  ) {
    box(x, y, z, width, height, 0.045, ivory);
    box(x, y + 0.024, z + 0.026, width - 0.048, height - 0.052, 0.014, co);
    box(x, y + 0.02, z + 0.039, 0.021, height - 0.04, 0.019, ivory);
    box(x, y + height * 0.57, z + 0.04, width - 0.054, 0.015, 0.017, ivory);
  }
  function bench(x: number, z: number, width = 0.39, co = wood) {
    for (const side of [-1, 1]) {
      box(x + side * width * 0.34, 0.062, z, 0.047, 0.102, 0.134, dark);
      box(x + side * width * 0.34, 0.157, z - 0.067, 0.027, 0.093, 0.024, dark);
    }
    box(x, 0.153, z, width, 0.03, 0.159, co);
    box(x, 0.217, z - 0.065, width, 0.031, 0.024, co);
  }
  function lamp(x: number, z: number, co = green) {
    cone(x, 0.065, z, 0.051, 0.051, 0.052, sand, 10, 0.85);
    column(x, 0.108, z, 0.374, co, 0.021);
    join([x, 0.467, z], [x + 0.042, 0.508, z + 0.037], 0.028, co);
    cone(x + 0.042, 0.482, z + 0.037, 0.031, 0.031, 0.031, PALE_LAMP, 10, 1.16);
    cone(x + 0.042, 0.512, z + 0.037, 0.041, 0.041, 0.026, co, 10, 0.5);
  }
  function tree(x: number, z: number, h: number, co = sage) {
    cone(x, 0.062, z, 0.107, 0.116, 0.043, sand, 12, 0.91);
    column(x, 0.094, z, h * 0.72, wood, 0.028);
    for (const [dx, dz, r, top] of [
      [-0.091, -0.008, 0.111, 0.76],
      [0.083, 0.008, 0.097, 0.73],
      [0.007, 0.034, 0.124, 0.91],
    ] as const) {
      join(
        [x, 0.104 + h * 0.36, z],
        [x + dx, 0.104 + h * (top - 0.19), z + dz],
        0.022,
        wood,
      );
      cone(
        x + dx,
        0.106 + h * (top - 0.36),
        z + dz,
        r * 0.59,
        r * 0.54,
        0.091,
        co,
        9,
        1.7,
      );
      cone(
        x + dx,
        0.197 + h * (top - 0.36),
        z + dz,
        r,
        r * 0.89,
        h * 0.32,
        top > 0.9 ? leaf : co,
        10,
        0.24,
      );
    }
  }
  function gable(
    x: number,
    y: number,
    back: number,
    front: number,
    half: number,
    rise: number,
    siding: string,
    roof: string,
    flash = ivory,
  ) {
    const left: Point = [x - half, y, front],
      ridge: Point = [x, y + rise, front],
      right: Point = [x + half, y, front],
      backLeft: Point = [x - half, y, back],
      backRidge: Point = [x, y + rise, back],
      backRight: Point = [x + half, y, back];
    face(left, right, ridge, siding);
    face(backLeft, backRidge, backRight, siding);
    quad(backLeft, left, ridge, backRidge, roof);
    quad(ridge, right, backRight, backRidge, roof);
    join(left, ridge, 0.027, flash);
    join(ridge, right, 0.027, flash);
    join(ridge, backRidge, 0.028, flash);
    join(left, backLeft, 0.028, shade);
    join(right, backRight, 0.028, shade);
  }
  function arch(
    x: number,
    y: number,
    z: number,
    r: number,
    rise: number,
    thickness: number,
    depth: number,
    co: string,
  ) {
    const inside = r - thickness;
    const p = (theta: number, radius: number, back = false): Point => [
      x + radius * Math.cos(theta),
      y + rise + radius * Math.sin(theta),
      z - (back ? depth : 0),
    ];
    if (rise > 0)
      for (const side of [-1, 1])
        box(
          x + side * (r - thickness * 0.5),
          y,
          z - depth / 2,
          thickness,
          rise + 0.005,
          depth,
          co,
        );
    for (let j = 0; j < 13; j++) {
      const a = (j * Math.PI) / 13,
        b = ((j + 1) * Math.PI) / 13;
      quad(p(a, r), p(b, r), p(b, inside), p(a, inside), co);
      quad(
        p(a, inside),
        p(b, inside),
        p(b, inside, true),
        p(a, inside, true),
        sand,
      );
      quad(p(a, r, true), p(b, r, true), p(b, r), p(a, r), co);
      quad(
        p(b, r, true),
        p(a, r, true),
        p(a, inside, true),
        p(b, inside, true),
        co,
      );
    }
  }
  function barrel(
    x: number,
    y: number,
    z0: number,
    z1: number,
    width: number,
    height: number,
    color: string,
    ends?: string,
  ) {
    const p = (theta: number, z: number, dy = 0): Point => [
      x + width * Math.cos(theta),
      y + height * Math.sin(theta) + dy,
      z,
    ];
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI) / 18,
        b = ((i + 1) * Math.PI) / 18;
      quad(p(a, z0), p(b, z0), p(b, z1), p(a, z1), color);
      quad(p(a, z1), p(b, z1), p(b, z1, -0.034), p(a, z1, -0.034), ivory);
      if (ends) {
        face(p(a, z1), [x, y - 0.01, z1], p(b, z1), ends);
        face(p(b, z0), [x, y - 0.01, z0], p(a, z0), ends);
      }
    }
  }
  function walk(
    x: number,
    z: number,
    w: number,
    d: number,
    co: string,
    top = 0.061,
  ) {
    const r = 0.079,
      h = w / 2,
      l = d / 2;
    const edges: ReadonlyArray<readonly [number, number]> = [
      [-h + r, -l],
      [h - r, -l],
      [h, -l + r],
      [h, l - r],
      [h - r, l],
      [-h + r, l],
      [-h, l - r],
      [-h, -l + r],
    ];
    const p = (j: number, y: number): Point => [
      x + edges[j]![0],
      y,
      z + edges[j]![1],
    ];
    for (let j = 0; j < edges.length; j++) {
      const k = (j + 1) % edges.length;
      face([x, top, z], p(k, top), p(j, top), co);
      quad(p(j, 0.006), p(k, 0.006), p(k, top), p(j, top), co);
    }
  }
  const wingFloor = ["#b69c76", "#98a389", "#b99370", "#a8ac88", "#ae937c"][
    index
  ]!;
  const left = plan[0].at[0],
    right = plan[1].at[0];

  // Individual side courts and forecourt, not a taller block over the old site.
  for (const x of [left, right]) {
    walk(x, 0.296, Math.min(1.27, 2 * (2.447 - Math.abs(x))), 2.14, wingFloor);
    walk(
      x,
      1.558,
      Math.min(1.276, 2 * (2.447 - Math.abs(x))),
      0.394,
      sand,
      0.056,
    );
  }
  walk(0, 1.419, 2.37, 0.578, wingFloor, 0.067);
  walk(0, 1.475, 0.482, 0.542, "#d8c399", 0.081);
  for (const x of [-0.82, 0.82]) {
    box(x, 0.069, 1.446, 0.64, 0.008, 0.023, ivory);
    box(x, 0.069, 1.615, 0.64, 0.007, 0.02, brass);
    lamp(x, 1.505);
  }
  tree(-2.173, 1.369, index === 1 ? 0.5 : 0.67, index === 2 ? olive : sage);
  tree(2.159, 1.553, index === 3 ? 0.57 : 0.64, index === 4 ? "#a4815d" : sage);
  bench(-1.6, 1.37, 0.41);
  bench(1.59, 1.43, 0.37, index === 2 ? green : wood);

  switch (index) {
    case 0: {
      // Paper conservation: a warm freestanding workshop, with tall glazed dormer.
      rounded(left, 0.061, 0.225, 1.0, 0.655, 0.916, 0.072, clay);
      box(left, 0.115, 0.687, 0.97, 0.068, 0.05, sand);
      facade(left - 0.221, 0.268, 0.686, 0.27, 0.34, pane);
      facade(left + 0.215, 0.234, 0.686, 0.252, 0.375, ink);
      box(left, 0.627, 0.69, 0.91, 0.051, 0.056, ivory);
      gable(left, 0.711, -0.275, 0.714, 0.564, 0.439, ochre, "#ac6c4d", ivory);
      rounded(left - 0.041, 0.933, 0.147, 0.417, 0.245, 0.51, 0.037, shade);
      gable(left - 0.042, 1.154, -0.131, 0.412, 0.228, 0.161, "#e1b77b", ink);
      facade(left - 0.042, 0.999, 0.406, 0.324, 0.136, pane);
      box(left - 0.388, 0.865, -0.159, 0.112, 0.421, 0.115, clay);
      box(left - 0.388, 1.268, -0.159, 0.139, 0.041, 0.141, "#e1b77b");
      rounded(left, 0.061, 0.828, 0.71, 0.047, 0.279, 0.035, sand);
      // Read under the shaded loggia, with two open arches and tables visible behind them.
      rounded(right, 0.061, 0.445, 1.1, 0.046, 0.935, 0.072, ivory);
      for (const xx of [right - 0.463, right + 0.463]) {
        box(xx, 0.104, 0.051, 0.092, 0.655, 0.083, green);
        box(xx, 0.104, 0.478, 0.062, 0.631, 0.069, green);
      }
      for (const xx of [right - 0.24, right + 0.24])
        arch(xx, 0.102, 0.875, 0.256, 0.471, 0.055, 0.078, ivory);
      barrel(right, 0.833, -0.082, 0.948, 0.564, 0.218, green);
      box(right, 0.751, 0.408, 1.1, 0.026, 0.99, dark);
      for (const xx of [right - 0.236, right + 0.238]) {
        column(xx, 0.105, 0.535, 0.249, dark, 0.043);
        rounded(xx, 0.335, 0.539, 0.322, 0.038, 0.285, 0.066, wood);
        box(xx, 0.374, 0.57, 0.152, 0.03, 0.107, PALE_LAMP);
        box(xx, 0.404, 0.57, 0.018, 0.007, 0.105, ochre);
      }
      break;
    }
    case 1: {
      // Open-sky observatory: a real curved, upward-facing dish on a substantial pedestal.
      rounded(left, 0.061, 0.218, 1.151, 0.059, 0.937, 0.086, ivory);
      cone(left, 0.109, 0.179, 0.321, 0.277, 0.259, shade, 16, 0.81);
      cone(left, 0.358, 0.179, 0.173, 0.149, 0.247, mint, 16, 0.66);
      cone(left, 0.599, 0.179, 0.112, 0.114, 0.143, ochre, 14, 0.84);
      const dishP = (a: number, t: number, back = false): Point => [
        left + Math.cos(a) * t * 0.561,
        0.796 + Math.sin(a) * t * 0.335 + t * t * 0.214 - (back ? 0.035 : 0),
        0.245 - Math.sin(a) * t * 0.404 + t * t * 0.102 - (back ? 0.024 : 0),
      ];
      for (let sector = 0; sector < 18; sector++) {
        const a = (sector * tau) / 18,
          b = ((sector + 1) * tau) / 18;
        for (let step = 0; step < 4; step++) {
          const t = step * 0.25,
            u = (step + 1) * 0.25;
          for (const back of [false, true]) {
            const co = back ? "#98a79e" : ivory;
            if (step === 0)
              face(dishP(a, t, back), dishP(a, u, back), dishP(b, u, back), co);
            else
              quad(
                dishP(a, t, back),
                dishP(a, u, back),
                dishP(b, u, back),
                dishP(b, t, back),
                co,
              );
          }
          if (step === 3)
            quad(
              dishP(a, u),
              dishP(b, u),
              dishP(b, u, true),
              dishP(a, u, true),
              brass,
            );
        }
        if (sector % 6 === 0)
          join(dishP(a, 0.76), [left, 1.219, 0.605], 0.02, shade);
      }
      join([left, 0.694, 0.181], [left, 0.799, 0.245], 0.089, shade);
      cone(left, 1.179, 0.605, 0.052, 0.052, 0.113, ochre, 12, 0.71);
      box(left + 0.31, 0.113, 0.46, 0.256, 0.215, 0.253, ink);
      // Glass server gallery steps back into a tilted solar lid; all conduits terminate at the base.
      rounded(right, 0.061, 0.482, 1.065, 0.587, 0.916, 0.113, shade);
      for (const dx of [-0.316, 0, 0.316])
        facade(right + dx, 0.232, 0.937, 0.274, 0.304, sky);
      rounded(right, 0.628, 0.47, 1.136, 0.071, 0.942, 0.09, mint);
      rounded(right - 0.082, 0.694, 0.373, 0.798, 0.286, 0.682, 0.073, green);
      const s = (x: number, z: number): Point => [
        right + x,
        0.99 + (0.55 - z) * 0.36,
        z,
      ];
      quad(s(-0.493, 0.058), s(-0.493, 0.57), s(0.3, 0.57), s(0.3, 0.058), ink);
      for (let i = 0; i <= 5; i++)
        join(
          s(-0.493 + i * 0.159, 0.058),
          s(-0.493 + i * 0.159, 0.57),
          0.015,
          pane,
        );
      for (const z of [0.063, 0.234, 0.403, 0.565])
        join(s(-0.493, z), s(0.304, z), 0.016, pane);
      column(right + 0.429, 0.678, 0.221, 0.61, ivory, 0.035);
      join(
        [right + 0.29, 1.21, 0.225],
        [right + 0.546, 1.21, 0.225],
        0.029,
        brass,
      );
      break;
    }
    case 2: {
      // Dispatch: extended loading porches, a warm sawtooth roof and real stacked freight.
      rounded(left, 0.061, 0.297, 1.06, 0.617, 0.917, 0.071, ochre);
      for (const dx of [-0.255, 0.265]) {
        box(left + dx, 0.158, 0.762, 0.381, 0.394, 0.044, wood);
        for (let i = 0; i < 5; i++)
          box(left + dx, 0.192 + 0.067 * i, 0.789, 0.324, 0.018, 0.015, ivory);
        column(left + dx * 1.77, 0.061, 1.028, 0.543, copper, 0.032);
      }
      const points: Point[] = [
        [left - 0.578, 0.672, 0],
        [left - 0.578, 0.959, 0],
        [left - 0.033, 0.687, 0],
        [left - 0.033, 1.135, 0],
        [left + 0.563, 0.672, 0],
      ];
      for (let j = 0; j + 1 < points.length; j++) {
        const a = points[j]!,
          b = points[j + 1]!;
        const A = (p: Point, z: number): Point => [p[0], p[1], z];
        quad(
          A(a, 0.801),
          A(b, 0.801),
          A(b, -0.208),
          A(a, -0.208),
          j % 2 ? copper : shade,
        );
        join(A(a, 0.801), A(b, 0.801), 0.028, ivory);
        for (const z of [-0.207, 0.8]) {
          if (Math.abs(a[0] - b[0]) < 0.001) continue;
          if (Math.abs(a[1] - 0.672) > 0.001)
            face([a[0], 0.672, z], A(a, z), A(b, z), ochre);
          if (Math.abs(b[1] - 0.672) > 0.001)
            face([a[0], 0.672, z], A(b, z), [b[0], 0.672, z], ochre);
        }
      }
      rounded(left, 0.61, 0.934, 1.114, 0.064, 0.399, 0.027, copper);
      for (const [dx, z, h] of [
        [-0.323, 0.894, 0.159],
        [-0.135, 0.899, 0.132],
        [0.319, 0.96, 0.112],
      ] as const) {
        box(left + dx, 0.061, z, 0.152, h, 0.143, wood);
        box(left + dx, 0.072, z + 0.073, 0.025, h - 0.02, 0.014, brass);
      }
      // Round pickup market with full porch ring and a venting stepped roof lantern.
      cone(right, 0.061, 0.533, 0.511, 0.455, 0.072, sand, 24, 1);
      cone(right, 0.129, 0.485, 0.322, 0.317, 0.481, "#479182", 24, 1);
      facade(right, 0.227, 0.803, 0.464, 0.291, ink);
      box(right, 0.234, 0.881, 0.556, 0.047, 0.181, wood);
      for (const dx of [-0.39, 0.39])
        column(right + dx, 0.128, 0.761, 0.524, ivory, 0.034);
      cone(right, 0.617, 0.502, 0.553, 0.519, 0.166, green, 28, 0.87);
      cone(right, 0.773, 0.502, 0.477, 0.45, 0.192, "#78a28a", 28, 0.53);
      for (let i = 0; i < 4; i++)
        cone(
          right,
          0.933 + i * 0.058,
          0.502,
          0.228,
          0.213,
          0.029,
          i % 2 ? ivory : dark,
          18,
          0.99,
        );
      cone(right, 1.136, 0.502, 0.245, 0.224, 0.141, green, 22, 0.18);
      break;
    }
    case 3: {
      // Hearing hall: an elevated neoclassical portico rather than a miniature rotunda clone.
      rounded(left, 0.061, 0.218, 1.087, 0.087, 1.015, 0.08, sand);
      rounded(left, 0.146, 0.066, 0.949, 0.632, 0.798, 0.094, "#c2ae8d");
      facade(left, 0.266, 0.465, 0.49, 0.369, ink);
      for (const dx of [-0.408, -0.138, 0.138, 0.408]) {
        cone(left + dx, 0.145, 0.681, 0.064, 0.064, 0.051, sand, 12, 0.82);
        column(left + dx, 0.19, 0.681, 0.552, ivory, 0.039);
        cone(left + dx, 0.727, 0.681, 0.056, 0.053, 0.041, ivory, 10, 1.02);
      }
      rounded(left, 0.754, 0.207, 1.117, 0.079, 1.087, 0.046, ivory);
      gable(left, 0.831, -0.349, 0.784, 0.573, 0.263, brass, "#928465", ivory);
      rounded(left, 0.061, 0.831, 0.771, 0.05, 0.216, 0.042, sand);
      box(left, 0.102, 0.796, 0.669, 0.043, 0.163, ivory);
      // Greenhouse: faceted glass supported by ribs and a foreground planted garden.
      const h = 0.505,
        base = 0.132;
      rounded(right, 0.061, 0.416, 1.12, 0.073, 0.994, 0.116, sand);
      rounded(right, base, 0.404, 1.014, 0.451, 0.846, 0.097, mint);
      for (const d of [-0.32, 0, 0.32])
        facade(right + d, 0.239, 0.83, 0.275, 0.273, d === 0 ? dark : sky);
      const P = (a: number, z: number): Point => [
        right + Math.cos(a) * 0.533,
        base + 0.439 + Math.sin(a) * h,
        z,
      ];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 8,
          b = ((i + 1) * Math.PI) / 8;
        quad(
          P(a, -0.03),
          P(b, -0.03),
          P(b, 0.86),
          P(a, 0.86),
          i % 2 ? pane : "#7eada7",
        );
        for (const z of [-0.03, 0.411, 0.86]) {
          join(P(a, z), P(b, z), 0.025, green);
          if (z !== 0.411)
            face(P(a, z), [right, base + 0.438, z], P(b, z), pane);
        }
        join(P(a, -0.032), P(a, 0.862), 0.019, green);
      }
      for (const dx of [-0.319, 0.329]) {
        rounded(right + dx, 0.06, 1.057, 0.305, 0.108, 0.281, 0.067, ivory);
        cone(right + dx, 0.163, 1.062, 0.128, 0.113, 0.136, sage, 12, 0.77);
        cone(
          right + dx + 0.032,
          0.279,
          1.063,
          0.049,
          0.043,
          0.074,
          ochre,
          10,
          0.45,
        );
      }
      break;
    }
    case 4: {
      // Behind-the-scenes carpenter's shop: high arched roof and full-width timber doors.
      rounded(left, 0.061, 0.14, 1.087, 0.737, 0.989, 0.087, sienna);
      barrel(left, 0.785, -0.389, 0.673, 0.568, 0.463, ink, sienna);
      facade(left, 0.862, 0.674, 0.411, 0.201, sky);
      rounded(left, 0.127, 0.653, 0.851, 0.545, 0.059, 0.025, shade);
      for (const s of [-1, 1]) {
        box(left + s * 0.201, 0.154, 0.688, 0.374, 0.509, 0.028, wood);
        join(
          [left + s * 0.367, 0.177, 0.71],
          [left + s * 0.061, 0.614, 0.71],
          0.037,
          ivory,
        );
      }
      rounded(left, 0.059, 0.799, 0.948, 0.063, 0.293, 0.055, sand);
      for (const x of [left - 0.329, left - 0.181, left - 0.032])
        box(x, 0.067, 1.0, 0.129, 0.118, 0.104, copper);
      // Independent rehearsal deck under a butterfly sail, with working stage backdrop.
      rounded(right, 0.061, 0.493, 1.14, 0.12, 0.981, 0.119, ivory);
      rounded(right, 0.176, 0.436, 1.013, 0.048, 0.841, 0.078, wood);
      const fol = (u: number, v: number, lower = 0): Point => [
        right + 1.153 * (u - 0.5),
        0.995 +
          0.362 * Math.pow(Math.abs(2 * u - 1), 1.64) -
          0.178 * Math.sin(Math.PI * v) +
          (v > 0.5 ? 0.04 * (v - 0.5) : 0) +
          lower,
        -0.029 + 1.101 * v,
      ];
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 10; j++) {
          const a = i / 12,
            b = (i + 1) / 12,
            c = j / 10,
            d = (j + 1) / 10;
          quad(
            fol(a, c),
            fol(b, c),
            fol(b, d),
            fol(a, d),
            i < 6 ? "#a34e50" : "#b46866",
          );
          if (j === 9)
            quad(
              fol(a, 1),
              fol(b, 1),
              fol(b, 1, -0.055),
              fol(a, 1, -0.055),
              ivory,
            );
        }
      for (const [u, v] of [
        [0.04, 0.08],
        [0.96, 0.08],
        [0.06, 0.94],
        [0.94, 0.94],
      ] as const) {
        const p = fol(u, v);
        column(p[0], 0.177, p[2], p[1] - 0.171, ink, 0.032);
      }
      box(right, 0.219, 0.15, 0.813, 0.457, 0.057, ink);
      for (const s of [-1, 1])
        box(right + s * 0.363, 0.22, 0.189, 0.09, 0.413, 0.02, sienna);
      rounded(right, 0.062, 1.043, 0.706, 0.075, 0.203, 0.048, sand);
      break;
    }
  }
}
