// Distances along the valley are in metres. Forward is negative world Z.
import { railJourney } from "./journey";
import { CatmullRomCurve3, Euler, MathUtils, Quaternion, Vector3 } from "three";

export const { clamp, lerp, smoothstep: smooth } = MathUtils;
export const doorAt = 155.5;
export const studioFloor = 1.24;

// Non-uniform cubic Hermite interpolation keeps speed and slope continuous
// even when we linger in the studio or slow down to cross the threshold.
export function channel(knots: number[][]) {
  const x = knots.map((k) => k[0]!);
  const y = knots.map((k) => k[1]!);
  const slopes = x.slice(1).map((n, i) => (y[i + 1]! - y[i]!) / (n - x[i]!));
  const tangent = x.map((_, i) => {
    const a = slopes[i - 1] ?? slopes[0]!;
    const b = slopes[i] ?? slopes.at(-1)!;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (v: number) => {
    if (v <= x[0]!) return y[0]!;
    const i = x.findIndex((t) => t > v);
    if (i < 0) return y.at(-1)!;
    const len = x[i]! - x[i - 1]!,
      t = (v - x[i - 1]!) / len;
    return (
      lerp(y[i - 1]!, y[i]!, t * t * (3 - 2 * t)) +
      t * (1 - t) * len * ((1 - t) * tangent[i - 1]! - t * tangent[i]!)
    );
  };
}
// Poses that exercise the route's different light sets and render targets
// before the first scroll. The opening crosses the film boundary at 151 m.
export const warmupPhases = [
  17, 27, // bridge, water reflection and grading
  37, 44, 49, 50, 54, // observatory approach, desk and railway lamps
  66, 75, 82, // light shafts, railway and certification bend
  94.4, 94.6, 96, // door with film, on the main canvas, then open
] as const;

export const distanceAt = channel([
  [0, 0],
  [6, 6],
  [12, 15],
  [21, 28],
  [27, 36],
  [34, 43],
  [39, 50],
  [45, 61],
  [49, 68],
  [52, 71],
  [56, 72.5],
  [59, 76],
  [63, 80.5],
  [66, 85],
  [70, 94],
  [76, 108],
  [82, 123],
  [87, 136],
  [90, 143],
  [93, 149],
  [95, 151.5],
  [96, 152.13],
  [96.65, 153.26],
  [97.7, 155.5],
  [98.55, 156.85],
  [100, 157.08],
]);
export const trail = channel([
  [-10, -1],
  [0, 0],
  [6, 0.23],
  [8, -0.26],
  [14, -1.6],
  [21, 1.85],
  [26, 1.35],
  [32, -2.1],
  [39, 0],
  [44, 0.39],
  [49, 0],
  [54, 1.8],
  [59, 2.8],
  [66, 0],
  [69, 0],
  [73, -2.57],
  [76, -1.15],
  [81, 3.45],
  [85, 3.6],
  [90, 2.3],
  [97, -1.9],
  [102, -1.4],
  [109, 3.8],
  [114, 4.1],
  [122, -1.8],
  [129, -4.1],
  [136, -1.05],
  [142, 2.75],
  [146, 3.35],
  [151, 0.42],
  [154, 0],
  [160, 0],
]);
export const altitude = channel([
  [-8, 1],
  [0, 1.6],
  [5, 1.72],
  [7, 1.52],
  [10, 0.15],
  [16, -0.24],
  [23, 0.33],
  [32, 0.02],
  [40, 0.44],
  [44, 0.61],
  [48, 0.44],
  [52, 0.38],
  [60, 0.86],
  [67, studioFloor],
  [85, studioFloor],
  [91, 0.75],
  [97, 0.06],
  [106, 1.2],
  [112, 1.48],
  [121, 0.12],
  [129, -0.32],
  [139, 1.38],
  [146, 1.88],
  [152, 2.12],
  [160, 2.12],
]);
export const stream = (x: number) =>
  44 + 2.4 * Math.sin(x * 0.38) + 1.1 * Math.sin(x * 0.76);
const eye = channel([
  [0, 1.46],
  [3.8, 1.31],
  [5.4, 1.16],
  [7.2, 1.58],
  [9, 1.49],
  [17, 1.48],
  [32, 1.39],
  [34.8, 1.66],
  [47, 1.62],
  [55, 1.46],
  [63, 1.61],
  [75, 1.52],
  [84, 1.66],
  [90, 1.44],
  [100, 1.56],
]);
const fov = channel([
  [0, 42],
  [6.2, 56],
  [14, 54],
  [32, 56],
  [46, 58],
  [53, 64],
  [61, 59],
  [71, 56],
  [88, 67],
  [94, 58],
  [97, 66],
  [99, 78],
  [100, 78],
]);
const pitch = channel([
  [0, 0.105],
  [3.1, -0.048],
  [5.9, -0.21],
  [7.3, -0.225],
  [10, -0.115],
  [18, -0.045],
  [29, 0.028],
  [32, -0.21],
  [34.8, -0.478],
  [37, -0.102],
  [39, 0.025],
  [44, 0.135],
  [49, 0.01],
  [54, -0.118],
  [56, -0.108],
  [59, -0.055],
  [62, 0.015],
  [66, 0.013],
  [72, -0.014],
  [80, -0.028],
  [84, -0.12],
  [86, -0.056],
  [88, 0.23],
  [89.8, 0.418],
  [91.5, 0.24],
  [93, 0.095],
  [95, -0.016],
  [97, -0.035],
  [99, 0],
]);
const turn = channel([
  [0, 0],
  [7, 0],
  [14, -0.16],
  [20, -0.12],
  [26, 0.09],
  [30, 0.22],
  [32, 0.12],
  [34.8, 1.18],
  [37.8, 0.1],
  [41, 0],
  [47, 0],
  [49.55, 0.77],
  [52.1, -0.51],
  [54, -0.6],
  [56, -0.71],
  [58, -0.94],
  [60, -0.51],
  [62, 0.14],
  [64, 0],
  [68, 0],
  [82, 0],
  [94, 0],
  [100, 0],
]);
const spline = new CatmullRomCurve3(
  Array.from({ length: 161 }, (_, d) => new Vector3(trail(d), altitude(d), -d)),
  false,
  "catmullrom",
);
export const railStart = distanceAt(railJourney.board);
export const railEnd = distanceAt(railJourney.stop);

// Survey the centre line in metres of actual travel, including slopes.
// The same chainage drives the sleepers, the axles and the eye movement.
export const trackEnd = 133;
export const frontAxle = 0.6;
const stations = [[92, 0]];
for (let n = 1; n <= (trackEnd - 92) * 10; n++) {
  const d = 92 + n / 10;
  stations.push([
    d,
    stations[n - 1]![1]! +
      Math.hypot(
        0.1,
        trail(d) - trail(d - 0.1),
        altitude(d) - altitude(d - 0.1),
      ),
  ]);
}
export const railLength = channel(stations);
export const railDistance = channel(stations.map(([d, s]) => [s!, d!]));
export function railFrame(d: number) {
  const dx = trail(d + 0.31) - trail(d - 0.31);
  const slope = Math.atan2(
    altitude(d + 0.31) - altitude(d - 0.31),
    Math.hypot(0.62, dx),
  );
  return { x: trail(d), y: altitude(d), d, yaw: -Math.atan2(dx, 0.62), slope };
}
// The boarding step is on the straight part beyond the first curve.
// Use the same deck footprint to grade the bank and clear the undergrowth.
export const halt = railFrame(railStart + 1.8);
export function platformDistance(x: number, d: number) {
  if (Math.abs(d - halt.d) > 4) return Infinity;
  const c = Math.cos(halt.yaw),
    s = Math.sin(halt.yaw);
  const side = (x - halt.x) * c + (d - halt.d) * s;
  const along = (d - halt.d) * c - (x - halt.x) * s;
  return Math.max(Math.abs(side - 2.14) - 1.15, Math.abs(along) - 2.1);
}
export function galleryClearance(x: number, d: number, radius = 0) {
  const f = railFrame(118);
  const dx = x - f.x,
    dz = d - f.d;
  const side = dx * Math.cos(f.yaw) + dz * Math.sin(f.yaw);
  const along = dz * Math.cos(f.yaw) - dx * Math.sin(f.yaw);
  return Math.abs(side) > 2.05 + radius || Math.abs(along) > 4.65 + radius;
}
export function carriage(d: number) {
  const centre = clamp(d, railStart, railEnd);
  const metres = railLength(centre) - railLength(railStart);
  const ride =
    smooth(d, railStart - 2, railStart) *
    (1 - smooth(d, railEnd, railEnd + 2.6));
  return {
    centre,
    metres,
    ride,
    gate: smooth(d, railEnd, railEnd + 0.86),
  };
}
const facing = new Quaternion(),
  aim = new Euler(0, 0, 0, "YXZ");
const follow = new Quaternion();
export function cameraPose(p: number, portrait = false) {
  const distance = distanceAt(p);
  const pos = spline.getPoint(distance / 160);
  const { ride, metres } = carriage(distance);
  const height = lerp(eye(p), 1.84 + 0.005 * Math.sin(metres * 10.8), ride);
  pos.y += height;
  const ahead = Math.min(distance + lerp(5, 2.05, ride), 159);
  const look = spline.getPoint(ahead / 160).sub(pos);
  const yaw = Math.atan2(look.x, -look.z);
  const slope = Math.atan2(look.y + height, Math.hypot(look.x, look.z));
  const weight = 1 - smooth(p, 48, 52) + smooth(p, 62, 66);
  const lead = smooth(p, 2, 7) * (1 - smooth(p, 96, 97));
  const tilt =
    lerp(pitch(p) + slope * 0.5 * weight * lead, -0.195 + slope * 0.82, ride) -
    0.15 * smooth(distance, 89, 93) * (1 - smooth(distance, 94, railStart));
  // Frame the checkpoint and the hanging station sign on narrow screens.
  const glance =
    0.22 * smooth(p, 19, 21.5) * (1 - smooth(p, 23, 25)) -
    0.42 * smooth(p, 50, 54) * (1 - smooth(p, 56, 59)) +
    0.17 * smooth(p, 66.5, 68.5) * (1 - smooth(p, 68.6, 69.86));
  const heading = turn(p) + (portrait ? glance : 0);
  facing.setFromEuler(aim.set(tilt, -heading, 0, "YXZ"));
  follow.setFromEuler(
    aim.set(
      tilt,
      -heading - yaw,
      0.017 * yaw + ride * (0.029 * yaw + 0.004 * Math.sin(metres * 3)),
      "YXZ",
    ),
  );
  const rotation = facing.clone().slerp(follow, weight * lead);
  return {
    distance,
    pos,
    rotation,
    fov: fov(p) + (portrait ? 10 * smooth(p, 2, 10) : 0),
  };
}
