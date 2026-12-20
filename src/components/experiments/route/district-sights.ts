import type { SightBuilder } from "./landmark-sights";

type V = [number, number, number];
const cream = "#e1c9a1",
  sandstone = "#bb9774",
  brick = "#9d5849",
  wood = "#84624b";
const stone = "#93836c",
  sage = "#728983",
  lichen = "#869068",
  ink = "#3b5263",
  glass = "#496f87";
const gold = "#c29d58",
  brass = "#9c794c";
const tau = 2 * Math.PI;

/** Five original, hand-built project landmarks, grounded in one atlas palette. */
export function addDistrictSight(m: SightBuilder, index: number) {
  const { box, rounded, cone, beam } = m;
  const face = (a: V, b: V, c: V, hex: string) => m.face?.(a, b, c, hex);
  const quad = (a: V, b: V, c: V, d: V, hex: string) => {
    face(a, b, c, hex);
    face(a, c, d, hex);
  };
  const base = (w: number, d: number, co = sandstone) =>
    rounded(0, 0, 0, w, 0.07, d, 0.08, co);
  const seam = (a: V, b: V, w: number, co: string) => beam(...a, ...b, w, co);
  const lights = (
    cx: number,
    y: number,
    z: number,
    n: number,
    gap: number,
    co = cream,
  ) => {
    for (let k = 0; k < n; k++)
      box(cx + (k - (n - 1) / 2) * gap, y, z, 0.041, 0.04, 0.024, co);
  };
  const rib = (
    cx: number,
    y: number,
    z: number,
    r: number,
    t: string,
    pane: string,
  ) => {
    const legs = r * 0.63,
      steps = 13,
      point = (deg: number, rad: number): V => [
        cx + Math.cos(deg) * rad,
        y + legs + Math.sin(deg) * rad,
        z,
      ];
    box(cx - r * 0.82, y, z, r * 0.178, legs, 0.046, t);
    box(cx + r * 0.82, y, z, r * 0.178, legs, 0.046, t);
    box(cx, y + 0.033, z - 0.008, r * 1.55, legs - 0.032, 0.044, pane);
    for (let i = 0; i < steps; i++) {
      const a = (i * Math.PI) / steps,
        b = ((i + 1) * Math.PI) / steps;
      quad(
        point(a, r),
        point(b, r),
        point(b, r * 0.78),
        point(a, r * 0.78),
        i % 3 ? t : stone,
      );
      face(
        [cx, y + legs, z - 0.015],
        point(a, r * 0.779),
        point(b, r * 0.779),
        pane,
      );
    }
    beam(
      cx,
      y + 0.042,
      z + 0.007,
      cx,
      y + legs + r * 0.77,
      z + 0.007,
      0.021,
      brass,
    );
  };
  const polyRoof = (a: V, b: V, c: V, d: V, col: string) => {
    if (m.face) quad(a, b, c, d, col);
    else {
      seam(a, b, 0.047, col);
      seam(b, c, 0.047, col);
      seam(c, d, 0.047, col);
      seam(d, a, 0.047, col);
    }
  };
  switch (index) {
    case 0: {
      // Script Archive: three sculpted ink-blue arch niches in a roof-lit manuscript hall.
      base(2.5, 2.55, stone);
      rounded(0, 0.071, -0.23, 1.99, 0.9, 1.45, 0.14, sandstone);
      rounded(0, 0.83, -0.24, 2.08, 0.144, 1.57, 0.12, cream);
      rounded(0, 0.968, -0.36, 1.15, 0.587, 0.91, 0.073, sandstone);
      rounded(0, 1.48, -0.36, 1.29, 0.096, 1.02, 0.091, cream);
      for (let i = 0; i < 5; i++)
        box(-0.42 + i * 0.21, 1.156, 0.108, 0.14, 0.255, 0.034, glass);
      const capY = 1.558;
      polyRoof(
        [-0.63, capY, -0.84],
        [-0.39, 1.83, -0.7],
        [0.39, 1.83, -0.7],
        [0.63, capY, -0.84],
        ink,
      );
      polyRoof(
        [-0.63, capY, 0.153],
        [0.63, capY, 0.153],
        [0.39, 1.83, -0.027],
        [-0.39, 1.83, -0.027],
        ink,
      );
      polyRoof(
        [-0.39, 1.83, -0.7],
        [-0.39, 1.83, -0.027],
        [0.39, 1.83, -0.027],
        [0.39, 1.83, -0.7],
        glass,
      );
      polyRoof(
        [-0.63, capY, -0.84],
        [-0.63, capY, 0.153],
        [-0.39, 1.83, -0.027],
        [-0.39, 1.83, -0.7],
        ink,
      );
      polyRoof(
        [0.63, capY, -0.84],
        [0.39, 1.83, -0.7],
        [0.39, 1.83, -0.027],
        [0.63, capY, 0.153],
        ink,
      );
      for (const x of [-0.6, 0, 0.6]) {
        rib(x, 0.105, 0.535, x === 0 ? 0.26 : 0.219, cream, ink);
        box(x, 0.054, 0.643, 0.446, 0.052, 0.24, stone);
      }
      rounded(0, 0.053, 1.057, 1.69, 0.068, 0.233, 0.044, "#b69a76");
      for (const x of [-0.93, 0.93]) {
        cone(x, 0.07, 0.84, 0.046, 0.047, 0.7, brass, 12, 0.7);
        cone(x, 0.764, 0.84, 0.067, 0.069, 0.14, gold, 14, 1.06);
        cone(x, 0.896, 0.84, 0.079, 0.08, 0.045, ink, 14, 0.73);
      }
      break;
    }
    case 1: {
      // Federation Labs: central octagonal hub linked to three non-identical client sheds.
      base(2.65, 2.68, "#9c8c70");
      cone(0, 0.071, -0.2, 0.54, 0.53, 1.16, "#abaca0", 8, 1.0);
      cone(0, 1.086, -0.2, 0.555, 0.555, 0.095, ink, 8, 1);
      cone(0, 1.183, -0.2, 0.474, 0.474, 0.31, glass, 8, 0.9);
      cone(0, 1.49, -0.2, 0.519, 0.513, 0.122, cream, 8, 0.72);
      cone(0, 1.605, -0.2, 0.163, 0.16, 0.242, brass, 8, 0.6);
      cone(0, 1.837, -0.2, 0.058, 0.058, 0.19, ink, 8, 0.25);
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) * tau) / 8;
        cone(
          0.435 * Math.cos(a),
          1.178,
          -0.2 + 0.435 * Math.sin(a),
          0.023,
          0.023,
          0.326,
          cream,
          6,
          1,
        );
      }
      rounded(-0.81, 0.067, 0.115, 0.55, 0.38, 0.78, 0.069, "#c0b18b");
      rounded(-0.81, 0.418, 0.115, 0.58, 0.124, 0.8, 0.045, lichen);
      rounded(0.795, 0.067, 0.055, 0.64, 0.44, 0.754, 0.078, "#a5aca0");
      rounded(0.795, 0.482, 0.055, 0.66, 0.128, 0.8, 0.052, ink);
      cone(0, 0.067, 0.81, 0.407, 0.311, 0.384, "#bdab88", 12, 1);
      cone(0, 0.437, 0.81, 0.418, 0.326, 0.13, stone, 12, 0.86);
      for (const z of [0.121, 0.23]) {
        seam([-0.81, 0.53, z], [-0.55, 0.68, z], 0.043, brass);
        seam([-0.55, 0.68, z], [-0.38, 0.68, z - 0.17], 0.043, brass);
        seam([0.8, 0.6, z - 0.08], [0.56, 0.77, z - 0.08], 0.039, brass);
        seam([0.56, 0.77, z - 0.08], [0.39, 0.77, z - 0.21], 0.039, brass);
        const x = z - 0.18;
        seam([x, 0.493, 0.65], [x, 0.71, 0.47], 0.053, brass);
        seam([x, 0.71, 0.47], [x, 0.71, 0.28], 0.053, brass);
      }
      lights(-0.8, 0.192, 0.523, 3, 0.121, glass);
      lights(0.8, 0.255, 0.449, 4, 0.112, glazed());
      break;
    }
    case 2: {
      // Service Exchange: layered open kiosks, checker awnings, slim dispatch gantry.
      base(2.68, 2.37, "#a18469");
      rounded(0, 0.068, -0.54, 2.18, 0.61, 0.71, 0.08, sandstone);
      rounded(0, 0.644, -0.54, 2.23, 0.1, 0.75, 0.07, brick);
      rounded(-0.72, 0.63, -0.55, 0.59, 0.15, 0.63, 0.056, cream);
      rounded(0.64, 0.698, -0.55, 0.59, 0.14, 0.63, 0.044, wood);
      for (const [n, x] of [-0.72, 0, 0.72].entries()) {
        const colors = [
          ["#9d5551", "#e0b691"],
          ["#976e43", "#ddc08d"],
          ["#567c75", "#b7ceaf"],
        ][n]!;
        const top = [1.055, 0.94, 1.135][n]!,
          front = top - 0.3;
        for (const side of [-1, 1]) {
          rounded(
            x + side * 0.243,
            0.068,
            0.62,
            0.065,
            front,
            0.065,
            0.018,
            wood,
          );
          rounded(
            x + side * 0.249,
            0.068,
            -0.17,
            0.056,
            top,
            0.056,
            0.016,
            ink,
          );
        }
        for (let j = 0; j < 7; j++) {
          const a = x - 0.28 + j * 0.08,
            b = a + 0.081;
          polyRoof(
            [a, top, -0.23],
            [b, top, -0.23],
            [b, front, 0.66],
            [a, front, 0.66],
            colors[j % 2]!,
          );
        }
        rounded(
          x,
          0.071,
          0.334,
          0.49,
          0.21,
          0.573,
          0.063,
          n === 2 ? cream : sandstone,
        );
        for (let j = 0; j < n + 2; j++)
          box(
            x - 0.17 + j * 0.102,
            0.29,
            0.423,
            0.07,
            0.086,
            0.09,
            j % 2 ? cream : colors[0]!,
          );
      }
      // Raised walkway gantry and dispatch board with inset routing slots, not a solid blank post.
      beam(-0.56, 0.08, -0.709, -0.56, 1.55, -0.709, 0.045, ink);
      beam(0.56, 0.08, -0.709, 0.56, 1.55, -0.709, 0.045, ink);
      rounded(0, 1.37, -0.672, 1.25, 0.355, 0.138, 0.052, ink);
      for (let k = 0; k < 3; k++) {
        const yy = 1.428 + k * 0.095;
        box(-0.43, yy, -0.592, 0.077, 0.049, 0.024, k % 2 ? brick : gold);
        box(
          -0.082,
          yy + 0.011,
          -0.59,
          0.47 - k * 0.075,
          0.032,
          0.027,
          "#d4bf8d",
        );
      }
      break;
    }
    case 3: {
      // Civic Works: broad terraced public hall, brick courts and a strong stair axis.
      base(2.72, 2.65, "#a89979");
      rounded(-0.06, 0.066, -0.415, 2.32, 0.54, 1.38, 0.067, stone);
      rounded(-0.06, 0.55, -0.455, 2.19, 0.372, 1.22, 0.075, "#ad997a");
      rounded(-0.06, 0.862, -0.58, 1.7, 0.278, 1.01, 0.055, cream);
      rounded(-0.06, 1.1, -0.64, 1.14, 0.225, 0.9, 0.044, cream);
      rounded(-0.06, 1.288, -0.68, 0.65, 0.217, 0.595, 0.041, sage);
      rounded(-0.06, 1.476, -0.68, 0.78, 0.065, 0.68, 0.047, stone);
      for (const [row, w] of [2.03, 1.77, 1.19].entries()) {
        const yy = [0.222, 0.637, 0.982][row]!,
          z = [0.275, 0.162, -0.058][row]!;
        const no = [7, 6, 5][row]!;
        for (let k = 0; k < no; k++) {
          const x = ((k + 0.5) * w) / no - w / 2 - 0.06;
          box(x, yy, z, (w / no) * 0.66, 0.155, 0.03, ink);
          box(x, yy + 0.018, z + 0.021, (w / no) * 0.4, 0.104, 0.021, glass);
        }
      }
      for (let k = 0; k < 7; k++)
        box(
          -0.06,
          0.073 + k * 0.069,
          0.982 - k * 0.099,
          0.95,
          0.076,
          0.125,
          k % 2 ? stone : cream,
        );
      for (const dx of [-0.59, 0.59]) {
        rounded(dx - 0.06, 0.07, 0.65, 0.176, 0.537, 0.65, 0.038, stone);
        box(dx - 0.06, 0.571, 0.641, 0.193, 0.045, 0.68, brass);
      }
      rounded(0.826, 0.071, 0.55, 0.42, 0.247, 0.41, 0.057, lichen);
      rounded(-0.983, 0.071, 0.55, 0.38, 0.247, 0.41, 0.057, lichen);
      break;
    }
    case 4: {
      // Clockworks Theatre: semicircular seating, fly-tower scenery and exposed clock gears.
      base(2.68, 2.63, "#ad8e6c");
      rounded(0, 0.067, -0.532, 1.64, 0.69, 1.14, 0.08, brick);
      rounded(0, 0.735, -0.562, 1.73, 0.117, 1.17, 0.077, cream);
      rounded(0, 0.845, -0.654, 0.87, 0.603, 0.73, 0.055, wood);
      rounded(0, 1.42, -0.65, 1.02, 0.107, 0.86, 0.067, cream);
      rounded(0, 1.528, -0.65, 0.71, 0.24, 0.6, 0.039, ink);
      rounded(0, 0.075, 0.095, 1.41, 0.29, 0.85, 0.087, stone);
      const panelY = 0.431;
      for (const x of [-0.61, 0.61])
        rounded(x, panelY, 0.12, 0.115, 0.6, 0.13, 0.023, brick);
      box(0, 1.012, 0.135, 1.43, 0.131, 0.17, "#876447");
      for (let j = 0; j < 7; j++)
        box(
          -0.51 + j * 0.17,
          0.417 + j * 0.019,
          0.069 + j * 0.01,
          0.12,
          0.055,
          0.029,
          cream,
        );
      // Concentric arena seats without repeated bench models.
      for (let k = 0; k < 4; k++) {
        const r = 0.58 + k * 0.149,
          y = 0.085 + k * 0.071;
        for (let i = 0; i < 13; i++) {
          const a = (i * Math.PI) / 13,
            b = ((i + 1) * Math.PI) / 13;
          const p = (t: number, q: number): V => [
            Math.cos(t) * q,
            y,
            0.29 + Math.sin(t) * q,
          ];
          quad(
            p(a, r),
            p(b, r),
            p(b, r + 0.08),
            p(a, r + 0.08),
            k % 2 ? stone : cream,
          );
          seam(
            p(a, r + 0.007),
            p(b, r + 0.007),
            0.038,
            k % 2 ? "#a1856a" : "#bca07b",
          );
        }
      }
      function gear(
        cx: number,
        cy: number,
        z: number,
        r: number,
        no: number,
        co: string,
      ) {
        for (let i = 0; i < no; i++) {
          const a = (i * tau) / no,
            b = ((i + 1) * tau) / no,
            pt = (t: number, d: number, zi = z): V => [
              cx + d * Math.cos(t),
              cy + d * Math.sin(t),
              zi,
            ];
          const a0 = a + (b - a) * 0.23,
            a1 = a + (b - a) * 0.77;
          face([cx, cy, z], pt(a, r), pt(b, r), co);
          quad(
            pt(a0, r * 0.95),
            pt(a0, r * 1.14),
            pt(a1, r * 1.14),
            pt(a1, r * 0.95),
            co,
          );
          if (i % 3 === 0)
            seam(pt(a0, r * 0.95), pt(a0, r * 1.142), 0.022, cream);
          seam(pt(a, r), pt(b, r), 0.021, stone);
        }
      }
      // Layered, big/small opposing gears retain visible axial depth clear of the fly tower.
      // A short axle and hanging bracket visibly fasten each gear to the stage rig.
      seam([-0.222, 1.389, -0.277], [-0.222, 1.389, 0.349], 0.079, stone);
      seam([0.315, 1.342, -0.145], [0.47, 1.167, 0.343], 0.053, wood);
      seam([0.47, 1.167, -0.061], [0.47, 1.167, 0.365], 0.064, stone);
      gear(-0.222, 1.389, 0.338, 0.397, 18, brass);
      gear(0.47, 1.167, 0.358, 0.259, 12, lichen);
      const cy = 1.389,
        cx = -0.222,
        z = 0.354;
      seam([cx, cy, z], [cx - 0.011, cy + 0.217, z], 0.034, ink);
      seam([cx, cy, z], [cx + 0.139, cy - 0.082, z], 0.032, ink);
      lights(0, 0.982, 0.226, 8, 0.166, gold);
      break;
    }
  }
}
const glazed = () => "#91a9a0";
