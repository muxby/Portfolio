import {
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  Object3D,
  PlaneGeometry,
} from "three";
import { meadowGround } from "./alpine";
import {
  altitude,
  lerp,
  smooth,
  stream,
  trail,
  studioFloor,
  halt,
  platformDistance,
} from "./route";
import { random, type Surfaces } from "./materials";
import { Leaves, Timber } from "./timber";

export function ground(x: number, d: number) {
  const a = Math.abs(x - trail(d));
  const bank = smooth(a, 0.88, 6.4);
  const ridge =
    1.34 +
    Math.sin(d * 0.29 + 0.43 * x) * 0.72 +
    Math.cos(d * 0.45 - x * 0.32) * 0.39;
  const hollow =
    Math.sin(x * 1.7 + d * 1.3) * 0.084 + Math.sin(x * 0.6 - d * 2.2) * 0.14;
  const valley = smooth(d, 4, 13);
  const slope =
    bank *
    valley *
    (ridge + 0.43 * Math.sin(d * 0.13) * Math.cos(x * 0.67) + hollow);
  let y = altitude(d) + slope + Math.sin(x * 3.7 + d * 2.3) * 0.018;
  // The crossing and rock-strewn banks share the same stream bed.
  const dist = Math.abs(d - stream(x));
  y = lerp(-0.71 + Math.cos(x * 2) * 0.1, y, smooth(dist, 1.3, 4.25));
  const platform = smooth(d, 55, 66) * (1 - smooth(d, 85, 92));
  y = lerp(
    y,
    studioFloor - 0.08 - 0.12 * Math.abs(x) - smooth(-x, 3, 12) * 5,
    platform * smooth(a, 1, 5),
  );
  // Include one terrain cell beyond each end so triangles cannot cut through the boards.
  const apron = Math.max(Math.abs(x) - 9.7, Math.abs(d - 75) - 10.4);
  y = lerp(Math.min(y, studioFloor - 0.14), y, smooth(apron, 0, 1.7));
  if (d > 85) {
    const wear = smooth(d, 85, 88) * (1 - smooth(d, 150, 154));
    y +=
      wear *
      (0.013 * Math.sin(x * 7 + d * 4) * Math.sin(d * 5.83) +
        smooth(a, 0.54, 1.86) * (0.13 + 0.085 * Math.sin(x * 3 + d * 0.94)));
  }
  if (d > 149) y = lerp(y, 2.08, smooth(d, 149, 154) * (1 - smooth(a, 1, 4)));
  if (d > 89 && d < 136) {
    const bed = smooth(d, 89, 92) * (1 - smooth(d, 133, 136));
    y = lerp(y, altitude(d), bed * (1 - smooth(a, 1.06, 2.05)));
    y = lerp(
      Math.min(y, halt.y + 0.04),
      y,
      smooth(platformDistance(x, d), 0, 0.51),
    );
  }
  if (d > 112 && d < 124) {
    const shelter = smooth(d, 112, 114) * (1 - smooth(d, 122, 124));
    y = lerp(
      y,
      Math.min(y, altitude(d) + 0.05),
      shelter * (1 - smooth(a, 1.8, 3.3)),
    );
  }
  if (d < 12.5) {
    // A worn hollow twists down between clumps of tall grass on the crest.
    // Ease into the actual valley grade before the eye reaches the lip.
    const hollow = 1 - smooth(a, 0.55, 3.1);
    const rise = meadowGround(x, d) - 0.37 * hollow * smooth(d, 3.15, 6.25);
    const descent = rise - 0.292 * Math.max(0, d - 5.1);
    y = lerp(descent, y, smooth(d, 8, 12.5));
  }
  return y;
}
export function terrain(s: Surfaces, from: number, to: number) {
  const across = from >= 80 || from === 0 ? 192 : 120,
    along = Math.ceil((to - from) * (from >= 80 || from === 0 ? 6 : 3));
  const geo = new PlaneGeometry(1, 1, across, along);
  const points = geo.getAttribute("position"),
    uv = geo.getAttribute("uv");
  const colors: number[] = [];
  for (let z = 0; z <= along; z++) {
    const d = lerp(from, to, z / along);
    for (let i = 0; i <= across; i++) {
      const index = z * (across + 1) + i;
      const lateral = (i / across) * 2 - 1;
      const x =
        from >= 80 ? lateral * (9 + 15 * lateral * lateral) : lateral * 24;
      const a = Math.abs(x - trail(d));
      points.setXYZ(index, x, ground(x, d), -d);
      uv.setXY(index, x / 3, d / 3);
      colors.push(a, smooth(d, 5.3, 7.6), 1 - 0.21 * smooth(a, 1, 3));
    }
  }
  geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return new Mesh(geo, s.land);
}

