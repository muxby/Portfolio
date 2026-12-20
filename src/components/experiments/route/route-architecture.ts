/** Original, non-repeated building silhouettes for the Field Drive state dioramas. */
type P = [number, number, number];
type XZ = [number, number];
export type ArchitectureBuilder = {
  ground(x: number, z: number): number;
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    paint: string,
  ): void;
  bevel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    paint: string,
  ): void;
  column(
    x: number,
    y: number,
    z: number,
    rx: number,
    rz: number,
    h: number,
    paint: string,
    facets?: number,
    top?: number,
  ): void;
  face(a: P, b: P, c: P, paint: string): void;
};
const gold = "c7a76d",
  cream = "dfc9a2",
  stone = "b8a18b",
  moss = "648981",
  ink = "485656",
  brick = "9b573f",
  glazed = "5a8387";
const xy = {
  // 5 × 7 single-stroke signage, sculpted as gold flex tubing
  G: [
    [4, 1, 1, 1],
    [1, 1, 0, 2],
    [0, 2, 0, 6],
    [0, 6, 1, 7],
    [1, 7, 4, 7],
    [4, 7, 4, 4],
    [4, 4, 2, 4],
  ],
  A: [
    [0, 7, 2, 1],
    [2, 1, 4, 7],
    [1, 5, 3, 5],
  ],
  S: [
    [4, 1, 0, 1],
    [0, 1, 0, 4],
    [0, 4, 4, 4],
    [4, 4, 4, 7],
    [4, 7, 0, 7],
  ],
  M: [
    [0, 7, 0, 1],
    [0, 1, 2, 4],
    [2, 4, 4, 1],
    [4, 1, 4, 7],
  ],
  O: [
    [1, 1, 3, 1],
    [3, 1, 4, 2],
    [4, 2, 4, 6],
    [4, 6, 3, 7],
    [3, 7, 1, 7],
    [1, 7, 0, 6],
    [0, 6, 0, 2],
    [0, 2, 1, 1],
  ],
  T: [
    [0, 1, 4, 1],
    [2, 1, 2, 7],
  ],
  E: [
    [4, 1, 0, 1],
    [0, 1, 0, 7],
    [0, 7, 4, 7],
    [0, 4, 3, 4],
  ],
  L: [
    [0, 1, 0, 7],
    [0, 7, 4, 7],
  ],
} as const;
function panel(m: ArchitectureBuilder, p: P[], co: string) {
  for (let i = 1; i < p.length - 1; i++) m.face(p[0]!, p[i]!, p[i + 1]!, co);
}
function prism(
  m: ArchitectureBuilder,
  p: XZ[],
  y: number,
  top: number,
  co: string,
  roof = co,
) {
  const base = (v: XZ): P => [v[0], y, v[1]],
    cap = (v: XZ): P => [v[0], top, v[1]];
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!,
      b = p[(i + 1) % p.length]!;
    m.face(base(a), base(b), cap(b), co);
    m.face(base(a), cap(b), cap(a), co);
  }
  panel(m, p.map(cap), roof);
}
function quad(m: ArchitectureBuilder, a: P, b: P, c: P, d: P, color: string) {
  m.face(a, b, c, color);
  m.face(a, c, d, color);
}
function verticalPlaque(
  m: ArchitectureBuilder,
  p: XZ[],
  z: number,
  depth: number,
  paint: string,
  edge: string,
) {
  const front = (q: XZ): P => [q[0], q[1], z + depth],
    rear = (q: XZ): P => [q[0], q[1], z];
  panel(m, p.map(front), paint);
  panel(m, p.map(rear).reverse(), paint);
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!,
      b = p[(i + 1) % p.length]!;
    quad(m, rear(a), rear(b), front(b), front(a), edge);
  }
}
function signLetters(
  m: ArchitectureBuilder,
  text: string,
  x: number,
  y: number,
  z: number,
  size: number,
  paint: string,
  front = 1,
) {
  const w = (text.length * 5.5 - 1.5) * size;
  Array.from(text).forEach((letter, i) => {
    for (const [ax, ay, bx, by] of xy[letter as keyof typeof xy] ?? []) {
      const [a, b, c, d] = [
        x + front * (-w * 0.5 + (i * 5.5 + ax) * size),
        y + (4 - ay) * size,
        x + front * (-w * 0.5 + (i * 5.5 + bx) * size),
        y + (4 - by) * size,
      ];
      const len = Math.hypot(c - a, d - b) || 1,
        f = size * 0.32;
      const dx = ((b - d) / len) * f,
        dy = ((c - a) / len) * f;
      quad(
        m,
        [a + dx, b + dy, z],
        [c + dx, d + dy, z],
        [c - dx, d - dy, z],
        [a - dx, b - dy, z],
        paint,
      );
    }
  });
}
function hipped(
  m: ArchitectureBuilder,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  coat: string,
) {
  const a: P = [x - w / 2, y, z - d / 2],
    b: P = [x + w / 2, y, z - d / 2],
    c: P = [x + w / 2, y, z + d / 2],
    f: P = [x - w / 2, y, z + d / 2];
  const u: P = [x - w * 0.24, y + h, z],
    v: P = [x + w * 0.24, y + h, z];
  quad(m, a, u, v, b, coat);
  quad(m, f, c, v, u, coat);
  m.face(a, f, u, coat);
  m.face(b, v, c, coat);
}
function leafRoof(
  m: ArchitectureBuilder,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  coat: string,
) {
  // Continuous asymmetrical gable shells and end panels, never stacked steps.
  const a: P = [x - w / 2, y, z - d / 2],
    b: P = [x + w / 2, y, z - d / 2],
    c: P = [x + w / 2, y, z + d / 2],
    f: P = [x - w / 2, y, z + d / 2];
  const u: P = [x - w * 0.13, y + h, z - d / 2],
    v: P = [x - w * 0.13, y + h, z + d / 2];
  quad(m, a, f, v, u, coat);
  quad(m, u, v, c, b, coat);
  m.face(a, u, b, coat);
  m.face(f, c, v, coat);
}
function frontWindow(
  m: ArchitectureBuilder,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  frame: string,
  glass = glazed,
) {
  m.box(x, y, z, w + 0.03, h + 0.025, 0.035, frame);
  m.box(x, y + 0.012, z + 0.024, w, h, 0.018, glass);
  m.box(x, y + 0.017, z + 0.036, 0.013, h - 0.005, 0.013, frame);
}
function sideWindow(
  m: ArchitectureBuilder,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  frame: string,
  glass = glazed,
) {
  m.box(x, y, z, 0.031, h + 0.025, w + 0.03, frame);
  m.box(x + 0.02, y + 0.012, z, 0.018, h, w, glass);
  m.box(x + 0.031, y + 0.017, z, 0.012, h - 0.005, 0.013, frame);
}
export function buildChicago(m: ArchitectureBuilder) {
  const { box: b, bevel: r, column: c, ground: g } = m;
  // Six one-off buildings along two offset blocks: concave glass, Art Deco stone,
  // a wedge, a civic pavilion, a sawtooth warehouse, and a low roof terrace.
  const main = g(-0.89, -0.45);
  r(-0.89, main, -0.45, 0.49, 1.51, 0.47, 0.045, "cec2a5");
  r(-0.89, main + 1.46, -0.45, 0.42, 0.51, 0.41, 0.036, "e1d0ad");
  r(-0.89, main + 1.95, -0.45, 0.3, 0.28, 0.31, 0.033, "eee0b9");
  r(-0.89, main + 2.22, -0.45, 0.2, 0.17, 0.23, 0.031, stone);
  c(-0.89, main + 2.36, -0.45, 0.027, 0.027, 0.25, gold, 10, 0.18);
  for (const x of [-1.045, -0.89, -0.735]) {
    for (const z of [-0.692, -0.207])
      b(x, main + 0.22, z, 0.037, 1.22, 0.023, ink);
    for (const z of [-0.714, -0.184])
      b(x, main + 0.2, z, 0.012, 1.27, 0.012, cream);
  }
  for (const z of [-0.59, -0.45, -0.32])
    for (const x of [-1.139, -0.636])
      b(x, main + 0.22, z, 0.023, 1.23, 0.035, glazed);
  // Column-bearing offset cuboid silhouette with dark independent setback bands.
  const high = g(-0.2, -0.46);
  const slab = (y: number, w: number, d: number, ht: number, off = 0) =>
    r(-0.2 + off, high + y, -0.46, w, ht, d, w * 0.13, "587879");
  slab(0, 0.54, 0.61, 1.44);
  slab(1.44, 0.47, 0.53, 0.62, -0.032);
  slab(2.06, 0.34, 0.43, 0.34, -0.071);
  r(-0.26, high + 2.382, -0.46, 0.36, 0.072, 0.44, 0.033, "a8b8a7");
  c(-0.31, high + 2.45, -0.43, 0.022, 0.022, 0.21, "a9ab9a", 8, 0.2);
  for (let k = 1; k < 10; k++) {
    const y = 0.16 + k * 0.153,
      w = y < 1.45 ? 0.52 : 0.448,
      x = y < 1.45 ? -0.2 : -0.232;
    b(
      x,
      high + y,
      -0.46 + (y < 1.45 ? 0.308 : 0.268),
      w,
      0.033,
      0.015,
      "a1aea1",
    );
    b(
      x + w / 2,
      high + y,
      -0.46,
      0.019,
      0.032,
      y < 1.45 ? 0.58 : 0.51,
      "839b90",
    );
  }
  for (const x of [-0.39, -0.25, -0.1, 0.034])
    b(x, high + 0.12, -0.147, 0.017, 1.29, 0.022, "c0c4ab");
  for (let k = 1; k < 9; k++) {
    const yy = high + 0.18 + k * 0.153;
    if (yy < high + 1.44) b(-0.201, yy, -0.762, 0.499, 0.026, 0.012, "82978f");
    b(-0.479, yy, -0.46, 0.026, 0.028, 0.581, "82978f");
  }
  // Hand-authored triangular masonry flatiron, not a recolor of either tower.
  const wedge = g(0.53, -0.43),
    p: XZ[] = [
      [0.23, -0.72],
      [0.85, -0.72],
      [0.91, -0.393],
      [0.56, -0.065],
      [0.235, -0.27],
    ];
  prism(m, p, wedge, wedge + 1.27, "b27354", "b79570");
  prism(
    m,
    p.map(([x, z]) => [0.55 + (x - 0.55) * 1.035, -0.4 + (z + 0.4) * 1.035]),
    wedge + 1.252,
    wedge + 1.319,
    "d9b785",
  );
  for (let f = 0; f < 5; f++)
    for (const j of [0, 1]) {
      const fac = 0.25 + j * 0.5;
      for (const [a, d] of [
        [p[2]!, p[3]!],
        [p[3]!, p[4]!],
      ] as const) {
        const x = a[0] + (d[0] - a[0]) * fac,
          z = a[1] + (d[1] - a[1]) * fac;
        b(x, wedge + 0.19 + f * 0.19, z + 0.022, 0.055, 0.104, 0.055, ink);
      }
    }
  // Squat municipal library with steps, portico and an imperial copper roof.
  const lib = g(-0.04, 0.42);
  b(-0.062, lib, 0.4, 0.57, 0.64, 0.48, stone);
  hipped(m, -0.062, lib + 0.62, 0.402, 0.63, 0.53, 0.24, moss);
  for (const x of [-0.23, -0.06, 0.11])
    c(x, lib + 0.03, 0.694, 0.024, 0.024, 0.53, cream, 8, 0.85);
  b(-0.06, lib + 0.54, 0.666, 0.55, 0.083, 0.19, cream);
  for (let i = 0; i < 3; i++)
    b(-0.06, lib + 0.04 * i, 0.773 - 0.034 * i, 0.5, 0.04, 0.158, stone);
  frontWindow(m, -0.065, lib + 0.07, 0.65, 0.18, 0.34, cream, ink);
  // Low red railway freight shed, raised dual sawtooth shell and track-facing strip.
  const depot = g(-0.87, 0.34);
  b(-0.86, depot, 0.34, 0.53, 0.39, 0.58, brick);
  for (const z of [0.18, 0.47]) {
    leafRoof(m, -0.862, depot + 0.39, z, 0.57, 0.3, 0.18, "737d79");
    frontWindow(m, -0.862, depot + 0.27, z + 0.161, 0.31, 0.074, stone, ink);
  }
  // Broad wedge corner diner separate from the flatiron and from Amarillo's railcar.
  const cafe = g(0.64, 0.41);
  prism(
    m,
    [
      [0.36, 0.17],
      [0.87, 0.17],
      [1.0, 0.3],
      [0.91, 0.68],
      [0.42, 0.71],
      [0.32, 0.52],
    ],
    cafe,
    cafe + 0.46,
    "b29773",
    "d8c297",
  );
  leafRoof(m, 0.652, cafe + 0.432, 0.44, 0.677, 0.52, 0.14, "8d664b");
  frontWindow(m, 0.65, cafe + 0.1, 0.699, 0.3, 0.186, cream, glazed);
}
export function buildStLouis(m: ArchitectureBuilder) {
  const { box: b, bevel: r, column: c, ground: g } = m;
  // Two low buildings facing the Arch. A historic riverfront composition, not another skyline.
  const dep = g(0.39, -0.48);
  b(0.4, dep, -0.48, 1.19, 0.47, 0.52, "9d5c44");
  b(0.4, dep + 0.035, -0.48, 1.2, 0.065, 0.56, "bd9c79");
  b(0.4, dep + 0.445, -0.48, 1.21, 0.06, 0.56, "c09171");
  leafRoof(m, 0.39, dep + 0.5, -0.47, 1.25, 0.59, 0.218, "654d42");
  b(0.4, dep + 0.52, -0.21, 1.182, 0.06, 0.061, "aa7356");
  // Distinct stepped masonry gable against the roof.
  for (let i = 0; i < 4; i++) {
    const w = 0.4 - i * 0.07,
      y = dep + 0.48 + i * 0.058;
    b(0.14, y, -0.192, w, 0.059, 0.116, i % 2 ? brick : "ae6c51");
    b(0.14, y + 0.052, -0.128, w + 0.018, 0.022, 0.023, cream);
  }
  for (const x of [0.12, 0.58, 0.87])
    frontWindow(
      m,
      x,
      dep + 0.164,
      -0.204,
      x === 0.12 ? 0.15 : 0.105,
      0.18,
      cream,
      ink,
    );
  // A separate harbor hall has a roof lantern and a deep dock-side overhang.
  const hall = g(0.66, 0.33);
  r(0.68, hall, 0.28, 0.71, 0.43, 0.48, 0.082, "cfa27d");
  hipped(m, 0.68, hall + 0.42, 0.29, 0.77, 0.53, 0.15, moss);
  b(0.68, hall + 0.5, 0.27, 0.325, 0.135, 0.159, glazed);
  b(0.68, hall + 0.628, 0.27, 0.41, 0.056, 0.23, cream);
  b(0.68, hall + 0.344, 0.556, 0.67, 0.059, 0.27, gold);
  for (const x of [0.41, 0.65, 0.89])
    c(x, hall + 0.04, 0.649, 0.022, 0.022, 0.318, ink, 6, 0.85);
  b(0.68, hall + 0.033, 0.566, 0.68, 0.039, 0.44, "b09979");
  // Stone levee with real sloping checkerboard steps facing the landmark.
  for (let i = 0; i < 5; i++)
    b(
      0.61,
      hall + 0.015 * (4 - i),
      0.652 + i * 0.035,
      0.65,
      0.052,
      0.053,
      i % 2 ? cream : stone,
    );
}
export function buildTulsaMarket(m: ArchitectureBuilder) {
  const { box: b, bevel: r, ground: g } = m;
  const y = g(0, 0);
  r(0, y, -0.06, 1.96, 0.59, 1.15, 0.075, "c3a779");
  r(0, y + 0.03, -0.06, 1.99, 0.075, 1.18, 0.075, "b28561");
  r(0, y + 0.561, -0.052, 2.02, 0.1, 1.194, 0.06, "bb9571");
  // A three-terrace roof and clerestory turn the silhouette from horizontal stucco into a Deco exchange.
  r(0, y + 0.641, -0.14, 1.23, 0.17, 0.91, 0.043, "a06c55");
  r(0, y + 0.781, -0.14, 0.87, 0.22, 0.65, 0.039, cream);
  r(0, y + 0.985, -0.14, 0.66, 0.112, 0.52, 0.034, "cf9e70");
  leafRoof(m, 0, y + 1.096, -0.14, 0.64, 0.49, 0.13, "94735b");
  for (let i = 0; i < 5; i++) {
    const x = -0.312 + i * 0.156;
    b(x, y + 0.817, 0.2, 0.072, 0.155, 0.045, ink);
    b(x + 0.045, y + 0.8, 0.236, 0.016, 0.194, 0.025, stone);
  }
  for (const x of [-0.86, -0.59, -0.27, 0.27, 0.59, 0.86]) {
    r(x, y + 0.042, 0.533, 0.068, 0.553, 0.081, 0.02, cream);
    b(x, y + 0.12, 0.585, 0.027, 0.268, 0.029, gold);
  }
  for (const x of [-0.675, 0.675])
    frontWindow(m, x, y + 0.185, 0.524, 0.26, 0.24, stone, glazed);
  b(0, y + 0.05, 0.526, 0.37, 0.39, 0.042, ink);
  b(0, y + 0.052, 0.6, 0.424, 0.068, 0.19, stone);
  // Shallow scalloped metal entrance hood instead of three identical canvas awnings.
  r(0, y + 0.409, 0.592, 0.76, 0.108, 0.324, 0.057, "995647");
  for (let j = 0; j < 7; j++)
    b(-0.287 + j * 0.095, y + 0.433, 0.756, 0.026, 0.03, 0.016, "e4c182");
}
export function buildGasSign(m: ArchitectureBuilder) {
  const { column: c, bevel: r, ground: g } = m;
  const x = 1.19,
    z = 0.12,
    y = g(x, z);
  c(x, y, z, 0.058, 0.058, 1.46, "746654", 10, 1);
  r(x, y + 1.37, z, 0.66, 0.076, 0.214, 0.039, cream);
  const oval = (rx: number, ry: number) =>
    Array.from({ length: 24 }, (_, i): XZ => {
      const a = (i * Math.PI) / 12;
      return [x + rx * Math.cos(a), y + 1.57 + ry * Math.sin(a)];
    });
  verticalPlaque(m, oval(0.364, 0.207), z - 0.04, 0.121, "a84e3a", "785044");
  verticalPlaque(m, oval(0.291, 0.154), z + 0.084, 0.005, "f0d093", "af8051");
  signLetters(m, "GAS", x, y + 1.57, z + 0.094, 0.033, "764330");
  verticalPlaque(m, oval(0.291, 0.154), z - 0.046, 0.005, "f0d093", "af8051");
  signLetters(m, "GAS", x, y + 1.57, z - 0.049, 0.033, "764330", -1);
}
export function buildMotorLodge(m: ArchitectureBuilder) {
  const { box: b, bevel: r, column: c, ground: g } = m;
  const y = g(0, 0);
  // A true U-court: the northern office links two long side wings without filling the center.
  const drawWing = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    finish: string,
  ) => {
    r(x, y, z, w, h, d, 0.065, finish);
    r(x, y + h - 0.033, z, w + 0.037, 0.079, d + 0.041, 0.066, "b69167");
  };
  drawWing(-0.07, -0.42, 2.1, 0.79, 0.64, "b77b5c");
  drawWing(-0.85, 0.298, 0.56, 0.86, 0.47, "c99a71");
  drawWing(0.832, 0.391, 0.54, 1.1, 0.52, "bd8d6a");
  // Slender butterfly roof over check-in, distinct from both the filling canopy and exchange hall.
  const x = -0.07,
    z = -0.04;
  r(x, y + 0.62, z, 0.66, 0.055, 0.35, 0.057, "9f684b");
  quad(
    m,
    [x - 0.35, y + 0.69, z - 0.21],
    [x, y + 0.627, z - 0.21],
    [x, y + 0.627, z + 0.22],
    [x - 0.35, y + 0.69, z + 0.22],
    "8d634f",
  );
  quad(
    m,
    [x, y + 0.627, z - 0.21],
    [x + 0.35, y + 0.729, z - 0.21],
    [x + 0.35, y + 0.729, z + 0.22],
    [x, y + 0.627, z + 0.22],
    "9d785a",
  );
  frontWindow(m, -0.07, y + 0.12, 0.023, 0.34, 0.328, cream, ink);
  for (const z of [0.11, 0.34, 0.56])
    sideWindow(m, -0.551, y + 0.12, z, 0.137, 0.244, cream);
  for (const z of [0.04, 0.27, 0.54, 0.77])
    sideWindow(m, 1.11, y + 0.114, z, 0.14, 0.24, cream, ink);
  for (let i = 0; i < 5; i++)
    b(
      -0.38 + i * 0.176,
      y + 0.028,
      0.526,
      0.152,
      0.019,
      0.4,
      i % 2 ? "b08d69" : "c09b76",
    );
  // A taller lightning-arrow lodgings sign, text is formed from individual gilded strokes.
  const sx = -0.94,
    sz = 0.65,
    sy = g(sx, sz);
  c(sx, sy, sz, 0.053, 0.053, 1.51, "78604e", 12, 0.94);
  const arrow: XZ[] = [
    [-0.345, -0.166],
    [0.17, -0.166],
    [0.125, -0.259],
    [0.422, -0.013],
    [0.16, 0.233],
    [0.178, 0.144],
    [-0.345, 0.144],
  ];
  // The concave tail is two convex panels that share one straight edge.
  const body = arrow.slice(0, 2).concat([arrow[5]!, arrow[6]!]);
  const head = arrow.slice(1, 6);
  for (const p of [body, head])
    verticalPlaque(
      m,
      p.map(([dx, dy]) => [sx + dx, sy + 1.49 + dy]),
      sz - 0.06,
      0.117,
      "a65147",
      "674644",
    );
  signLetters(m, "MOTEL", sx - 0.081, sy + 1.486, sz + 0.065, 0.0183, "ffe2a4");
  signLetters(
    m,
    "MOTEL",
    sx - 0.081,
    sy + 1.486,
    sz - 0.064,
    0.0183,
    "ffe2a4",
    -1,
  );
}
