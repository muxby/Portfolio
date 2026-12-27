import {
  NoBlending,
  CylinderGeometry,
  CatmullRomCurve3,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  Vector2,
} from "three";
import { mill } from "./joinery";
import { doorAt } from "./route";
import { threshold } from "./journey";
import { random, type Maps, type Surfaces } from "./materials";
import type { ForestMaterials } from "./forestMaterials";
import { Leaves, Timber } from "./timber";

const width = 2.18,
  r = width / 2,
  spring = 2.25;
function arch(radius: number, foot = 0) {
  const shape = new Shape();
  shape.moveTo(-radius, foot);
  shape.lineTo(radius, foot);
  shape.lineTo(radius, spring);
  shape.absarc(0, spring, radius, 0, Math.PI, false);
  shape.lineTo(-radius, foot);
  return shape;
}

export function ancient(s: Surfaces, maps: Maps, forest: ForestMaterials) {
  const root = new Group();
  const trunk = new Timber(),
    rng = random(212),
    plants = new Leaves(rng);
  const ground = 2.08;
  const center = 161.87;
  trunk.limb(
    [
      [0, 1.32, center, 5.77],
      [0, 4.82, center, 5.13],
      [-0.33, 7.7, center, 4.9],
      [0.42, 12, center, 4.54],
      [-0.45, 19, center, 3.55],
      [1, 29, center, 2],
    ],
    76,
    1.58,
    0.74,
    0.65,
  );
  // Fluted buttresses and deep, tapering roots leave a real passage in the middle.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const a = 0.26 + i * 0.182;
      const x = Math.sin(a) * sign,
        z = Math.cos(a);
      const reach = 8.2 + rng() * 4.9;
      const end = sign * (i === 0 ? 1.82 : Math.max(4.97, reach * Math.abs(x)));
      const endD = i === 0 ? 151.2 : center - reach * z;
      const buttress: Parameters<Timber["limb"]>[0] = [
        [x * 3.7, 16 + rng() * 4, center - z * 3.7, 0.57],
        [x * 4.45 + sign * 0.38, 10, center - 4.4 * z, 0.96],
        [x * 4.85 + sign * 0.56, 6.9, center - 4.75 * z, 1.18],
        [x * 5.34 + sign * 0.78, 4.86, center - 5.48 * z, 1.12],
        [x * 6.41 + sign * 0.49, 3.44, center - 6.81 * z, 1.03],
        [end, 2.47, endD, 0.58],
        [end + sign * 1.3, 1.57, endD - 1.95, 0.13],
      ];
      if (i === 0) {
        // Unequal shoulders leave a narrow approach on either side of the jamb.
        buttress.splice(
          5,
          0,
          [sign * (2.24 + sign * 0.22), 3.06 + sign * 0.17, 153.88, 0.87],
          [sign * (2.12 - sign * 0.12), 2.79, 152.59 + sign * 0.42, 0.72],
        );
      }
      trunk.limb(buttress, i === 0 ? 31 : 16, 1.34, 0.84, 0.87);
      if (i < 7)
        for (let j = 0; j < 18; j++) {
          const y = 3 + rng() * 4,
            px = x * 5.75 + sign * 0.78 + rng() * 0.3;
          plants.spray(
            1,
            px,
            y,
            center - z * 6.76 - 0.35 + (y - 3) * 0.22,
            0.65,
            0.65,
            2,
          );
        }
    }
    for (let k = 0; k < 9; k++) {
      const y = 7.3 + k * 1.36 + rng();
      const near = center - 2 - rng() * 4;
      const end = sign * (8 + rng() * 7);
      trunk.limb(
        [
          [sign * 1.1, y, center - 1, 1.71],
          [sign * 4.7, y + 0.99, near, 1.46],
          [end * 0.8, y + 1.64, near - 2.8, 0.97],
          [end, y + 4.23, near - 5, 0.38],
          [end * 0.95, y + 6.55, near - 5.14, 0.083],
        ],
        14,
        1.26,
        1,
      );
      for (let j = 0; j < 10; j++) {
        const d = near - 3.28 - rng() * 6,
          px = end * (0.47 + 0.66 * rng());
        plants.spray(1, px, y + 1 + rng() * 3, d, 6.7, 4.8, 3, -0.86);
        for (let v = 0; v < 6; v++)
          plants.add(
            1,
            px,
            y + 1 - v * 0.49,
            d,
            0.43,
            0.81,
            v * 0.54,
            0,
            Math.PI,
          );
      }
    }
  }
  // Saplings growing around the outer buttresses frame the crown.
  const fringe = new Timber();
  for (const side of [-1, 1])
    for (let k = 0; k < 32; k++) {
      const x = side * (7 + rng() * 16),
        d = 149 + rng() * 7,
        r = 0.18 + rng() * 0.58;
      fringe.limb(
        [
          [x, 0, d, r * 2],
          [x, 4, d, r],
          [x + 1, 18, d, 0.1],
        ],
        8,
        1,
        0.63,
      );
      for (let i = 0; i < 4; i++)
        plants.spray(1, x, 3 + rng() * 9, d, 4.3, 3.7, 3, -0.5);
    }
  for (const side of [-1, 1])
    for (let k = 0; k < 17; k++) {
      const x = side * (3.15 + rng() * 5),
        d = 154 + rng() * 1.47;
      const y = 3 + rng() * 3;
      fringe.limb(
        [
          [x, 2, d, 0.35],
          [x, y + 2, d - 0.2, 0.18],
          [x + 0.8, y + 8, d, 0.05],
        ],
        9,
        1,
        0.7,
      );
      plants.spray(1, x, y, d, 3.3, 4.8, 4, -0.12);
    }
  root.add(fringe.mesh(forest.bark));
  const bark = trunk.mesh(forest.elder);
  root.add(bark, plants.mesh(s.plant));
  const doorway = new Group();
  doorway.position.set(0, ground, -doorAt);
  root.add(doorway);
  const iron = new MeshStandardMaterial({
    color: 0x221913,
    metalness: 0.48,
    roughness: 0.42,
  });
  const gold = new MeshStandardMaterial({
    color: 0xe5a655,
    metalness: 0.81,
    roughness: 0.31,
  });

  const wood = new MeshStandardMaterial({
    map: maps.door,
    bumpMap: maps.door,
    bumpScale: 0.076,
    roughness: 0.54,
    side: DoubleSide,
  });
  const trim = new MeshStandardMaterial({
    map: maps.medieval_wood,
    color: 0xb08156,
    bumpMap: maps.medieval_wood,
    bumpScale: 0.044,
  });
  maps.door.colorSpace = maps.medieval_wood.colorSpace;
  // A single arc set into a crown of living wood, concentric brass fillets and ivy.
  function bead(
    radius: number,
    thickness: number,
    mat: MeshStandardMaterial,
    offset: number,
  ) {
    const line = [
      new Vector3(-radius, 0, offset),
      new Vector3(-radius, 1, offset),
    ];
    for (let i = 0; i <= 42; i++) {
      const t = Math.PI * (1 - i / 42);
      line.push(
        new Vector3(
          Math.cos(t) * radius,
          spring + Math.sin(t) * radius,
          offset,
        ),
      );
    }
    line.push(new Vector3(radius, 1, offset), new Vector3(radius, 0, offset));
    const tube = new Mesh(
      new TubeGeometry(new CatmullRomCurve3(line), 98, thickness, 12),
      mat,
    );
    doorway.add(tube);
  }
  bead(1.32, 0.238, trim, -0.161);
  bead(1.125, 0.032, gold, 0.015);
  bead(1.209, 0.048, iron, 0.03);
  bead(1.54, 0.167, trim, -0.27);
  const ivy = new Leaves(rng);
  const leafIvy = new Leaves(rng);
  for (let i = 0; i < 154; i++) {
    const a = rng() * Math.PI,
      dist = 1.31 + rng() * 0.5;
    const x = dist * Math.cos(a),
      y = ground + spring + dist * Math.sin(a);
    const crown = Math.abs(x) < 1.14;
    (crown ? leafIvy : ivy).add(
      1,
      x,
      crown ? Math.max(y, ground + spring + r + 0.1) : y,
      doorAt - (crown ? 0.28 : 0.18),
      0.26 + rng() * 0.31,
      0.36 + rng() * 0.37,
      (rng() - 0.5) * (crown ? 0.48 : 1),
      -0.28,
      Math.PI + 0.58 * (rng() - 0.5),
    );
  }
  for (const side of [-1, 1])
    for (let j = 0; j < 9; j++) {
      const x = side * (1.25 + j * 0.128),
        len = 6 + rng() * 14;
      for (let k = 0; k < len; k++) {
        const px = x + Math.sin(k * 0.6 + j) * 0.077;
        ivy.add(
          1,
          px,
          5.6 - k * 0.121,
          doorAt - 0.3 - j * 0.085,
          0.18 + rng() * 0.16,
          0.28,
          0.23,
          0,
          Math.PI + (rng() - 0.5),
        );
      }
    }
  root.add(ivy.mesh(s.plant));
  // Warm light follows the branches of the relief as the latch releases.
  const innerGold = gold.clone();
  innerGold.emissive.setHex(0xff7024);
  bead(1.103, 0.012, innerGold, 0.071);
  for (let i = 0; i < 27; i++) {
    const theta = (Math.PI * (i + 0.5)) / 27;
    const stud = new Mesh(
      new SphereGeometry(i % 3 === 1 ? 0.024 : 0.013, 10, 8),
      i % 3 === 1 ? innerGold : gold,
    );
    stud.position.set(
      1.202 * Math.cos(theta),
      spring + 1.202 * Math.sin(theta),
      0.079,
    );
    doorway.add(stud);
  }
  const aperture = arch(r - 0.012);
  const shell = new ExtrudeGeometry(aperture, {
    depth: 0.102,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 40,
  });
  const p = shell.getAttribute("position"),
    uv = shell.getAttribute("uv");
  for (let i = 0; i < p.count; i++)
    uv.setXY(i, p.getX(i) / width + 0.5, p.getY(i) / (spring + r));
  const hinge = new Group();
  hinge.position.set(-r, 0, 0.108);
  const leaf = new Mesh(shell, [wood, iron]);
  leaf.position.set(r, 0, -0.102);
  hinge.add(leaf);
  doorway.add(hinge);
  // The roots stay on the arch. The swinging edge brushes each hanging
  // tip forward, lifting it clear before it settles behind the door.
  const fringeMaterial = s.crown;
  const swing = { value: 0 };
  fringeMaterial.defines["DOOR_FRINGE"] = 1;
  fringeMaterial.uniforms["swing"] = swing;
  fringeMaterial.uniforms["doorRadius"] = { value: r };
  root.add(leafIvy.mesh(fringeMaterial));
  for (const y of [0.37, 1.94]) {
    const plate = new Mesh(mill(0.39, 0.072, 0.039, 0.008), iron);
    plate.position.set(0.195, y, 0.024);
    hinge.add(plate);
    for (let i = 0; i < 3; i++) {
      const rivet = new Mesh(new SphereGeometry(0.021, 12, 8), gold);
      rivet.position.set(0.062 + 0.121 * i, y, 0.047);
      hinge.add(rivet);
    }
  }
  // Stepped bronze escutcheon and a loose ring, mounted on the moving leaf.
  for (const [radius, depth, offset, finish] of [
    [0.148, 0.029, 0.033, iron],
    [0.128, 0.015, 0.055, gold],
    [0.107, 0.023, 0.069, iron],
  ] as const) {
    const plate = new Mesh(
      new CylinderGeometry(radius, radius, depth, 36),
      finish,
    );
    plate.rotation.x = Math.PI / 2;
    plate.position.set(1.92, 1.41, offset);
    hinge.add(plate);
  }
  for (const y of [0.37, 1.94]) {
    const pin = new Mesh(new CylinderGeometry(0.039, 0.039, 0.252, 16), gold);
    pin.position.set(0, y, 0.031);
    hinge.add(pin);
  }
  const knob = new Mesh(new SphereGeometry(0.063, 20, 16), gold);
  knob.position.set(1.92, 1.41, 0.116);
  hinge.add(knob);
  const pull = new Mesh(new TorusGeometry(0.116, 0.017, 8, 36), gold);
  pull.position.set(1.92, 1.29, 0.119);
  hinge.add(pull);
  // Punch the aperture through the canvas with a real depth test. The door,
  // trim, vines and foreground remain occluders as the camera advances.
  const opening = new Mesh(
    new ShapeGeometry(arch(r + 0.016)),
    new MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0,
      blending: NoBlending,
      side: DoubleSide,
      depthWrite: true,
      fog: false,
    }),
  );
  opening.position.z = -0.052;
  opening.renderOrder = 30;
  doorway.add(opening);
  const lamp = new PointLight(0xffce88, 6, 7, 1.5);
  lamp.position.set(0.4, 2.92, 2.03);
  doorway.add(lamp);
  const flare = new PointLight(0xff4a24, 0, 4);
  flare.position.set(0.896, 1.48, 0.48);
  doorway.add(flare);
  return {
    root,
    hinge,
    update(p: number) {
      const state = threshold(p);
      hinge.rotation.y = -state.swing;
      swing.value = state.swing;
      opening.visible = state.swing > 0.001;
      innerGold.emissiveIntensity = 0.09 + state.light * 2.15;
      pull.rotation.x = 0.23 * state.light;
      flare.position.x = 0.896 - 0.64 * Math.sin(state.swing);
      flare.intensity = state.light * (1.5 + 4.4 * Math.sin(state.swing));
      lamp.intensity = 5.6 + state.light * 3.2;
    },
  };
}