function landscape(s: Surfaces, start: number) {
  const group = new Group(),
    bark = new Timber(),
    plants = new Leaves(rand),
    rocks = new IcosahedronGeometry(1, 1);
  const seed = random(427 + start);
  function rand() {
    return seed();
  }
  const rp = rocks.getAttribute("position"),
    tone: number[] = [];
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i),
      y = rp.getY(i),
      z = rp.getZ(i);
    const noise = 1 + 0.14 * Math.sin(x * 12 + y * 17 + z * 8);
    rp.setXYZ(i, x * noise, y * noise, z * noise);
    const m = smooth(y, 0.31, 0.86);
    tone.push(0.93 - m * 0.26, 1 + m * 0.2, 0.95 - m * 0.59);
  }
  rocks.setAttribute("color", new Float32BufferAttribute(tone, 3));
  rocks.computeVertexNormals();
  const stones = new InstancedMesh(rocks, s.stone, 380);
  const obj = new Object3D();
  let count = 0;
  function stone(x: number, d: number, r: number) {
    r *= 0.32 + 0.68 * smooth(d, 9, 14);
    if (d > 25 && d < 35 && Math.abs(x - trail(d)) < 3.6) r = Math.min(r, 0.21);
    const bank = Math.abs(d - stream(x));
    if (bank < 2.62) r *= 0.46 + 0.41 * smooth(bank, 0.51, 2.5);
    const y = ground(x, d);
    obj.position.set(x, y - 0.08 * r, -d);
    obj.rotation.set(rand() * 0.36, rand() * 6, 0.18 - rand() * 0.36);
    obj.scale.set(r, r * (0.48 + 0.6 * rand()), r * (0.55 + 0.56 * rand()));
    obj.updateMatrix();
    stones.setMatrixAt(count++, obj.matrix);
    if (r > 0.12) s.shadows.pool(x, d, r * 1.59, 0.9);
  }
  for (let i = 0; i < 132; i++) {
    const d = start + rand() * 10;
    if (d < 9 || d > 62) continue;
    const side = rand() > 0.5 ? 1 : -1,
      dist = 0.43 + rand() ** 2 * 9;
    const x = trail(d) + side * dist;
    if (d > 39 && d < 49 && Math.abs(x) < 1.5) continue;
    const big = dist > 1.8;
    stone(x, d, big ? rand() ** 3 * 1.35 + 0.12 : rand() * 0.088);
  }
  if (start === 40)
    for (let i = 0; i < 210; i++) {
      const x = rand() * 34 - 17;
      if (Math.abs(x) > 1.2)
        stone(x, stream(x) + rand() * 5.2 - 2.6, 0.15 + rand() * 0.62);
    }
  stones.count = count;
  if (count) group.add(stones);
  for (let i = 0; i < 650; i++) {
    const d = start + rand() * 10;
    if (d < 9.45 || d > 64.3) continue;
    const deep = d > 28 && d < 54;
    const a = (rand() - 0.5) * 2,
      edge = d < 8 ? 0 : 0.94 + rand() * 0.28;
    const x = trail(d) + Math.sign(a) * (edge + Math.abs(a) ** 1.64 * 11);
    if (
      (d > 39 && d < 49 && Math.abs(x) < 1.4) ||
      Math.abs(d - stream(x)) < 1.66
    )
      continue;
    if (Math.abs(x - trail(d)) < 2.85) continue;
    const height = ground(x, d) - 0.05;
    const h = 0.23 + rand() ** 2 * (deep ? 0.88 : 0.8);
    const tile = deep ? (rand() > 0.23 ? 0 : 1) : 3;
    plants.spray(tile, x, height, d, h * (deep ? 1.5 : 1.37), h, 2, -0.02);
  }
  // Unique trunks on both sides, each with its own exposed root flare,
  // irregular taper, lateral branches and scalloped shelves of foliage.
  const locations: [number, number, number][] = [];

  for (let i = 0; i < 69; i++) {
    const d = start + rand() * 10;
    if (d < 25 || d > 58) continue;
    const side = rand() > 0.5 ? -1 : 1;
    const offset = 1.68 + rand() * 20;
    const x = trail(d) + offset * side;
    if (
      (d < 31 && offset < 4.8) ||
      (d > 51 && d < 59 && offset < 6.5) ||
      Math.abs(d - stream(x)) < 2.65
    )
      continue;
    const r = (0.14 + rand() ** 1.9 * 0.49) * (offset < 3 ? 0.65 : 1);
    if (
      locations.some(
        ([tx, tz, tr]) => Math.hypot(x - tx, d - tz) < r + tr + 0.65,
      )
    )
      continue;
    locations.push([x, d, r]);
    const y = ground(x, d),
      h = 8 + r * 11 + rand() * 9,
      lean = rand() * 2.8 - 1.4;
    const near = offset < 9;
    const lum = 1.04 + rand() * 0.48;
    bark.limb(
      [
        [x, y - 1, d, r * 1.72],
        [x, y + 0.45, d, r * 1.18],
        [x + lean * 0.1, y + 3, d, r],
        [x + lean * 0.35, y + h * 0.51, d - 0.32, r * 0.83],
        [x + lean, y + h, d, 0.05],
      ],
      near ? 11 : 6,
      lum,
      0.58,
    );
    s.shadows.pool(x, d, r * 2.8, 0.98);
    s.shadows.pool(x - r, d + r * 0.5, r * 2, 0.8);
    if (near) {
      for (let j = 0; j < 5; j++) {
        const a = j * 1.26 + rand(),
          size = (1 + rand()) * r;
        const endX = x + size * 1.6 * Math.cos(a),
          endD = d + size * 1.6 * Math.sin(a);
        if (Math.abs(trail(endD) - endX) < 1) continue;
        bark.limb(
          [
            [x, y + 1.28 * r, d, 0.52 * r],
            [
              x + size * Math.cos(a),
              y + 0.27 * r,
              d + size * Math.sin(a),
              r * 0.38,
            ],
            [endX, ground(endX, endD) - 0.24, endD, 0.08],
          ],
          6,
          0.94,
          1,
        );
      }
    }
    const green = rand() > 0.6 ? 2 : 1;
    for (let j = 0; j < (near ? 6 : 3); j++) {
      const a = j * 2.4 + x,
        l = 2 + rand() * 2.4,
        k = 4 + rand() * 2 + j * 1.46;
      const ax = x + Math.cos(a) * l,
        az = d + Math.sin(a) * l;
      if (near)
        bark.limb(
          [
            [x + lean * 0.18, y + k, d, 0.08 + r * 0.32],
            [(x + ax) / 2, y + k + 0.59, (d + az) / 2, 0.12],
            [ax, y + k + 1, az, 0.025],
          ],
          5,
          1.12,
        );
      plants.spray(
        green,
        ax,
        y + k + 0.08,
        az,
        4.5 + rand(),
        3.7,
        near ? 3 : 2,
        -0.76,
      );
      if (j % 2 === 0) plants.spray(green, x, y + k, d, 5.8, 4.4, 2, -0.62);
    }
  }
  group.add(bark.mesh(s.bark), plants.mesh(s.plant));
  return group;
}

export function valley(s: Surfaces) {
  const chunks = Array.from({ length: 8 }, (_, i) => {
    const mesh = landscape(s, i * 10);
    mesh.add(terrain(s, i * 10, i * 10 + 10));
    return mesh;
  });
  const group = new Group();
  group.add(...chunks);
  return {
    group,
    update(d: number) {
      chunks.forEach((mesh, i) => {
        const ds = i * 10 - d;
        mesh.visible =
          ds > (d > 154 ? -41 : -19) && ds < (d > 58 && d < 85 ? 44 : 34);
      });
    },
  };
}
