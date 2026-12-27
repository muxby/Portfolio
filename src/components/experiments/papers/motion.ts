import { exhibits } from "./exhibits";

export const PAPER_COUNT = 16;
export const DEFAULT_CURL = 0.45;
export const DEFAULT_SPEED = 1;
export const PAPER_WIDTH = 1.35;
export const PAPER_HEIGHT = 1.7;

// The reference uses 16 subdivided planes. Only one evenly spaced sheet per
// existing experiment carries a destination; the other pages stay decorative.
export const paperExhibits = Array.from({ length: PAPER_COUNT }, (_, i) => {
  const index = exhibits.findIndex((_, n) => Math.floor((n * PAPER_COUNT) / exhibits.length) === i);
  return index < 0 ? undefined : exhibits[index];
});
export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const mix = (a: number, b: number, t: number) => (t === 0 ? a : t === 1 ? b : a + (b - a) * t);
const smooth = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};
const rand = (i: number, salt: number) => {
  const v = Math.sin((i + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v) - 0.5;
};

export type Pose = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  curl: number;
  opacity: number;
  scale: number;
};
const blend = (a: Pose, b: Pose, t: number): Pose => ({
  x: mix(a.x, b.x, t),
  y: mix(a.y, b.y, t),
  z: mix(a.z, b.z, t),
  rx: mix(a.rx, b.rx, t),
  ry: mix(a.ry, b.ry, t),
  rz: mix(a.rz, b.rz, t),
  curl: mix(a.curl, b.curl, t),
  opacity: mix(a.opacity, b.opacity, t),
  scale: mix(a.scale, b.scale, t),
});

export function paperPose(
  i: number,
  progress: number,
  time: number,
  speed: number,
  curl: number,
  aspect: number,
  pointerX = 0,
  pointerY = 0,
): Pose {
  const angle = (i / PAPER_COUNT) * Math.PI * 2;
  const radius = 2.45 + (i % 2) * 0.65;
  const halfH = Math.tan((21 * Math.PI) / 180) * 9;
  const safeX = Math.max(0.7, halfH * aspect - 0.95);
  const safeY = Math.max(1, halfH - 1.05);
  const fallProgress = clamp(progress / 0.42);
  const localFall = clamp((fallProgress - (i / PAPER_COUNT) * 0.4) * 1.75);
  // Original hero and peel/cascade formulas, with deterministic home poses.
  const fall: Pose = {
    x: Math.cos(angle) * radius + 0.75 + rand(i, 4) * 3.2 * 0.48 * localFall + pointerX * 0.28,
    y:
      Math.sin(angle) * radius * 0.55 -
      localFall * 1.65 +
      Math.sin(localFall * Math.PI) * 0.4 +
      pointerY * 0.2,
    z: -1.5 + (i / PAPER_COUNT) * 1.6 + localFall * 0.85,
    rx: rand(i, 1) * 0.35 + localFall * rand(i, 5) * 4.5 * 0.45 + pointerY * 0.16,
    ry: rand(i, 2) * 0.45 + localFall * rand(i, 6) * 5 * 0.45 + pointerX * 0.2,
    rz: rand(i, 3) * 0.25 + localFall * rand(i, 7) * 3.5 * 0.45,
    curl: curl + localFall * 0.95,
    opacity: Math.max(0.68, 1 - localFall * 0.22),
    scale: 1,
  };
  const ringProgress = clamp((progress - 0.34) / 0.39);
  const spin = angle + ringProgress * Math.PI * 2 * speed;
  const ringR = Math.min(2.75, safeX * 0.95);
  const ring: Pose = {
    x: Math.cos(spin) * ringR,
    y: Math.sin(spin * 2) * 0.36,
    z: Math.sin(spin) * ringR * 0.85 - 1.7,
    rx: 0,
    ry: -spin + Math.PI * 0.5,
    rz: 0,
    curl,
    opacity: 1,
    scale: 1,
  };
  // The reference's experiment orbit is the last motion phase. No desk/stack.
  const orbit = (time * 0.22 * speed + angle) * 0.75;
  const halo: Pose = {
    x: Math.cos(orbit) * Math.min(2.5, safeX * 0.9) + pointerX * 0.22,
    y: Math.sin(orbit * 2) * Math.min(0.75, safeY * 0.55) + pointerY * 0.18,
    z: Math.sin(orbit) * 0.9 - 1.75,
    rx: 0.22 + pointerY * 0.15,
    ry: -orbit * 0.35 + pointerX * 0.22,
    rz: Math.sin(orbit) * 0.14,
    curl: curl + 0.3,
    opacity: 0.64,
    scale: 0.88,
  };
  let pose = blend(fall, ring, smooth((progress - 0.31) / 0.17));
  pose = blend(pose, halo, smooth((progress - 0.61) / 0.18));
  const item = paperExhibits[i];
  const n = item ? exhibits.indexOf(item) : -1;
  // End on an open, readable collection, not the source's desk animation.
  // On narrow viewports the five linked sheets settle in two rows.
  const finalT = smooth((progress - 0.8) / 0.2);
  if (n >= 0) {
    const compact = aspect < 1.55;
    const row = compact && n >= 3 ? 1 : 0;
    const col = compact ? n % 3 : n;
    const count = compact ? (row ? 2 : 3) : exhibits.length;
    const z = 0.65;
    const viewH = Math.tan((21 * Math.PI) / 180) * (7.2 - z);
    const viewW = viewH * aspect;
    const scale = Math.min(
      compact ? 0.86 : 1.45,
      (viewW * 1.92) / count / 1.55,
      compact ? (viewH * 0.91) / PAPER_HEIGHT : (viewH * 1.65) / PAPER_HEIGHT,
    );
    const final: Pose = {
      x: (col - (count - 1) / 2) * ((viewW * 1.9) / count),
      y: compact ? (row === 0 ? viewH * 0.48 : -viewH * 0.48) : 0,
      z,
      rx: 0,
      ry: 0,
      rz: 0,
      curl: curl * 0.43,
      opacity: 1,
      scale,
    };
    pose = blend(pose, final, finalT);
  } else {
    pose = blend(pose, { ...halo, z: -3.2, opacity: 0.33, scale: 0.7 }, finalT);
  }
  const distance = Math.max(2, 7.2 - pose.z);
  const vh = Math.tan((21 * Math.PI) / 180) * distance;
  const hw = vh * aspect;
  // Fit narrow canvas bounds without distorting the original motion.
  pose.scale = Math.min(pose.scale, Math.max(0.22, (hw * 1.45) / PAPER_WIDTH));
  pose.x = clamp(
    pose.x,
    -Math.max(0.2, hw - 0.69 * pose.scale),
    Math.max(0.2, hw - 0.69 * pose.scale),
  );
  pose.y = clamp(
    pose.y,
    -Math.max(0.2, vh - 0.87 * pose.scale),
    Math.max(0.2, vh - 0.87 * pose.scale),
  );
  return pose;
}
