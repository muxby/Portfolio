import type { SightBuilder } from "./landmark-sights";
import { addDistrictCampusWings } from "./district-campus";

type V = [number, number, number];
const PI = Math.PI,
  TAU = 2 * PI;
const pale = "#e3cca2",
  stone = "#ac9775",
  ochre = "#ba9667",
  ink = "#344e5b",
  glass = "#6b969e",
  teal = "#567c73",
  slate = "#677877",
  brick = "#9b5745",
  rust = "#835345",
  wood = "#7c5940",
  brass = "#b58a47",
  gold = "#d8b671",
  green = "#799061",
  leaf = "#9aa36b";

/** Each exhibit occupies one independently leveled plot; +Z is its trail approach. */
export function addDistrictSight(m: SightBuilder, index: number) {
  const { box, rounded, cone, beam } = m;
  const face = (a: V, b: V, c: V, color: string) => m.face?.(a, b, c, color);
  const quad = (a: V, b: V, c: V, d: V, color: string) => {
    face(a, b, c, color);
    face(a, c, d, color);
  };
  const line = (a: V, b: V, w: number, color: string) =>
    beam(...a, ...b, w, color);
  const radial = (
    x: number,
    y: number,
    z: number,
    a: number,
    r: number,
    ez = 1,
  ): V => [x + r * Math.cos(a), y, z + r * ez * Math.sin(a)];
  const square = (x: number, z: number, w: number, d: number, color: string) =>
    rounded(x, 0, z, w, 0.07, d, 0.11, color);
  const post = (x: number, y: number, z: number, h: number, color = brass) =>
    cone(x, y, z, 0.027, 0.027, h, color, 10, 0.87);

  // Load-bearing rounded arches, with a deep soffit and actual open space.
  function portal(
    x: number,
    y: number,
    z: number,
    r: number,
    rise: number,
    thickness: number,
    depth: number,
    color: string,
  ) {
    const inner = r - thickness,
      start = y + rise;
    for (const d of [-1, 1])
      rounded(
        x + d * (inner + thickness / 2),
        y,
        z - depth / 2,
        thickness,
        rise + 0.006,
        depth,
        0.014,
        color,
      );
    const p = (a: number, rr: number, back = false): V => [
      x + Math.cos(a) * rr,
      start + Math.sin(a) * rr,
      z - (back ? depth : 0),
    ];
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 16,
        b = ((i + 1) * PI) / 16;
      quad(
        p(a, r),
        p(b, r),
        p(b, inner),
        p(a, inner),
        i === 7 || i === 8 ? pale : color,
      );
      quad(p(a, r, true), p(a, r), p(b, r), p(b, r, true), color);
      quad(
        p(a, inner),
        p(a, inner, true),
        p(b, inner, true),
        p(b, inner),
        stone,
      );
      quad(
        p(a, r, true),
        p(a, inner, true),
        p(b, inner, true),
        p(b, r, true),
        color,
      );
    }
  }

  // Roofs are solid curved sections rather than painted trapezoids.
  function vault(
    x: number,
    y: number,
    z0: number,
    z1: number,
    half: number,
    height: number,
    color: (i: number) => string,
  ) {
    const roof = (a: number, z: number, offset = 0): V => [
      x + Math.cos(a) * half,
      y + Math.sin(a) * height + offset,
      z,
    ];
    for (let i = 0; i < 20; i++) {
      const a = (i * PI) / 20,
        b = ((i + 1) * PI) / 20;
      quad(roof(a, z0), roof(b, z0), roof(b, z1), roof(a, z1), color(i));
      quad(
        roof(a, z1, -0.035),
        roof(a, z1),
        roof(b, z1),
        roof(b, z1, -0.035),
        slate,
      );
      quad(
        roof(a, z0, -0.035),
        roof(b, z0, -0.035),
        roof(b, z0),
        roof(a, z0),
        ink,
      );
      if (i % 4 === 0) line(roof(a, z0, 0.009), roof(a, z1, 0.009), 0.014, ink);
    }
  }
  function cap(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    co: string,
    ez = 1,
  ) {
    const count = 20,
      levels = 6;
    const p = (i: number, j: number): V => {
      const a = (i * TAU) / count,
        b = (j * PI) / (2 * levels);
      return radial(x, y + h * Math.sin(b), z, a, r * Math.cos(b), ez);
    };
    for (let j = 0; j < levels; j++)
      for (let i = 0; i < count; i++) {
        if (j === levels - 1) face(p(i, j), p(i + 1, j), [x, y + h, z], co);
        else quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), co);
      }
  }
  function band(
    x: number,
    y: number,
    z: number,
    outer: number,
    inner: number,
    h: number,
    start: number,
    end: number,
    co: string,
    ez = 1,
    n = 20,
  ) {
    for (let i = 0; i < n; i++) {
      const a = start + ((end - start) * i) / n,
        b = start + ((end - start) * (i + 1)) / n;
      const p = (theta: number, r: number, dy: number) =>
        radial(x, y + dy, z, theta, r, ez);
      quad(p(a, outer, h), p(b, outer, h), p(b, inner, h), p(a, inner, h), co);
      quad(p(a, outer, 0), p(b, outer, 0), p(b, outer, h), p(a, outer, h), co);
      quad(p(a, inner, 0), p(a, inner, h), p(b, inner, h), p(b, inner, 0), co);
      if (i === 0)
        quad(
          p(a, outer, 0),
          p(a, outer, h),
          p(a, inner, h),
          p(a, inner, 0),
          co,
        );
      if (i === n - 1)
        quad(
          p(b, outer, 0),
          p(b, inner, 0),
          p(b, inner, h),
          p(b, outer, h),
          co,
        );
    }
  }
  function planter(x: number, z: number, r = 0.17, co = ochre) {
    cone(x, 0.071, z, r, r, 0.1, co, 16, 1.06);
    cone(x, 0.156, z, r * 1.085, r * 1.085, 0.026, pale, 16, 1);
    cone(x, 0.171, z, r * 0.89, r * 0.89, 0.014, "#695e46", 16, 1);
    for (const [dx, dz, h] of [
      [-0.061, 0.038, 0.079],
      [0.061, 0.033, 0.104],
      [0.021, -0.065, 0.092],
    ]) {
      const xx = x + dx!,
        zz = z + dz!;
      cone(xx, 0.177, zz, 0.047, 0.047, h! * 0.82, green, 10, 1.1);
      cone(xx, 0.177 + h! * 0.75, zz, 0.049, 0.044, h! * 0.44, leaf, 10, 0.36);
    }
  }
  function window(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    frame = pale,
    col = glass,
  ) {
    rounded(x, y, z, w, h, 0.033, 0.012, frame);
    box(x, y + 0.019, z + 0.021, w - 0.038, h - 0.04, 0.009, col);
    box(x, y + 0.018, z + 0.027, 0.016, h - 0.033, 0.013, frame);
  }
  function step(
    x: number,
    z: number,
    w: number,
    d: number,
    y: number,
    co = pale,
  ) {
    rounded(x, 0.07, z, w, y, d, 0.027, co);
  }

  switch (index) {
    case 0: {
      // Script Archive: a vaulted manuscript hall, recessed arcade and reading court.
      square(0, 0, 2.66, 2.63, "#ac996f");
      rounded(0, 0.071, -0.34, 1.91, 0.756, 1.29, 0.088, "#c3a37c");
      rounded(0, 0.801, -0.344, 2, 0.1, 1.36, 0.07, pale);
      vault(0, 0.89, -0.992, 0.33, 0.969, 0.46, (i) =>
        i >= 7 && i <= 12 ? glass : ink,
      );
      for (const z of [-0.991, 0.329])
        for (let j = 0; j < 20; j++) {
          const t = (j * PI) / 20,
            u = ((j + 1) * PI) / 20;
          face(
            [0, 0.891, z],
            [0.969 * Math.cos(t), 0.89 + 0.46 * Math.sin(t), z],
            [0.969 * Math.cos(u), 0.89 + 0.46 * Math.sin(u), z],
            j >= 7 && j <= 12 ? glass : ink,
          );
        }
      for (let i = 0; i < 6; i++)
        window(-0.71 + i * 0.277, 0.57, 0.321, 0.201, 0.159, pale, ink);
      // Three genuinely recessed bays under the outer canopy; the central bay is wider.
      for (const [x, r] of [
        [-0.64, 0.267],
        [0, 0.306],
        [0.64, 0.267],
      ]) {
        portal(x!, 0.119, 0.706, r!, 0.293, 0.067, 0.268, pale);
        step(x!, 0.52, r! * 1.72, 0.411, 0.052, stone);
        box(x!, 0.122, 0.334, r! * 1.56, 0.467, 0.028, ink);
        box(x!, 0.137, 0.366, 0.017, 0.445, 0.013, gold);
      }
      vault(0, 0.707, 0.398, 0.716, 1.009, 0.116, (i) =>
        i % 6 ? slate : glass,
      );
      step(0, 0.826, 1.05, 0.236, 0.045, stone);
      step(0, 0.972, 0.842, 0.172, 0.025, "#beaa80");
      // A slanted manuscript lectern, separate seat and two planted reading alcoves.
      const noteX = 0.937;
      post(noteX, 0.073, 0.981, 0.247, wood);
      quad(
        [noteX - 0.134, 0.269, 0.871],
        [noteX + 0.134, 0.269, 0.871],
        [noteX + 0.134, 0.202, 1.057],
        [noteX - 0.134, 0.202, 1.057],
        wood,
      );
      quad(
        [noteX - 0.096, 0.273, 0.889],
        [noteX + 0.097, 0.273, 0.889],
        [noteX + 0.097, 0.215, 1.028],
        [noteX - 0.096, 0.215, 1.028],
        pale,
      );
      line([noteX, 0.273, 0.894], [noteX, 0.218, 1.022], 0.012, ochre);
      for (const x of [-1.071, 1.09]) planter(x, x < 0 ? 0.641 : -0.117, 0.144);
      for (const x of [-0.952, -0.738]) post(x, 0.073, 0.959, 0.115, ink);
      rounded(-0.845, 0.177, 0.958, 0.37, 0.034, 0.118, 0.022, wood);
      break;
    }
    case 1: {
      // Federation Labs: distinct clients connected to a common round hall.
      square(0, 0, 2.69, 2.67, "#9ca289");
      cone(0, 0.071, -0.202, 0.565, 0.522, 0.073, stone, 24, 1);
      cone(0, 0.141, -0.202, 0.512, 0.482, 0.665, slate, 24, 1);
      band(0, 0.489, -0.202, 0.522, 0.494, 0.041, 0, TAU, pale, 0.944, 24);
      cone(0, 0.793, -0.202, 0.512, 0.47, 0.221, glass, 24, 1);
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12;
        const [x, , z] = radial(0, 0, -0.202, a, 0.519, 0.912);
        post(x, 0.785, z, 0.246, pale);
      }
      cone(0, 1.01, -0.202, 0.552, 0.51, 0.107, pale, 24, 0.96);
      cap(0, 1.108, -0.202, 0.516, 0.332, teal, 0.93);
      cone(0, 1.407, -0.202, 0.159, 0.154, 0.18, brass, 18, 0.58);
      cone(0, 1.565, -0.202, 0.064, 0.061, 0.29, ink, 12, 0.36);
      box(0, 0.127, 0.29, 0.245, 0.352, 0.041, ink);
      // Different shapes and roofs make each private client legible.
      rounded(-0.897, 0.072, 0.111, 0.59, 0.417, 0.737, 0.115, "#b5a787");
      vault(-0.897, 0.487, -0.262, 0.487, 0.302, 0.167, (i) =>
        i % 7 === 0 ? gold : "#818d62",
      );
      rounded(0.9, 0.073, 0.064, 0.59, 0.519, 0.635, 0.112, "#a1a89a");
      rounded(0.9, 0.575, 0.064, 0.62, 0.087, 0.668, 0.077, ink);
      for (const z of [-0.092, 0.045, 0.182])
        box(0.902, 0.664, z, 0.392, 0.026, 0.106, glass);
      cone(0, 0.073, 0.846, 0.351, 0.276, 0.369, "#b7a17a", 20, 1);
      cone(0, 0.437, 0.846, 0.368, 0.286, 0.067, pale, 20, 1);
      cap(0, 0.497, 0.846, 0.352, 0.177, slate, 0.77);
      window(-0.897, 0.195, 0.482, 0.269, 0.168, pale, teal);
      window(0.9, 0.278, 0.388, 0.313, 0.18, pale, ink);
      box(0, 0.17, 1.127, 0.163, 0.17, 0.022, ink);
      // Curved, visibly supported service tubes end at each pod, not through another roof.
      const conduit = (from: V, to: V, arch: number) => {
        const pt = (t: number): V => [
          from[0] + (to[0] - from[0]) * t,
          from[1] + (to[1] - from[1]) * t + Math.sin(PI * t) * arch,
          from[2] + (to[2] - from[2]) * t,
        ];
        for (let j = 0; j < 8; j++)
          line(pt(j / 8), pt((j + 1) / 8), 0.043, brass);
      };
      for (const offset of [-0.058, 0.058]) {
        conduit(
          [-0.642, 0.493, 0.145 + offset],
          [-0.393, 0.667, -0.008 + offset],
          0.093,
        );
        conduit(
          [0.642, 0.523, 0.096 + offset],
          [0.421, 0.675, -0.021 + offset],
          0.097,
        );
        conduit([offset, 0.497, 0.658], [offset, 0.651, 0.299], 0.08);
      }
      for (const [x, z] of [
        [-1.073, -0.752],
        [0.979, -0.66],
      ]) {
        cone(x!, 0.07, z!, 0.104, 0.103, 0.104, stone, 14, 1);
        post(x!, 0.172, z!, 0.39, ink);
        line([x! - 0.095, 0.518, z!], [x! + 0.095, 0.518, z!], 0.025, brass);
        cone(x!, 0.557, z!, 0.049, 0.052, 0.065, gold, 10, 0.6);
      }
      planter(-1.104, 0.68, 0.135, teal);
      planter(1.054, 0.727, 0.139, slate);
      break;
    }
    case 2: {
      // Service Exchange: customer stalls, canopy folds, dispatch board and parcels.
      square(0, 0, 2.67, 2.6, "#bd9676");
      rounded(0, 0.075, -0.633, 2.11, 0.592, 0.663, 0.088, "#c09271");
      rounded(0, 0.635, -0.642, 2.18, 0.121, 0.713, 0.076, brick);
      for (const [i, x] of [-0.749, 0, 0.749].entries()) {
        const palette = [
          ["#9b514a", "#e5b995"],
          ["#a47846", "#e3c79c"],
          ["#4d7971", "#bdd0a9"],
        ][i]!;
        const high = [1.04, 0.936, 1.09][i]!,
          low = high - 0.301;
        for (const s of [-1, 1]) {
          post(x + s * 0.265, 0.074, 0.608, low - 0.058, wood);
          post(x + s * 0.265, 0.074, -0.251, high - 0.052, wood);
          line(
            [x + s * 0.265, high - 0.027, -0.251],
            [x + s * 0.265, low + 0.01, 0.607],
            0.031,
            rust,
          );
        }
        const fabric = (u: number, v: number, offset = 0): V => [
          x + (u - 0.5) * 0.661,
          high -
            0.302 * v +
            0.095 * Math.sin(PI * v) +
            0.043 * Math.sin(PI * u) +
            offset,
          -0.305 + v * 0.986,
        ];
        for (let a = 0; a < 8; a++) {
          const u = a / 8,
            U = (a + 1) / 8,
            co = palette[a % 2]!;
          for (let j = 0; j < 9; j++) {
            const v = j / 9,
              V = (j + 1) / 9;
            quad(fabric(u, v), fabric(U, v), fabric(U, V), fabric(u, V), co);
          }
          for (let k = 0; k < 3; k++) {
            const s = u + ((U - u) * k) / 3,
              t = u + ((U - u) * (k + 1)) / 3;
            const drop = (p: number) =>
              -0.035 - 0.055 * Math.sin((PI * (p - u)) / (U - u));
            quad(
              fabric(s, 1),
              fabric(t, 1),
              fabric(t, 1, drop(t)),
              fabric(s, 1, drop(s)),
              co,
            );
          }
        }
        rounded(
          x,
          0.074,
          0.31,
          0.509,
          0.268,
          0.53,
          0.081,
          i === 1 ? pale : ochre,
        );
        rounded(x, 0.328, 0.327, 0.535, 0.058, 0.567, 0.034, wood);
        for (let col = 0; col < i + 2; col++) {
          const dx = (col - (i + 1) / 2) * 0.105;
          rounded(
            x + dx,
            0.386,
            0.368,
            0.072,
            0.067 + i * 0.017,
            0.081,
            0.014,
            palette[(col + 1) % 2]!,
          );
        }
      }
      // Dispatch bridge: open below the sign and anchored at the rear canopy hall.
      for (const x of [-0.579, 0.579]) post(x, 0.071, -0.804, 1.478, ink);
      rounded(0, 1.355, -0.784, 1.27, 0.392, 0.133, 0.059, ink);
      for (let i = 0; i < 3; i++) {
        box(
          -0.409,
          1.425 + i * 0.087,
          -0.711,
          0.078,
          0.044,
          0.018,
          i % 2 ? brick : gold,
        );
        box(
          -0.097,
          1.438 + i * 0.087,
          -0.704,
          0.425 - i * 0.051,
          0.026,
          0.023,
          pale,
        );
      }
      // Parcels and a low round handcart sit aside from the open central plaza.
      for (const [x, z, w, h] of [
        [-0.948, 0.977, 0.229, 0.152],
        [-1.129, 0.904, 0.141, 0.111],
        [-0.95, 1.106, 0.123, 0.1],
      ]) {
        rounded(x!, 0.071, z!, w!, h!, 0.135, 0.018, wood);
        box(x!, 0.075, z! + 0.067, w! * 0.16, h! * 0.954, 0.014, gold);
      }
      rounded(0.928, 0.137, 0.995, 0.486, 0.064, 0.249, 0.056, rust);
      for (const x of [0.76, 1.093])
        cone(x, 0.071, 0.993, 0.098, 0.085, 0.086, ink, 14, 1);
      line([1.066, 0.18, 1.041], [1.24, 0.278, 1.145], 0.029, ink);
      planter(1.049, -0.991, 0.132, brick);
      break;
    }
    case 3: {
      // Civic Works: stepped convex terraces and a public court with civic fountain.
      square(0, 0, 2.68, 2.67, "#aeb292");
      rounded(0, 0.071, -0.47, 2.24, 0.54, 1.47, 0.265, "#9f9c7d");
      rounded(0, 0.579, -0.481, 2.23, 0.088, 1.47, 0.258, stone);
      rounded(0, 0.655, -0.526, 1.884, 0.351, 1.18, 0.24, "#c5b391");
      rounded(0, 0.986, -0.553, 1.936, 0.083, 1.194, 0.241, pale);
      cone(0, 1.048, -0.596, 0.608, 0.463, 0.247, stone, 26, 1);
      cone(0, 1.284, -0.596, 0.64, 0.456, 0.086, pale, 26, 0.98);
      cap(0, 1.36, -0.596, 0.592, 0.24, teal, 0.728);
      cone(0, 1.567, -0.596, 0.138, 0.106, 0.171, slate, 16, 0.53);
      for (const [row, n] of [7, 6].entries()) {
        const yy = row ? 0.782 : 0.27,
          z = row ? 0.066 : 0.273,
          gap = row ? 0.241 : 0.239;
        for (let col = 0; col < n; col++)
          window(
            (col - (n - 1) / 2) * gap,
            yy,
            z,
            0.159,
            0.167,
            row ? pale : stone,
            ink,
          );
      }
      for (const s of [-1, 1]) {
        post(s * 0.446, 0.072, 0.55, 0.373, brass);
        post(s * 0.447, 0.071, 0.908, 0.135, brass);
        line([s * 0.446, 0.424, 0.55], [s * 0.447, 0.201, 0.908], 0.038, stone);
        step(s * 0.793, 0.518, 0.291, 0.487, 0.117, "#828b67");
        for (const [dx, dz] of [
          [-0.066, -0.11],
          [0.046, -0.005],
          [-0.064, 0.118],
        ]) {
          const x = s * 0.793 + dx!,
            z = 0.518 + dz!;
          cone(x, 0.166, z, 0.067, 0.068, 0.133, green, 10, 0.56);
        }
      }
      // Treads are real nested curved risers, open at the trail side.
      for (let j = 0; j < 4; j++)
        band(
          0,
          0.072 + j * 0.047,
          0.269,
          0.52 - j * 0.055,
          0.371 - j * 0.029,
          0.049,
          0,
          PI,
          pale,
          0.95,
          16,
        );
      // Off-axis civic fountain and square paving leave the middle approach clear.
      const fx = 0.915,
        fz = 1.008;
      cone(fx, 0.072, fz, 0.237, 0.218, 0.066, stone, 22, 1);
      cone(fx, 0.131, fz, 0.193, 0.18, 0.042, glass, 22, 1);
      band(fx, 0.13, fz, 0.22, 0.179, 0.075, 0, TAU, pale, 0.934, 22);
      cone(fx, 0.168, fz, 0.047, 0.046, 0.127, slate, 12, 0.83);
      cap(fx, 0.27, fz, 0.089, 0.06, glass);
      rounded(-0.928, 0.106, 0.945, 0.351, 0.042, 0.158, 0.038, wood);
      for (const x of [-1.034, -0.816]) post(x, 0.072, 0.945, 0.041, ink);
      break;
    }
    case 4: {
      // Clockworks Theatre: rounded stage house, solid bowl, gears, and ticket kiosk.
      square(0, 0, 2.68, 2.67, "#b59576");
      rounded(0, 0.073, -0.554, 1.814, 0.747, 1.19, 0.13, brick);
      rounded(0, 0.776, -0.55, 1.879, 0.094, 1.23, 0.112, pale);
      rounded(0, 0.856, -0.646, 1.02, 0.621, 0.918, 0.138, rust);
      vault(0, 1.459, -1.152, -0.147, 0.553, 0.329, (i) =>
        i % 8 === 0 ? slate : ink,
      );
      for (const z of [-1.152, -0.147])
        for (let i = 0; i < 20; i++) {
          const a = (i * PI) / 20,
            b = ((i + 1) * PI) / 20;
          face(
            [0, 1.46, z],
            [0.552 * Math.cos(a), 1.459 + 0.329 * Math.sin(a), z],
            [0.552 * Math.cos(b), 1.459 + 0.329 * Math.sin(b), z],
            rust,
          );
        }
      rounded(0, 0.074, 0.063, 1.366, 0.209, 0.616, 0.13, stone);
      // Open stage mouth; the face and the arch are separated by the reveal.
      portal(0, 0.273, 0.367, 0.508, 0.342, 0.109, 0.212, pale);
      rounded(0, 0.274, 0.119, 0.798, 0.689, 0.04, 0.018, ink);
      for (const s of [-1, 1])
        rounded(s * 0.305, 0.275, 0.164, 0.13, 0.636, 0.032, 0.014, rust);
      rounded(0, 0.939, 0.169, 1.411, 0.103, 0.207, 0.05, wood);
      for (let i = 0; i < 7; i++)
        cone(
          -0.505 + i * 0.168,
          0.983,
          0.289,
          0.032,
          0.027,
          0.061,
          i % 2 ? gold : pale,
          12,
          0.82,
        );
      // Bowl is split at the aisle and each row has visible sides and depth.
      for (let j = 0; j < 4; j++) {
        const r = 0.557 + j * 0.106;
        for (const [a, b] of [
          [0.062, 1.38],
          [1.76, PI - 0.062],
        ])
          band(
            0,
            0.074 + j * 0.037,
            0.172,
            r + 0.066,
            r,
            0.044,
            a!,
            b!,
            j % 2 ? stone : pale,
            0.94,
            14,
          );
      }
      const cog = (
        x: number,
        y: number,
        z: number,
        r: number,
        teeth: number,
        col: string,
      ) => {
        const pt = (a: number, radius: number, zz: number): V => [
          x + radius * Math.cos(a),
          y + radius * Math.sin(a),
          zz,
        ];
        for (let n = 0; n < teeth; n++) {
          const a = (n * TAU) / teeth,
            b = ((n + 1) * TAU) / teeth;
          const p = a + (b - a) * 0.21,
            q = a + (b - a) * 0.72;
          face([x, y, z], pt(a, r, z), pt(b, r, z), col);
          quad(
            pt(a, r, z - 0.047),
            pt(b, r, z - 0.047),
            pt(b, r, z),
            pt(a, r, z),
            wood,
          );
          quad(
            pt(p, r * 0.987, z),
            pt(p, r * 1.14, z),
            pt(q, r * 1.14, z),
            pt(q, r * 0.987, z),
            col,
          );
          quad(
            pt(p, r * 1.14, z - 0.045),
            pt(q, r * 1.14, z - 0.045),
            pt(q, r * 1.14, z),
            pt(p, r * 1.14, z),
            wood,
          );
          if (n % 3 === 0)
            line([x, y, z + 0.015], pt(a, r * 0.87, z + 0.015), 0.026, pale);
        }
        line([x, y, z - 0.435], [x, y, z + 0.029], r * 0.3, stone);
      };
      // Each wheel has its own bracket and axle; teeth are separated in depth.
      rounded(-0.258, 1.377, -0.152, 0.352, 0.095, 0.387, 0.041, rust);
      rounded(0.411, 1.177, -0.156, 0.249, 0.08, 0.343, 0.035, rust);
      cog(-0.252, 1.436, 0.284, 0.342, 18, brass);
      cog(0.42, 1.228, 0.257, 0.259, 14, teal);
      line([-0.252, 1.436, 0.322], [-0.267, 1.627, 0.322], 0.034, ink);
      line([-0.252, 1.436, 0.323], [-0.126, 1.36, 0.323], 0.029, ink);
      // A round ticket booth and short playbill stand frame the entrance, not the stage bowl.
      cone(1.02, 0.073, 0.761, 0.167, 0.169, 0.282, rust, 18, 1);
      cone(1.02, 0.345, 0.761, 0.187, 0.186, 0.046, pale, 18, 1);
      cap(1.02, 0.391, 0.761, 0.184, 0.113, slate);
      box(1.02, 0.217, 0.932, 0.104, 0.086, 0.022, gold);
      for (const x of [-1.11, -0.91]) post(x, 0.073, 0.773, 0.299, wood);
      rounded(-1.008, 0.22, 0.772, 0.264, 0.251, 0.073, 0.028, ochre);
      box(-1.009, 0.248, 0.816, 0.187, 0.16, 0.012, pale);
      planter(-1.047, -0.919, 0.158, rust);
      break;
    }
  }
  addDistrictCampusWings(m, index);
}
