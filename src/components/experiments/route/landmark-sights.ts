/** Original roadside dioramas. Footprints use local ground units; north is -Z. */
type Point = [number, number, number];
export interface SightBuilder {
  /** Lit, outward-oriented triangle, provided by the native mesh renderer. */
  face?(a: Point, b: Point, c: Point, hex: string): void;
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    hex: string,
  ): void;
  cone(
    x: number,
    y: number,
    z: number,
    rx: number,
    rz: number,
    h: number,
    hex: string,
    sides?: number,
    top?: number,
  ): void;
  rounded(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    hex: string,
  ): void;
  beam(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    width: number,
    hex: string,
  ): void;
}
export const sightLabels = [
  ["Chicago street grid", "Elevated rail station", "Lakefront lighthouse"],
  ["Gateway Arch", "River paddleboat", "Brick clocktower"],
  ["Windmill farm", "Prairie grain elevator", "Covered timber bridge"],
  ["Tulsa market exchange", "Deco theater", "Route-side water tower"],
  ["Amarillo filling station", "Streamliner diner", "Stockyard barn"],
  ["Roadside motel", "Adobe bell chapel", "Mesa overlook"],
  ["Adobe trading post", "Survey fire lookout", "Red rock window"],
  ["Observatory and pier", "Boardwalk Ferris wheel", "Lifeguard station"],
] as const satisfies readonly (readonly [string, string, string])[];

const cream = "#edce9d",
  stone = "#b79168",
  dark = "#454e4d",
  glass = "#668c90";
const red = "#a45139",
  wood = "#865e49",
  silver = "#a1b2ad",
  sand = "#c3996c";
const teal = "#4e777a",
  sea = "#547a91",
  umber = "#724a36";
