import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type Material,
  type Texture,
} from "three";
import { ground } from "./valley";
import { altitude, studioFloor, trail } from "./route";
import { random, type Maps } from "./materials";

function workshop(maps: Maps) {
  const group = new Group();
  const mat = (color: number, map?: Texture, metal = 0) => {
    if (map) map.colorSpace = SRGBColorSpace;
    return new MeshStandardMaterial({
      color,
      map: map ?? null,
      roughness: metal ? 0.31 : 0.78,
      metalness: metal,
    });
  };
  const timber = mat(0xffc591, maps.oak_wood_planks);
  const slat = mat(0xffdab1, maps.dark_wood);
  const black = mat(0x202124, undefined, 0.5);
  const brass = mat(0xe1a25c, undefined, 0.71);
  const white = mat(0xe6ddd0);
  const light = new MeshBasicMaterial({ color: 0xffebc2 });
  const warm = new MeshBasicMaterial({ color: 0xffbd6a });
  const post = mat(0xd5b397, maps.medieval_wood);
  const batches = new Map<Material, Object3D[]>();
  const box = (
    material: Material,
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    z: number,
    rotation = 0,
  ) => {
    const obj = new Object3D();
    obj.position.set(x, y, -d);
    obj.scale.set(w, h, z);
    obj.rotation.y = rotation;
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material)!.push(obj);
    return obj;
  };
  function finish() {
    const cube = new BoxGeometry();
    for (const [material, objects] of batches) {
      const batch = new InstancedMesh(cube, material, objects.length);
      objects.forEach((obj, i) => {
        obj.updateMatrix();
        batch.setMatrixAt(i, obj.matrix);
      });
      group.add(batch);
    }
    return group;
  }
  return { mat, timber, slat, black, brass, white, light, warm, post, group, box, finish };
}

export function bridge(maps: Maps) {
  const { box, post, black, finish } = workshop(maps);
  const rand = random(711);
  for (let i = 0; i <= 42; i++) {
    const d = 39.84 + i * 0.2;
    box(post, 0, altitude(d) - 0.064, d, 2.44, 0.13, 0.192).rotation.y = 0.009 * (rand() - 0.5);
  }
  for (const side of [-1, 1]) {
    const x = side * 1.09;
    for (let i = 0; i <= 8; i++) {
      const d = 40 + i;
      box(post, x, altitude(d) + 0.22, d, 0.129, 1.72, 0.129);
      box(black, x, altitude(d) + 1.09, d, 0.145, 0.062, 0.145);
      if (i === 8) break;
      const mid = altitude(d + 0.5),
        a = altitude(d + 1) - altitude(d);
      for (const y of [-0.22, 0.35, 0.68, 1.025]) {
        const w = y < 0 ? 0.17 : y > 1 ? 0.125 : 0.019;
        box(y < 0 || y > 1 ? post : black, x, mid + y, d + 0.5, w, w, 1.02).rotation.x = a;
      }
    }
  }
  const crossing = new Group();
  const planks = finish();
  planks.userData = { start: 17, end: 51 };
  crossing.add(planks);
  for (const [x, d] of [
    [-1, 16],
    [1, 24],
    [1, 38],
    [-1, 56],
    [1, 90],
    [-1, 125],
  ] as const) {
    const px = trail(d) + Math.sign(x) * 1.82;
    const y = ground(px, d);
    const signpost = workshop(maps);
    signpost.box(signpost.post, px, y + 0.6, d, 0.14, 1.9, 0.14);
    signpost.box(signpost.post, px + 0.15, y + 1.31, d - 0.1, 1.27, 0.34, 0.087, -0.23);
    for (const sign of [-1, 1])
      signpost.box(
        signpost.brass,
        px + 0.43,
        y + 1.31 + 0.052 * sign,
        d - 0.24,
        0.17,
        0.032,
        0.024,
      ).rotation.z = sign * -0.62;
    const marker = signpost.finish();
    marker.userData = { start: Math.max(5.5, d - 16), end: d + 2, marker: true };
    signpost.post.transparent = true;
    signpost.brass.transparent = true;
    crossing.add(marker);
  }
  return crossing;
}

function instruments() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 384;
  const c = canvas.getContext("2d")!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const material = new MeshBasicMaterial({ map: texture });
  function draw(state: number) {
    c.fillStyle = "#081818";
    c.fillRect(0, 0, 768, 384);
    c.strokeStyle = "#1a3634";
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i < 768; i += 24) {
      c.moveTo(i, 0);
      c.lineTo(i, 384);
      c.moveTo(0, i);
      c.lineTo(768, i);
    }
    c.stroke();
    c.fillStyle = "#ffd898";
    c.font = "17px monospace";
    c.fillText(
      ["01   /   SELECTED WORK", "02   /   EXPERIENCE", "03   /   EDUCATION", "04   /   RESEARCH"][
        state
      ]!,
      28,
      37,
    );
    c.fillStyle = "#bde4cd";
    c.fillText("M. KHALID", 630, 37);
    c.lineWidth = 1.3;
    for (let i = 0; i < 28; i++) {
      c.strokeStyle = i % 6 === 0 ? "#eab672" : "#99dfc7aa";
      c.beginPath();
      const t = i * 0.083 + state;
      for (let j = 0; j <= 240; j++) {
        const a = (j * Math.PI) / 120;
        const r = 119 + 21 * Math.sin((3 + state) * a + t);
        c.lineTo(
          280 + r * Math.cos(a) * Math.cos(t * 0.54) + 71 * Math.sin(a + t),
          206 + r * Math.sin(a),
        );
      }
      c.stroke();
      c.fillStyle = "#8fb4af";
      c.fillRect(512, 70 + i * 9.8, 20 + 139 * Math.abs(Math.sin(t * 1.3)), 3);
    }
    texture.needsUpdate = true;
  }
  draw(1);
  return { material, draw };
}

