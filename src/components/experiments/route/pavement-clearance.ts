/** Terrain and pavement share XZ, while heights differ by the grade clearance. */
export type Point3 = [number, number, number];
export type Triangle = [Point3, Point3, Point3];
const EPS = 1e-8;
const cross = (ax: number, az: number, bx: number, bz: number) =>
  ax * bz - az * bx;

/** Exact non-negative vertical lift to keep a pavement face above one overlapping terrain face. */
export function overlapLift(
  road: Triangle,
  terrain: Triangle,
  clearance = 0.01,
) {
  const [a, b, c] = terrain;
  const ux = b[0] - a[0],
    uz = b[2] - a[2],
    vx = c[0] - a[0],
    vz = c[2] - a[2],
    det = cross(ux, uz, vx, vz);
  if (
    Math.abs(det) < EPS ||
    Math.max(a[1], b[1], c[1]) + clearance <=
      Math.min(road[0][1], road[1][1], road[2][1])
  )
    return 0;
  // Clip against the exact terrain face; the affine height difference reaches
  // its largest value at a resulting polygon vertex, even for a thin sliver.
  const wind = Math.sign(det);
  let subject: Point3[] = road;
  for (let i = 0; i < 3; i++) {
    const p = terrain[i]!,
      q = terrain[(i + 1) % 3]!,
      rx = q[0] - p[0],
      rz = q[2] - p[2];
    const dist = (u: Point3) => wind * cross(rx, rz, u[0] - p[0], u[2] - p[2]);
    const clip: Point3[] = [];
    for (let j = 0; j < subject.length; j++) {
      const from = subject[(j + subject.length - 1) % subject.length]!,
        to = subject[j]!,
        d0 = dist(from),
        d1 = dist(to);
      const in0 = d0 >= -EPS,
        in1 = d1 >= -EPS;
      if (in0 !== in1) {
        const f = d0 / (d0 - d1);
        clip.push([
          from[0] + f * (to[0] - from[0]),
          from[1] + f * (to[1] - from[1]),
          from[2] + f * (to[2] - from[2]),
        ]);
      }
      if (in1) clip.push(to);
    }
    if (clip.length < 3) return 0;
    subject = clip;
  }
  let lift = 0;
  for (const p of subject) {
    const dx = p[0] - a[0],
      dz = p[2] - a[2];
    const u = cross(dx, dz, vx, vz) / det,
      v = cross(ux, uz, dx, dz) / det;
    lift = Math.max(
      lift,
      a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]) - p[1] + clearance,
    );
  }
  return lift;
}

/** Smallest continuous grade envelope above all requested clearances. */
export function limitGrade(
  height: Float64Array,
  chainage: readonly number[],
  maxSlope: number,
) {
  for (let i = 1; i < height.length; i++)
    height[i] = Math.max(
      height[i]!,
      height[i - 1]! - maxSlope * (chainage[i]! - chainage[i - 1]!),
    );
  for (let i = height.length - 2; i >= 0; i--)
    height[i] = Math.max(
      height[i]!,
      height[i + 1]! - maxSlope * (chainage[i + 1]! - chainage[i]!),
    );
}
