/** Physical browser-map plate and its projected public-domain relief, in source coordinates. */
export const UV_BOARD = { halfX: 116, halfZ: 100, y: 0.33 } as const;
export const DRAW_BOARD = {
  halfX: UV_BOARD.halfX + 1,
  halfZ: UV_BOARD.halfZ + 1,
} as const;
export const RELIEF_URL = "/experiments/route/continental-relief.fdmap?v=2";
export const SURFACE_URL = "/experiments/route/continental-surface.webp?v=2";
const nativePrecision = 300;
const neighborPrecision = 250;
type Triplet = [number, number, number];

export function decodeContinentalTerrain(buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  let start = 0;
  const read = (magic: number, precision: number) => {
    if (start + 12 > buffer.byteLength || view.getUint32(start) !== magic)
      throw new Error("Field Drive terrain format");
    const n = view.getUint32(start + 4, true);
    const indices = view.getUint32(start + 8, true);
    const end = start + 12 + n * 4 + indices * 2;
    if (
      n < 3 ||
      n > 65535 ||
      indices < 3 ||
      indices % 3 ||
      end > buffer.byteLength
    )
      throw new Error("Field Drive terrain incomplete");
    const xy = new Int16Array(buffer, start + 12, n * 2);
    const order = new Uint16Array(buffer, start + 12 + n * 4, indices);
    if (order.some((i) => i >= n)) throw new Error("Field Drive terrain index");
    start = end;
    return { xy, order, precision };
  };
  const states = read(0x46444d32, nativePrecision);
  // A pair of uint16/Int16 streams is naturally aligned; indices may leave a 2-byte alignment.
  const neighbors = read(0x46444f31, neighborPrecision);
  if (start !== buffer.byteLength)
    throw new Error("Field Drive terrain trailing data");
  return { states, neighbors };
}

export function terrainPoints(
  mesh: { xy: Int16Array; precision: number },
  height: (x: number, z: number) => number,
): Triplet[] {
  const vertices: Triplet[] = [];
  for (let i = 0; i < mesh.xy.length; i += 2) {
    const x = mesh.xy[i]! / mesh.precision,
      z = mesh.xy[i + 1]! / mesh.precision;
    vertices.push([x, height(x, z), z]);
  }
  return vertices;
}

/** Exaggerated peripheral folds, intentionally not a geographic elevation claim. */
export function outerElevation(x: number, z: number) {
  const away = Math.max(
    0,
    Math.min(
      1,
      (Math.abs(z + 3) - 17) / 12,
      (Math.abs(x) + Math.abs(z) - 18) / 20,
    ),
  );
  const g = (t: number) => Math.exp(-(t * t));
  const rockies = 3.8 * g((x + 33 - (z + 23) * 0.4) / 11) * g((z + 40) / 25);
  const pacific = 1.9 * g((x + 61 - (z + 37) * 0.44) / 14) * g((z + 34) / 42);
  const mexico = 3.1 * g((x + 18 - (z - 24) * 0.28) / 12) * g((z - 37) / 22);
  const coastal = 1.27 * g((x - 47 + (z + 30) * 0.34) / 18) * g((z + 34) / 27);
  const arctic = 1.38 * g((x - 9) / 66) * g((z + 80) / 15);
  const ridges =
    0.53 +
    0.22 * Math.sin(x * 0.64 - z * 0.35) +
    0.17 * Math.sin(x * 1.06 + z * 1.04) +
    0.1 * Math.cos(z * 1.88 + x * 0.41);
  return (
    0.56 +
    away * (ridges * (rockies + pacific + mexico + coastal + arctic) + 0.1)
  );
}