export function studio(maps: Maps) {
  const { box, group, mat, timber, slat, light, warm, black, white, brass, finish } =
    workshop(maps);
  group.position.y = studioFloor;
  const rand = random(115);
  const glazing = new MeshStandardMaterial({
    color: 0x85bfc5,
    transparent: true,
    opacity: 0.135,
    roughness: 0.075,
    metalness: 0.47,
    side: DoubleSide,
    depthWrite: false,
  });
  const oak = maps.oak_wood_planks.clone();
  oak.repeat.set(4, 5);
  const floor = mat(0xded1c4, oak);
  const ceiling = mat(0x67422f, maps.dark_wood);
  const fabric = mat(0x29403c);
  const display = instruments();
  // A deep overhang, stepped terrace and open clerestory span both rooms.
  box(black, 0, -0.4, 75, 18.4, 0.62, 20);
  box(floor, 0, -0.07, 75, 18.6, 0.14, 20);
  box(black, 0, 5.34, 75.7, 19.6, 0.34, 20.3);
  box(ceiling, 0, 5.13, 75.7, 19.5, 0.11, 20.25);
  box(warm, 0, 5.13, 65.61, 19.46, 0.043, 0.058);
  for (let i = -22; i <= 22; i++) {
    box(timber, i * 0.43, 5.025, 75.7, 0.084, 0.19, 20.33);
    if (!(i % 4)) box(light, i * 0.43 + 0.09, 4.986, 75.7, 0.045, 0.028, 20.17);
  }
  for (const d of [68, 84]) {
    const center = d === 68 ? 0 : 3.55;
    for (const side of [-1, 1]) {
      const edge = side * 8.55,
        door = center + side * 1.42;
      const size = Math.abs(edge - door);
      box(glazing, (door + edge) / 2, 2.53, d, size, 5.04, 0.034);
      for (let i = 0; i < size; i += 2.36) {
        const x = door + side * i;
        box(black, x, 2.52, d, 0.11, 5.04, 0.21);
        if (!i) {
          box(timber, x, 1.68, d, 0.32, 3.36, 0.49);
          box(light, x - side * 0.165, 1.68, d - 0.075, 0.038, 3.32, 0.12);
        }
      }
    }
    box(black, 0, 3.4, d, 17.2, 0.19, 0.26);
    box(glazing, center, 4.28, d, 2.79, 1.58, 0.024);
    box(slat, center, 3.4, d, 3.23, 0.29, 0.52);
    for (let i = 0; i < 21; i++)
      box(timber, (d === 68 ? 4.3 : -8.33) + i * 0.193, 2.5, d - 0.26, 0.063, 5, 0.33);
  }
  for (const side of [-1, 1]) {
    const x = 8.55 * side;
    box(glazing, x, 2.5, 76, 0.041, 5, 16);
    for (let i = 0; i <= 8; i++) {
      const d = 68 + 2 * i;
      box(black, x, 2.5, d, 0.23, 5, 0.144);
      box(timber, x - side * 0.155, 2.5, d, 0.095, 5, 0.21);
    }
    box(black, x, 3.4, 76, 0.25, 0.15, 16.3);
    box(slat, x, 0.12, 76, 0.34, 0.24, 16.3);
  }
  // Reading wall, recessed backlighting, individual spines and stacked volumes.
  const bindings = [0x354043, 0x965f36, 0xbfb295, 0x84755a, 0x923d2a, 0x34463e, 0x8b8c78].map((v) =>
    mat(v),
  );
  function shelf(x: number, d: number, width: number) {
    box(ceiling, x, 1.88, d + 0.28, width, 3.76, 0.13);
    for (let row = 0; row < 7; row++) {
      const y = 0.38 + 0.544 * row;
      box(slat, x, y, d, width, 0.059, 0.54);
      box(warm, x, y - 0.04, d - 0.12, width, 0.022, 0.028);
      if (row === 6) break;
      for (let j = 0; j < width - 0.21;) {
        const w = 0.043 + rand() * 0.082,
          h = 0.29 + rand() * 0.165;
        if (rand() > 0.127) {
          const bx = x - width / 2 + j + 0.15;
          box(
            bindings[Math.floor(rand() * bindings.length)]!,
            bx,
            y + h * 0.5 + 0.04,
            d,
            w,
            h,
            0.35,
          );
          if (rand() > 0.6) box(brass, bx, y + 0.116, d - 0.179, w * 0.76, 0.012, 0.008);
        }
        j += w + 0.012;
      }
    }
    for (let i = -1; i <= 1; i++) box(timber, x + i * width * 0.5, 1.88, d, 0.096, 3.76, 0.57);
  }
  shelf(-3.28, 83.5, 7.9);
  shelf(6.76, 83.5, 2.88);
  // Island supporting hand-cut study models and a brass orrery.
  box(fabric, 3.64, 0.52, 74.45, 3.25, 1.04, 1.8);
  box(timber, 3.64, 1.08, 74.45, 3.45, 0.108, 1.95);
  box(light, 3.64, 1, 73.537, 3.24, 0.03, 0.03);
  for (let i = 0; i < 20; i++) {
    const h = 0.14 + rand() * 0.54;
    box(
      white,
      2.35 + (i % 5) * 0.24,
      1.14 + h * 0.5,
      73.86 + Math.floor(i / 5) * 0.35,
      0.2,
      h,
      0.32,
    );
  }
  for (let i = 0; i < 6; i++) {
    const hoop = new Mesh(new TorusGeometry(0.48 + i * 0.047, 0.013, 7, 60), brass);
    hoop.rotation.set(0.2 + i * 0.36, 0.58 + i * 0.27, 0.13);
    hoop.position.set(4.26, 1.96, -74.4);
    group.add(hoop);
  }
  const globe = new Mesh(new SphereGeometry(0.19, 24, 16), light);
  globe.position.set(4.26, 1.96, -74.4);
  group.add(globe);
  // The desk faces the visitor's curving path, with the valley behind.
  const rotation = 0.96;
  function desk(
    material: Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    angle = 0,
  ) {
    return box(
      material,
      -5.14 + x * Math.cos(rotation) + z * Math.sin(rotation),
      y,
      74.4 + x * Math.sin(rotation) - z * Math.cos(rotation),
      w,
      h,
      l,
      rotation + angle,
    );
  }
  desk(fabric, 0, 0.013, 0.37, 5, 0.023, 3.15);
  desk(timber, 0, 0.855, 0, 4.15, 0.099, 1.31);
  for (const x of [-1.77, 1.77]) {
    desk(black, x, 0.428, 0, 0.095, 0.87, 1.15);
    desk(brass, x, 0.08, 0, 0.105, 0.024, 1.16);
  }
  for (const sign of [-1, 1]) {
    const x = sign * 0.858;
    desk(black, x, 1.25, -0.21, 0.07, 0.7, 0.086);
    desk(black, x, 0.935, -0.2, 0.44, 0.052, 0.32);
    desk(black, x, 1.63, -0.24, 1.72, 0.962, 0.09, -sign * 0.13);
    desk(display.material, x, 1.63, -0.184, 1.67, 0.903, 0.022, -sign * 0.13);
  }
  desk(black, 0, 0.922, 0.4, 0.9, 0.032, 0.265);
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 5; j++)
      desk(fabric, (i - 6.5) * 0.062, 0.945, 0.31 + j * 0.044, 0.055, 0.015, 0.036);
  desk(white, 0.69, 0.93, 0.35, 0.11, 0.062, 0.16);
  desk(brass, -1.93, 1.42, 0, 0.036, 1.07, 0.036);
  desk(brass, -1.73, 1.956, 0, 0.43, 0.046, 0.048);
  desk(light, -1.57, 1.89, 0, 0.31, 0.07, 0.24);
  desk(fabric, 0.8, 0.51, 1.22, 0.7, 0.17, 0.69);
  desk(fabric, 0.8, 0.904, 1.54, 0.75, 0.84, 0.123);
  for (const side of [-1, 1]) {
    desk(timber, 0.8 + side * 0.37, 0.67, 1.24, 0.055, 0.37, 0.055);
    desk(timber, 0.8 + side * 0.37, 0.842, 1.24, 0.068, 0.063, 0.52);
    for (const end of [-1, 1])
      desk(black, 0.8 + side * 0.28, 0.256, 1.22 + end * 0.24, 0.05, 0.51, 0.05);
  }
  // Suspended spun-brass lamps.
  for (const [x, z] of [
    [-4.6, -74],
    [4, -74],
    [0.9, -79.4],
  ] as const) {
    const lamp = new Mesh(new CylinderGeometry(0.09, 0.55, 0.29, 40), brass);
    const disk = new Mesh(new CylinderGeometry(0.53, 0.53, 0.022, 40), light);
    lamp.position.set(x, 3.54, z);
    disk.position.set(x, 3.392, z);
    group.add(lamp, disk);
    box(black, x, 4.35, -z, 0.017, 1.71, 0.017);
  }
  const lamp = new PointLight(0xffb06a, 18, 10, 1.65);
  lamp.position.set(-4, 2.89, -73.4);
  const fill = new PointLight(0xffb66b, 27, 11, 1.68);
  fill.position.set(0.1, 2.67, -80.5);
  group.add(lamp, fill);
  finish();
  return { group, draw: display.draw };
}