const tau = Math.PI * 2;
export function addSatelliteSight(
  m: SightBuilder,
  state: number,
  sight: 1 | 2,
) {
  const b = m.box,
    r = m.rounded,
    c = m.cone,
    l = m.beam;
  const pad = (w: number, d: number, color = stone) =>
    r(0, 0, 0, w, 0.065, d, 0.04, color);
  const window = (x: number, y: number, z: number, w = 0.13, h = 0.16) => {
    b(x, y, z, w + 0.038, h + 0.032, 0.027, cream);
    b(x, y + 0.018, z + 0.019, w, h, 0.019, glass);
    b(x, y + 0.02, z + 0.031, 0.016, h - 0.012, 0.012, dark);
  };
  const gable = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: string,
    ridgeAlongX = false,
  ) => {
    // p is across the pitch, q follows the ridge; transform as a rotation.
    const pt = (p: number, up: number, q: number): Point =>
      ridgeAlongX ? [x + q, y + up, z - p] : [x + p, y + up, z + q];
    const L = pt(-w / 2, 0, -d / 2),
      A = pt(0, h, -d / 2),
      R = pt(w / 2, 0, -d / 2);
    const L2 = pt(-w / 2, 0, d / 2),
      A2 = pt(0, h, d / 2),
      R2 = pt(w / 2, 0, d / 2);
    if (m.face) {
      m.face(L, A2, A, color);
      m.face(L, L2, A2, color);
      m.face(A, R2, R, color);
      m.face(A, A2, R2, color);
      m.face(L, A, R, color);
      m.face(L2, R2, A2, color);
    } else {
      for (let i = 0; i < 9; i++) {
        const f = i / 9;
        b(
          x,
          y + h * f,
          z,
          ridgeAlongX ? d : w * (1 - f),
          h / 9 + 0.009,
          ridgeAlongX ? w * (1 - f) : d,
          color,
        );
      }
    }
    const seam = (a: Point, b: Point, size: number, hex: string) =>
      l(...a, ...b, size, hex);
    seam(A, A2, 0.034, color);
    // Eave trim catches light below the unbroken pitched roof.
    seam(L, L2, 0.033, wood);
    seam(R, R2, 0.033, wood);
  };
  switch (state * 2 + sight) {
    case 1: // Chicago: raised stop, lattice track and a short street stair.
      pad(1.28, 0.88, dark);
      for (const x of [-0.5, 0.5]) {
        b(x, 0.06, 0, 0.09, 0.61, 0.09, teal);
        l(x, 0.12, 0, -x, 0.64, 0, 0.045, teal);
      }
      b(0, 0.66, 0.03, 1.32, 0.1, 0.47, dark);
      for (const z of [-0.11, 0.13]) b(0, 0.77, z, 1.34, 0.033, 0.026, silver);
      for (let i = 0; i < 9; i++)
        b(-0.6 + i * 0.15, 0.756, 0, 0.045, 0.023, 0.34, wood);
      for (const x of [-0.42, 0.42]) b(x, 0.76, 0.19, 0.045, 0.31, 0.045, teal);
      r(0, 1.06, 0.15, 1.08, 0.094, 0.39, 0.044, cream);
      r(-0.15, 0.795, -0.065, 0.46, 0.17, 0.17, 0.041, red);
      for (const x of [-0.29, -0.15, -0.01])
        b(x, 0.862, 0.026, 0.079, 0.064, 0.016, glass);
      // Stringers meet the raised platform; the last riser clears its lip.
      for (const sx of [0.235, 0.505])
        l(sx, 0.076, 0.445, sx, 0.726, 0.185, 0.035, teal);
      for (let i = 0; i < 8; i++)
        b(0.37, 0.09 + i * 0.087, 0.426 - i * 0.034, 0.31, 0.059, 0.076, stone);
      l(0.22, 0.16, 0.45, 0.22, 0.83, 0.18, 0.025, teal);
      break;
    case 2: // Chicago: tapered lakefront tower, glazed lantern, red cap.
      pad(0.79, 0.82);
      c(0, 0.06, 0, 0.27, 0.26, 0.83, cream, 24, 0.67);
      c(0, 0.85, 0, 0.24, 0.23, 0.08, red, 24, 1);
      c(0, 0.94, 0, 0.165, 0.165, 0.19, glass, 18, 1);
      c(0, 1.13, 0, 0.222, 0.222, 0.18, red, 24, 0.12);
      c(0, 1.31, 0, 0.03, 0.03, 0.061, silver, 12, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8;
        b(
          0.16 * Math.cos(a),
          0.94,
          0.16 * Math.sin(a),
          0.023,
          0.195,
          0.023,
          dark,
        );
      }
      r(0, 0.065, 0.235, 0.132, 0.219, 0.055, 0.025, teal);
      b(0, 0.425, 0.226, 0.102, 0.173, 0.037, red);
      b(0, 0.445, 0.249, 0.07, 0.128, 0.02, glass);
      break;
    case 3: // St. Louis: sidewheel steamer in a contained river slip.
      pad(1.31, 0.93, sea);
      r(0, 0.073, 0, 1.2, 0.134, 0.49, 0.065, umber);
      r(0, 0.2, 0, 1.08, 0.085, 0.445, 0.036, cream);
      r(-0.06, 0.284, 0, 0.73, 0.265, 0.32, 0.047, cream);
      r(-0.07, 0.551, 0, 0.82, 0.058, 0.39, 0.023, red);
      for (const x of [-0.31, -0.13, 0.05, 0.23])
        window(x, 0.369, 0.168, 0.1, 0.117);
      for (const x of [-0.23, 0.09]) {
        c(x, 0.61, 0, 0.066, 0.061, 0.37, dark, 14, 0.8);
        c(x, 0.956, 0, 0.079, 0.071, 0.065, dark, 14, 1);
      }
      for (const z of [-0.316, 0.316]) {
        for (let i = 0; i < 8; i++) {
          const a = (i * tau) / 8;
          const next = a + tau / 8,
            x = 0.12 + 0.176 * Math.cos(a),
            y = 0.278 + 0.176 * Math.sin(a);
          const outerZ = z + Math.sign(z) * 0.024;
          // Blades project into the water; open spokes and rim remain legible on both sides.
          l(
            x,
            y,
            outerZ,
            0.12 + 0.176 * Math.cos(next),
            0.278 + 0.176 * Math.sin(next),
            outerZ,
            0.024,
            red,
          );
          l(x, y, z - 0.044, x, y, z + 0.044, 0.034, wood);
          l(
            0.12,
            0.278,
            z,
            0.12 + 0.176 * Math.cos(a),
            0.278 + 0.176 * Math.sin(a),
            z,
            0.037,
            red,
          );
        }
        b(0.12, 0.215, z, 0.105, 0.13, 0.065, cream);
      }
      break;
    case 4: // St. Louis: brick clock market tower with inset clock and crown.
      pad(0.84, 0.8);
      r(0, 0.065, 0, 0.61, 0.98, 0.59, 0.08, red);
      r(0, 0.215, 0, 0.65, 0.055, 0.63, 0.03, cream);
      r(0, 0.74, 0, 0.66, 0.049, 0.64, 0.02, stone);
      r(0, 1.007, 0, 0.68, 0.081, 0.65, 0.034, cream);
      c(0, 1.087, 0, 0.41, 0.39, 0.38, teal, 4, 0);
      b(0, 1.44, 0, 0.033, 0.12, 0.033, silver);
      for (const x of [-0.17, 0.17]) window(x, 0.4, 0.3, 0.097, 0.165);
      // Four glazed clock dials, so the market keeps time from every approach.
      for (const [nx, nz, wall] of [
        [0, 1, 0.295],
        [1, 0, 0.305],
        [0, -1, 0.295],
        [-1, 0, 0.305],
      ] as const) {
        const at = (u: number, v: number, rel: number): Point => [
          nx * (wall + rel) + nz * u,
          0.88 + v,
          nz * (wall + rel) - nx * u,
        ];
        const disc = (rad: number, rel: number, color: string) => {
          if (m.face) {
            for (let i = 0; i < 20; i++) {
              const a = (tau * i) / 20,
                next = (tau * (i + 1)) / 20;
              m.face(
                at(0, 0, rel),
                at(rad * Math.cos(a), rad * Math.sin(a), rel),
                at(rad * Math.cos(next), rad * Math.sin(next), rel),
                color,
              );
            }
          } else {
            const [x, y, z] = at(0, -rad, rel);
            b(
              x,
              y,
              z,
              nz ? 2 * rad : 0.008,
              2 * rad,
              nx ? 2 * rad : 0.008,
              color,
            );
          }
        };
        disc(0.128, 0.004, stone);
        disc(0.109, 0.009, cream);
        for (let i = 0; i < 12; i++) {
          const a = (tau * i) / 12,
            r0 = i % 3 === 0 ? 0.075 : 0.086;
          l(
            ...at(r0 * Math.sin(a), r0 * Math.cos(a), 0.014),
            ...at(0.099 * Math.sin(a), 0.099 * Math.cos(a), 0.014),
            i % 3 === 0 ? 0.012 : 0.007,
            dark,
          );
        }
        l(...at(0, 0, 0.021), ...at(-0.047, 0.044, 0.021), 0.014, umber);
        l(...at(0, 0, 0.023), ...at(0.036, 0.073, 0.023), 0.012, dark);
      }
      break;
    case 5: // Galena: a row of galvanized bins and an elevator leg.
      pad(1.17, 0.91, sand);
      for (const x of [-0.37, 0.02, 0.38]) {
        c(x, 0.065, 0.15, 0.155, 0.18, 0.66, silver, 20, 1);
        c(x, 0.72, 0.15, 0.167, 0.19, 0.18, teal, 20, 0.12);
        for (let i = 0; i < 5; i++)
          c(x, 0.13 + i * 0.12, 0.15, 0.158, 0.183, 0.016, dark, 20, 1);
      }
      r(0.29, 0.065, -0.207, 0.23, 1.27, 0.23, 0.033, cream);
      r(0.29, 1.313, -0.207, 0.28, 0.105, 0.28, 0.032, red);
      l(0.22, 1.15, -0.16, -0.37, 0.88, 0.15, 0.067, silver);
      l(0.22, 1.15, -0.16, 0.02, 0.88, 0.15, 0.067, silver);
      break;
    case 6: // Galena: timber bridge with visible dark openings, rust roof.
      pad(1.34, 0.91, sea);
      r(0, 0.2, 0, 1.31, 0.09, 0.52, 0.03, wood);
      for (const x of [-0.54, 0.54])
        for (const z of [-0.28, 0.28]) {
          b(x, 0.06, z, 0.14, 0.22, 0.14, stone);
          b(x, 0.27, z, 0.085, 0.53, 0.085, wood);
        }
      for (const z of [-0.278, 0.278]) {
        b(0, 0.32, z, 1.12, 0.078, 0.03, red);
        b(0, 0.71, z, 1.15, 0.089, 0.042, wood);
        for (const x of [-0.32, 0, 0.32])
          l(x - 0.16, 0.41, z, x + 0.16, 0.72, z, 0.047, cream);
      }
      gable(0, 0.8, 0, 0.7, 1.27, 0.27, red, true);
      break;
    case 7: // Tulsa: ivory streamlining, blue vertical glass, lit ticket marquee.
      pad(1.19, 0.96);
      r(0, 0.063, -0.04, 1.04, 0.71, 0.7, 0.13, cream);
      for (const x of [-0.41, -0.25, 0, 0.25, 0.41]) {
        const h = 0.3 + (0.42 - Math.abs(x)) * 0.97;
        r(x, 0.55, 0.274, 0.126, h, 0.117, 0.04, x === 0 ? teal : stone);
        r(x, 0.62, 0.337, 0.035, h - 0.081, 0.012, 0.005, silver);
      }
      r(0, 0.372, 0.368, 1.07, 0.11, 0.42, 0.05, red);
      for (let i = 0; i < 9; i++)
        b(-0.4 + i * 0.1, 0.418, 0.591, 0.026, 0.033, 0.016, cream);
      for (const x of [-0.18, 0.18]) window(x, 0.085, 0.318, 0.13, 0.23);
      break;
    case 8: // Tulsa: raised riveted water tank with cross bracing.
      pad(0.91, 0.91);
      for (const x of [-0.31, 0.31])
        for (const z of [-0.28, 0.28]) {
          l(x, 0.063, z, 0.7 * x, 1.02, 0.7 * z, 0.057, umber);
          l(x, 0.16, z, -x * 0.7, 0.98, z * 0.7, 0.035, wood);
        }
      c(0, 0.967, 0, 0.24, 0.24, 0.11, teal, 20, 1.38);
      c(0, 1.08, 0, 0.33, 0.33, 0.3, silver, 24, 1);
      c(0, 1.38, 0, 0.347, 0.347, 0.09, teal, 24, 0.65);
      for (const y of [1.13, 1.32])
        c(0, y, 0, 0.337, 0.337, 0.025, umber, 24, 1);
      break;
    case 9: // Amarillo: chrome railcar diner, striped canopy and exhaust.
      pad(1.34, 0.89, dark);
      r(0, 0.065, 0, 1.17, 0.49, 0.52, 0.15, silver);
      r(0, 0.516, 0, 1.16, 0.145, 0.515, 0.07, cream);
      r(0, 0.196, 0.265, 1.12, 0.086, 0.04, 0.018, red);
      r(0, 0.195, -0.265, 1.12, 0.086, 0.04, 0.018, red);
      for (const x of [-0.385, -0.19, 0, 0.19, 0.385])
        window(x, 0.325, 0.263, 0.112, 0.108);
      r(0.24, 0.52, 0.35, 0.53, 0.071, 0.22, 0.03, teal);
      for (const x of [0.07, 0.24, 0.41])
        b(x, 0.521, 0.44, 0.088, 0.07, 0.036, cream);
      c(0.29, 0.659, -0.11, 0.054, 0.052, 0.19, dark, 14, 1);
      break;
    case 10: // Amarillo: red railside stock barn, silo and painted crossbuck doors.
      pad(1.31, 0.91, sand);
      r(-0.14, 0.062, -0.02, 0.81, 0.56, 0.68, 0.04, red);
      gable(-0.14, 0.61, -0.02, 0.87, 0.73, 0.351, dark);
      b(-0.14, 0.068, 0.331, 0.29, 0.393, 0.043, cream);
      b(-0.14, 0.083, 0.359, 0.241, 0.356, 0.018, wood);
      l(-0.247, 0.102, 0.371, -0.033, 0.416, 0.371, 0.024, cream);
      l(-0.033, 0.102, 0.371, -0.247, 0.416, 0.371, 0.024, cream);
      c(0.422, 0.06, -0.075, 0.174, 0.182, 0.813, silver, 18, 1);
      c(0.422, 0.87, -0.075, 0.184, 0.192, 0.204, red, 18, 0.1);
      for (const y of [0.2, 0.4, 0.6, 0.8])
        c(0.422, y, -0.075, 0.18, 0.188, 0.022, dark, 18, 1);
      break;
    case 11: // Albuquerque: terraced adobe nave, open belfry and round finial.
      pad(1.17, 0.94, sand);
      r(-0.16, 0.065, -0.04, 0.76, 0.53, 0.68, 0.1, sand);
      r(0.335, 0.065, 0.065, 0.27, 0.88, 0.41, 0.052, cream);
      r(-0.15, 0.559, -0.04, 0.79, 0.1, 0.72, 0.05, stone);
      for (const x of [0.223, 0.447])
        for (const z of [-0.063, 0.204])
          r(x, 0.91, z, 0.065, 0.281, 0.075, 0.018, sand);
      r(0.335, 1.178, 0.065, 0.35, 0.091, 0.42, 0.035, cream);
      c(0.335, 1.267, 0.065, 0.167, 0.19, 0.2, red, 12, 0);
      c(0.335, 0.957, 0.065, 0.062, 0.075, 0.126, umber, 12, 0.64);
      b(-0.16, 0.068, 0.306, 0.17, 0.27, 0.033, teal);
      c(-0.16, 0.326, 0.322, 0.087, 0.023, 0.078, teal, 12, 0.2);
      break;
    case 12: // Albuquerque: eroded terrace with a narrow rail and striped cloth.
      pad(1.28, 0.88, umber);
      for (let i = 0; i < 4; i++) {
        r(
          -0.1,
          0.066 + i * 0.15,
          -0.065,
          1.16 - i * 0.17,
          0.158,
          0.73 - i * 0.12,
          0.073,
          [stone, red, sand, red][i]!,
        );
        r(
          0.44,
          0.071 + i * 0.106,
          0.19 - i * 0.063,
          0.25,
          0.115,
          0.36,
          0.055,
          stone,
        );
      }
      for (const x of [-0.34, 0.02, 0.27])
        b(x, 0.668, 0.122, 0.036, 0.24, 0.036, wood);
      l(-0.34, 0.881, 0.122, 0.27, 0.881, 0.122, 0.04, cream);
      for (const x of [-0.19, 0.12])
        b(x, 0.65, -0.12, 0.049, 0.33, 0.049, umber);
      r(-0.035, 0.962, -0.12, 0.48, 0.063, 0.29, 0.028, teal);
      break;
    case 13: {
      // Flagstaff: tapered fieldstone shaft with an octagonal fire watchroom.
      pad(1.09, 0.98, stone);
      const cx = -0.085,
        cz = -0.075,
        fieldstone = "#958572",
        mortar = "#6e6457",
        roofPaint = "#695342";
      c(cx, 0.064, cz, 0.29, 0.27, 0.78, fieldstone, 8, 0.72);
      // Broken stone courses, not the Tulsa water tower's open braced legs.
      for (const [y, radius, color] of [
        [0.08, 0.297, mortar],
        [0.26, 0.277, stone],
        [0.462, 0.256, mortar],
        [0.657, 0.234, stone],
      ] as const)
        c(cx, y, cz, radius, radius * 0.93, 0.025, color, 8, 0.985);
      c(cx, 0.837, cz, 0.219, 0.219, 0.085, wood, 8, 1.42);
      c(cx, 0.915, cz, 0.32, 0.31, 0.085, mortar, 8, 1);
      c(cx, 0.993, cz, 0.274, 0.266, 0.25, glass, 8, 1);
      // Dark posts break the all-direction glass; bronze eaves shade the casements.
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8,
          x = cx + 0.274 * Math.cos(a),
          z = cz + 0.266 * Math.sin(a);
        b(x, 0.995, z, 0.025, 0.268, 0.025, dark);
      }
      c(cx, 1.222, cz, 0.355, 0.338, 0.061, wood, 8, 1);
      c(cx, 1.282, cz, 0.352, 0.333, 0.243, roofPaint, 8, 0.13);
      b(cx, 1.512, cz, 0.035, 0.06, 0.035, silver);
      r(cx, 0.075, 0.193, 0.153, 0.255, 0.041, 0.022, umber);
      for (let i = 0; i < 3; i++)
        r(
          cx,
          0.066,
          0.375 - i * 0.065,
          0.23,
          0.036 + i * 0.026,
          0.14,
          0.019,
          stone,
        );
      // A tiny communications mast sits clear of the balcony and roof.
      const mastX = 0.33,
        mastZ = -0.285;
      b(mastX, 0.064, mastZ, 0.135, 0.083, 0.135, mortar);
      l(mastX, 0.145, mastZ, mastX, 1.2, mastZ, 0.025, silver);
      l(
        mastX - 0.082,
        1.036,
        mastZ,
        mastX + 0.083,
        1.036,
        mastZ,
        0.019,
        silver,
      );
      break;
    }
    case 14: // Flagstaff: layered sandstone framing a real see-through opening.
      pad(1.28, 0.9, sand);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          const x = s * (0.47 - i * 0.035);
          r(
            x,
            0.061 + i * 0.174,
            0.005 + (i % 2) * 0.042,
            0.36 - i * 0.021,
            0.194,
            0.58 - i * 0.054,
            0.068,
            [red, stone, red, sand, red, sand][i]!,
          );
        }
      }
      r(0, 1.076, 0.033, 0.73, 0.21, 0.36, 0.092, red);
      r(0.006, 1.248, 0.002, 0.57, 0.124, 0.3, 0.057, stone);
      for (const x of [-0.515, 0.511])
        r(x, 0.062, 0.318, 0.19, 0.123, 0.16, 0.042, umber);
      break;
    case 15: // Santa Monica: open boardwalk wheel rather than a solid plaque.
      pad(1.29, 0.87, wood);
      for (let i = 0; i < 11; i++)
        b(-0.6 + i * 0.12, 0.067, 0, 0.112, 0.027, 0.82, i % 2 ? stone : cream);
      const y = 0.865,
        radius = 0.545,
        z = 0.065;
      // Inboard and outboard A-frames flank the entire wheel, instead of running through the gondolas.
      for (const bracketZ of [-0.17, 0.32]) {
        for (const x of [-0.365, 0.365])
          l(x, 0.09, bracketZ, 0, y, bracketZ, 0.047, teal);
        l(-0.278, 0.27, bracketZ, 0.278, 0.27, bracketZ, 0.033, teal);
      }
      l(0, y, -0.199, 0, y, 0.351, 0.079, silver);
      for (let i = 0; i < 24; i++) {
        const a = (tau * i) / 24,
          d = (tau * (i + 1)) / 24;
        const x = radius * Math.cos(a),
          h = y + radius * Math.sin(a),
          nx = radius * Math.cos(d),
          nh = y + radius * Math.sin(d);
        for (const rimZ of [z - 0.053, z + 0.053])
          l(x, h, rimZ, nx, nh, rimZ, 0.026, red);
        if (i % 3 !== 0) continue;
        l(0, y, z - 0.052, x, h, z - 0.052, 0.021, cream);
        l(x, h, z - 0.061, x, h, z + 0.075, 0.023, silver);
        l(x, h, z + 0.066, x, h - 0.074, z + 0.066, 0.019, dark);
        r(
          x,
          h - 0.166,
          z + 0.041,
          0.127,
          0.098,
          0.117,
          0.02,
          i % 2 ? teal : cream,
        );
      }
      for (const bracketZ of [-0.194, 0.35])
        r(0, y - 0.051, bracketZ, 0.103, 0.103, 0.035, 0.018, red);
      break;
    case 16: {
      // Santa Monica: low marine lookout with a cantilevered shed roof and access ramp.
      pad(1.12, 0.93, sand);
      const marine = "#33a0a0",
        coastalWhite = "#fff1c9",
        surfBlue = "#426c7e",
        rescueRed = "#cc5843",
        u = -0.12;
      // Short concrete feet instead of tall braced lookout legs.
      for (const x of [u - 0.237, u + 0.237])
        for (const z of [-0.251, 0.095])
          r(x, 0.065, z, 0.082, 0.197, 0.123, 0.019, cream);
      r(u, 0.258, -0.074, 0.67, 0.055, 0.56, 0.04, wood);
      r(u, 0.306, -0.082, 0.55, 0.228, 0.45, 0.061, marine);
      // Wide forward glazed panel and slim lookout panes that wrap the sides.
      r(u, 0.526, -0.089, 0.549, 0.227, 0.475, 0.062, surfBlue);
      r(u, 0.523, 0.163, 0.482, 0.222, 0.066, 0.032, glass);
      for (const x of [u - 0.171, u, u + 0.171]) {
        b(x, 0.52, 0.196, 0.018, 0.239, 0.019, coastalWhite);
        const pane = Math.abs(x - u) < 0.05 ? "#80a3a4" : "#5f9299";
        b(x + 0.044, 0.562, 0.197, 0.075, 0.145, 0.019, pane);
      }
      for (const x of [u - 0.282, u + 0.282]) {
        r(x, 0.551, -0.012, 0.029, 0.157, 0.239, 0.012, glass);
        b(x, 0.549, -0.086, 0.034, 0.169, 0.016, coastalWhite);
      }
      // An unbroken one-way slope, higher above the water-facing windows.
      const frontL: Point = [u - 0.346, 0.944, 0.257],
        frontR: Point = [u + 0.36, 0.944, 0.257],
        backL: Point = [u - 0.346, 0.758, -0.374],
        backR: Point = [u + 0.36, 0.758, -0.374];
      if (m.face) {
        const frontB: Point = [u - 0.287, 0.74, 0.195],
          frontC: Point = [u + 0.287, 0.74, 0.195],
          backB: Point = [u - 0.287, 0.737, -0.327],
          backC: Point = [u + 0.287, 0.737, -0.327];
        m.face(frontL, frontR, backR, coastalWhite);
        m.face(frontL, backR, backL, coastalWhite);
        m.face(frontB, frontC, frontR, marine);
        m.face(frontB, frontR, frontL, marine);
        m.face(frontB, frontL, backL, marine);
        m.face(frontB, backL, backB, marine);
        m.face(frontC, backR, frontR, marine);
        m.face(frontC, backC, backR, marine);
      } else {
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          r(
            u,
            0.738 + t * 0.182,
            -0.34 + t * 0.594,
            0.7,
            0.025,
            0.081,
            0.011,
            coastalWhite,
          );
        }
      }
      l(...frontL, ...frontR, 0.031, rescueRed);
      l(...frontL, ...backL, 0.027, coastalWhite);
      l(...frontR, ...backR, 0.027, coastalWhite);
      l(...backL, ...backR, 0.026, coastalWhite);
      // A long side gangway slopes up to the veranda, with no stair run.
      r(u, 0.258, 0.245, 0.32, 0.048, 0.168, 0.027, wood);
      const ramp = (t: number, edge: number, raise = 0): Point => [
        0.477 - 0.575 * t,
        0.085 + 0.223 * t + raise,
        0.335 - 0.059 * t + edge,
      ];
      if (m.face) {
        m.face(ramp(0, -0.075), ramp(1, -0.075), ramp(1, 0.075), wood);
        m.face(ramp(0, -0.075), ramp(1, 0.075), ramp(0, 0.075), wood);
        m.face(ramp(0, 0.075, -0.022), ramp(0, 0.075), ramp(1, 0.075), umber);
        m.face(
          ramp(0, 0.075, -0.022),
          ramp(1, 0.075),
          ramp(1, 0.075, -0.022),
          umber,
        );
      } else {
        l(...ramp(0, 0), ...ramp(1, 0), 0.15, wood);
      }
      for (const edge of [-0.074, 0.074]) {
        l(
          ...ramp(0, edge, 0.102),
          ...ramp(1, edge, 0.102),
          0.018,
          coastalWhite,
        );
        for (const t of [0, 0.47, 1])
          l(...ramp(t, edge), ...ramp(t, edge, 0.104), 0.02, coastalWhite);
      }
      const flagX = u + 0.347,
        flagZ = -0.135;
      l(flagX, 0.307, flagZ, flagX, 1.097, flagZ, 0.021, silver);
      if (m.face) {
        m.face(
          [flagX, 1.081, flagZ],
          [flagX, 0.995, flagZ],
          [flagX + 0.144, 1.044, flagZ],
          rescueRed,
        );
        m.face(
          [flagX, 1.081, flagZ],
          [flagX + 0.144, 1.044, flagZ],
          [flagX, 0.995, flagZ],
          rescueRed,
        );
      } else {
        b(flagX + 0.064, 1.003, flagZ, 0.129, 0.079, 0.014, rescueRed);
      }
      break;
    }
  }
}
