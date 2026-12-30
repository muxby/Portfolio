import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  CanvasTexture,
  CircleGeometry,
  BoxGeometry,
  Mesh,
  MeshPhysicalMaterial,
  Group,
  MeshStandardMaterial,
  MeshBasicMaterial,
  PlaneGeometry,
  PointLight,
  SRGBColorSpace,
  Vector3,
  type Material,
} from "three";
import { ground } from "./valley";
import { coating, workshop, type Finishes, type Point } from "./joinery";
import {
  trackEnd,
  frontAxle,
  smooth,
  carriage,
  railDistance,
  railFrame,
  railLength,
  halt,
} from "./route";

type Shop = ReturnType<typeof workshop>;
const gauge = 0.94,
  tyre = 0.185;

// Centre, tangent and lateral offsets are measured on the same curve. In
// particular the inside rail becomes shorter on each bend.
function offset(d: number, side: number, lift: number): Point {
  const frame = railFrame(d);
  return [frame.x + side * Math.cos(frame.yaw), frame.y + lift, d + side * Math.sin(frame.yaw)];
}
function place(group: Group, d: number) {
  const f = railFrame(d);
  group.position.set(f.x, f.y, -d);
  group.rotation.y = f.yaw;
  return group;
}

// Sweep the iron web and subtly crowned running surface along each rail.
// Keeping the two finishes separate leaves a worn highlight on the head.
function railStrip(side: number, length: number, profile: Point2D[]) {
  const points: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const steps = Math.ceil(length / 0.14);
  const stride = profile.length;
  for (let i = 0; i <= steps; i++) {
    const t = (length * i) / steps;
    const d = railDistance(t);
    for (const [j, [dx, h]] of profile.entries()) {
      const [x, y, z] = offset(d, side * gauge * 0.5 + dx, h);
      points.push(x, y, -z);
      uv.push(j * 0.025, t * 0.48);
      if (i && j) {
        const a = i * stride + j;
        indices.push(a - stride - 1, a - stride, a - 1, a - 1, a - stride, a);
      }
    }
  }
  const g = new BufferGeometry();
  g.setIndex(indices);
  g.setAttribute("position", new Float32BufferAttribute(points, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
type Point2D = [number, number];
function permanentWay(s: Shop) {
  const { black, post, box, round, shade } = s;
  const steel = new MeshStandardMaterial({
    color: 0x808582,
    metalness: 0.61,
    roughness: 0.49,
  });
  const length = railLength(trackEnd);
  for (let t = 0.08; t < length; t += 0.58) {
    const d = railDistance(t);
    const { x, y, yaw, slope } = railFrame(d);
    const tie = box(
      post,
      x,
      y + 0.026,
      d,
      1.52 + 0.04 * Math.sin(t * 7),
      0.099,
      0.184,
      yaw + 0.009 * Math.cos(t),
    );
    tie.rotation.set(slope, tie.rotation.y, 0, "YXZ");
    shade(x, y + 0.005, d, 2.07, 0.53, yaw).rotation.set(slope, yaw, 0, "YXZ");
    for (const side of [-1, 1]) {
      const [u, v, w] = offset(d, (side * gauge) / 2, 0.082);
      box(black, u, v, w, 0.22, 0.016, 0.137, yaw);
      for (const dx of [-0.082, 0.082]) {
        round(black, ...offset(d, (side * gauge) / 2 + dx, 0.101), 0.017, 0.026, 0.017, 6);
      }
    }
  }
  for (const side of [-1, 1]) {
    const web: Point2D[] = [
      [-0.054, 0.089],
      [-0.053, 0.098],
      [-0.011, 0.109],
      [-0.009, 0.143],
      [-0.027, 0.156],
      [0.027, 0.156],
      [0.009, 0.143],
      [0.011, 0.109],
      [0.053, 0.098],
      [0.054, 0.089],
    ];
    const head: Point2D[] = [
      [-0.027, 0.154],
      [-0.026, 0.177],
      [-0.021, 0.182],
      [0, 0.184],
      [0.021, 0.182],
      [0.026, 0.177],
      [0.027, 0.154],
    ];
    s.add(black, railStrip(side, length, web), 0, 0, 0);
    s.add(steel, railStrip(side, length, head), 0, 0, 0);
  }
}

function enamel(text: string, number: string, letteringOnly = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const c = canvas.getContext("2d")!;
  const paint = c.createLinearGradient(0, 0, 1024, 256);
  paint.addColorStop(0, "#152d28");
  paint.addColorStop(0.5, "#24433a");
  paint.addColorStop(1, "#101e1b");
  c.fillStyle = paint;
  c.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 2800; i++) {
    const x = (i * 73.13) % 1024,
      y = (i * 43.7) % 256;
    c.fillStyle = i % 3 ? "#162d251c" : "#b7a17c21";
    c.fillRect(x, y, 1 + (i % 4), 1);
  }
  if (letteringOnly) c.clearRect(0, 0, 1024, 256);
  c.fillStyle = c.strokeStyle = "#ebc789";
  for (const edge of [9, 19]) {
    c.lineWidth = edge === 9 ? 6 : 2;
    c.strokeRect(edge, edge, 1024 - 2 * edge, 256 - 2 * edge);
  }
  c.textAlign = "center";
  c.font = "bold 35px Georgia, serif";
  c.letterSpacing = "8px";
  c.fillText(number, 512, 79);
  c.font = "104px Georgia, serif";
  c.fillStyle = "#fff0c9";
  c.fillText(text, 512, 191, 922);
  for (const x of [49, 975])
    for (const y of [44, 212]) {
      c.beginPath();
      c.arc(x, y, 6, 0, Math.PI * 2);
      c.fill();
    }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return new MeshStandardMaterial({
    map,
    alphaTest: letteringOnly ? 0.4 : 0,
    roughness: 0.71,
    metalness: 0.18,
    envMapIntensity: 0.35,
  });
}

const fixtures = new WeakMap<Shop, Vector3[]>();
const halos = new WeakMap<Shop, MeshBasicMaterial>();
const lanternIron = new WeakMap<Shop, MeshStandardMaterial>();
function lamp(s: Shop, x: number, y: number, d: number) {
  if (!fixtures.has(s)) fixtures.set(s, []);
  fixtures.get(s)!.push(new Vector3(x, y, -d));
  let glow = halos.get(s);
  if (!glow) {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const ctx = c.getContext("2d")!;
    const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    gradient.addColorStop(0, "#ffc16baf");
    gradient.addColorStop(0.24, "#ff924724");
    gradient.addColorStop(0.65, "#f5883a08");
    gradient.addColorStop(1, "#f5883a00");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
    glow = new MeshBasicMaterial({
      map: new CanvasTexture(c),
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    // With additive blending the normal fog colour looks like a light
    // floating in empty air. Extinguish bloom before the housing fades.
    glow.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <fog_fragment>",
        `#ifdef USE_FOG
          gl_FragColor.a *= 1.0 - smoothstep(6.0, 13.0, vFogDepth);
        #endif`,
      );
    };
    halos.set(s, glow);
  }
  s.add(glow, new PlaneGeometry(0.62, 0.62), x, y, d);
  let iron = lanternIron.get(s);
  if (!iron) {
    iron = new MeshStandardMaterial({
      color: 0x3d3326,
      roughness: 0.7,
      metalness: 0.42,
      emissive: 0x3b210e,
      emissiveIntensity: 0.11,
    });
    lanternIron.set(s, iron);
  }
  s.round(iron, x, y - 0.115, d, 0.09, 0.055, 0.068);
  s.round(s.brass, x, y - 0.08, d, 0.072, 0.018);
  // Ribbed chimney, luminous mantle and concentric spun brass ferrules.
  s.round(s.warm, x, y, d, 0.033, 0.148, 0.036, 32);
  s.ball(s.light, x, y - 0.008, d, 0.043).scale.y = 1.48;
  for (const level of [-0.074, -0.056, 0.058, 0.075])
    s.ring(s.brass, x, y + level, d, 0.064, 0.0035).rotation.x = Math.PI / 2;
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4;
    s.round(iron, x + 0.063 * Math.sin(a), y, d + 0.063 * Math.cos(a), 0.002, 0.148);
    s.ball(s.brass, x + 0.078 * Math.sin(a), y - 0.114, d + 0.078 * Math.cos(a), 0.005);
  }
  s.ring(s.brass, x, y + 0.081, d, 0.108, 0.004).rotation.x = Math.PI / 2;
  s.round(iron, x, y + 0.161, d, 0.051, 0.018, 0.046);
  s.round(s.brass, x, y - 0.146, d, 0.057, 0.009, 0.072);
  s.round(iron, x, y + 0.112, d, 0.115, 0.076, 0.052);
  s.round(s.brass, x, y + 0.171, d, 0.039, 0.046);
  s.ring(s.black, x, y + 0.232, d, 0.049, 0.007);
  for (const side of [-1, 1]) {
    s.round(iron, x + side * 0.07, y, d, 0.011, 0.172);
    s.round(iron, x, y, d + side * 0.068, 0.009, 0.166);
  }
}

function axle(s: Shop) {
  s.round(s.black, 0, 0, 0, 0.043, 1.24).rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    const x = (side * gauge) / 2;
    s.round(s.black, x, 0, 0, tyre, 0.087, tyre, 36).rotation.z = Math.PI / 2;
    s.round(s.black, x - side * 0.048, 0, 0, tyre + 0.025, 0.016, tyre + 0.025, 36).rotation.z =
      Math.PI / 2;
    s.ring(s.brass, x + side * 0.042, 0, 0, 0.13, 0.008).rotation.y = Math.PI / 2;
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      s.round(
        s.brass,
        x + side * 0.05,
        0.092 * Math.cos(a),
        0.092 * Math.sin(a),
        0.013,
        0.02,
        0.013,
        6,
      ).rotation.z = Math.PI / 2;
    }
  }
  return s.finish();
}

function trolley(maps: Finishes) {
  const s = workshop(maps);
  const { box, round, ring, black, brass, post, slat } = s;
  const teal = coating(maps, "steel", 0x287675, 0.84, 0.32, 0.52);
  const base = coating(maps, "aged", 0x995535, 1.08);
  const frame = new Group();
  const axle1 = axle(workshop(maps)),
    axle2 = axle1.clone();
  for (const [i, obj] of [axle1, axle2].entries()) {
    obj.position.set(0, 0.184 + tyre, i === 0 ? 0.54 : -frontAxle);
    frame.add(obj);
  }
  box(black, 0, 0.505, 0.12, 1.38, 0.17, 2.04);
  for (let i = 0; i < 10; i++) box(post, 0, 0.625, i * 0.196 - 0.757, 1.36, 0.074, 0.19);
  box(black, 0, 0.31, -1.016, 0.88, 0.066, 0.252);
  for (const sign of [-1, 1]) {
    const x = sign * 0.676;
    box(black, sign * 0.39, 0.42, -0.96, 0.06, 0.28, 0.065);
    box(teal, x, 0.86, 0.097, 0.056, 0.58, 2.012);
    for (let i = 0; i < 4; i++)
      box(base, x - sign * 0.045, 0.726 + 0.118 * i, 0.102, 0.04, 0.11, 1.982);
    box(brass, x, 1.144, 0.097, 0.076, 0.019, 2.032);
    box(slat, x, 1.179, 0.097, 0.099, 0.063, 2.045, 0, 0.018);
    for (const d of [-0.85, -0.15, 0.45, 1.044]) {
      box(black, x, 0.858, d, 0.117, 0.682, 0.088);
      for (const y of [0.62, 0.886, 1.14]) {
        round(brass, x + sign * 0.062, y, d, 0.016, 0.023, 0.016, 6).rotation.z = Math.PI / 2;
      }
    }
    // Cast corner shoes and the grab rails on either side of the open step.
    box(teal, x, 0.874, -0.915, 0.13, 0.64, 0.035);
    for (const y of [0.612, 0.747, 1.034, 1.144]) s.ball(brass, x, y, -0.934, 0.015);
    s.line(
      brass,
      0.02,
      [x, 0.914, -0.94],
      [x, 1.2, -0.986],
      [x, 1.332, -0.803],
      [x, 1.337, -0.483],
      [x, 1.19, -0.356],
    );
    for (const d of [-0.54, frontAxle]) {
      box(black, x, 0.391, d, 0.094, 0.164, 0.25);
      round(brass, x, 0.39, d, 0.054, 0.114, 0.054, 8).rotation.z = Math.PI / 2;
    }
  }
  // Brake spindle and six-spoke wheel set to the left of the folding gate.
  box(teal, -0.557, 0.941, 0.788, 0.158, 0.592, 0.148);
  round(brass, -0.557, 1.236, 0.74, 0.04, 0.245).rotation.x = Math.PI / 2;
  ring(black, -0.557, 1.236, 0.619, 0.15, 0.019);
  for (let i = 0; i < 3; i++)
    box(brass, -0.557, 1.236, 0.619, 0.296, 0.018, 0.02).rotation.z = (i * Math.PI) / 3;
  round(base, -0.695, 1.236, 0.569, 0.018, 0.105).rotation.x = Math.PI / 2;
  box(teal, 0.6, 0.989, 1.023, 0.23, 0.613, 0.24);
  lamp(s, 0.584, 1.446, 1.011);
  const light = new PointLight(0xffad47, 1.12, 2.6, 1.86);
  light.position.set(0.52, 1.462, -0.86);
  frame.add(light);
  const gate = workshop(maps);
  for (let j = 0; j < 4; j++) gate.box(base, 0.596, 0.731 + 0.122 * j, 0, 1.18, 0.115, 0.063);
  for (const x of [0.052, 0.31, 0.88, 1.137]) {
    gate.box(black, x, 0.92, 0, 0.063, 0.526, 0.081);
    for (const y of [0.716, 1.096]) gate.ball(brass, x, y, -0.046, 0.012);
  }
  gate.box(teal, 0.594, 1.163, 0, 1.214, 0.079, 0.086);
  gate.box(brass, 0.594, 1.205, 0, 1.21, 0.014, 0.08);
  gate.box(slat, 0.594, 1.234, 0, 1.232, 0.056, 0.109, 0, 0.023);
  gate.add(enamel("Nº 07", "RAILWAY"), new PlaneGeometry(0.504, 0.126), 0.594, 1.049, -0.048);
  const door = gate.finish();
  door.position.set(-0.598, 0, -1.151);
  // Soft ambient contact beneath the wheels; follows the cart on every curve.
  s.shade(0, 0.012, 0, 1.72, 2.6);
  frame.add(door, s.finish());
  // The sun map is cached per stretch of forest. A moving caster would
  // leave a second, stationary cart shadow on the track.
  frame.traverse((object) => {
    object.castShadow = false;
  });
  return {
    frame,
    update(d: number, time: number) {
      const { centre, gate, metres } = carriage(d);
      const f = railFrame(centre);
      frame.position.set(f.x, f.y, -centre);
      frame.rotation.set(f.slope, f.yaw, 0, "YXZ");
      axle1.rotation.x = axle2.rotation.x = -metres / tyre;
      door.rotation.y = gate * 1.55;
      light.intensity = 1.07 + 0.053 * Math.sin(time * 7) + 0.035 * Math.cos(time * 17);
    },
  };
}

function station(s: Shop) {
  const { box, post, black, slat, brass } = s;
  for (let j = 0; j < 23; j++) box(post, 2.14, 0.42, -1.99 + j * 0.182, 2.3, 0.095, 0.175);
  for (const x of [1.14, 3.08]) {
    box(slat, x, 0.265, 0, 0.16, 0.22, 4.21);
    for (const d of [-1.71, 0, 1.71]) {
      box(post, x, 1.286, d, 0.167, 3.64, 0.167, 0, 0.015);
      box(black, x, 0.425, d, 0.24, 0.14, 0.24, 0, 0.012);
      s.shade(x, 0.47, d, 0.58, 0.6);
      for (const side of [-1, 1]) s.ball(brass, x + side * 0.106, 0.45, d, 0.02);
      for (const y of [0.53, 2.39, 2.86]) box(black, x, y, d, 0.157, 0.078, 0.157);
      const side = x < 2 ? 1 : -1;
      box(post, x + 0.308 * side, 2.613, d, 0.114, 0.98, 0.124).rotation.z = -side * 0.785;
    }
    box(slat, x, 2.994, 0, 0.186, 0.17, 4.93);
    const side = x < 2 ? 1 : -1;
    for (let j = 0; j < 13; j++)
      box(black, x + side * 0.26, 3.236, -2.296 + j * 0.382, 1.455, 0.078, 0.375).rotation.z =
        side * 0.339;
  }
  box(black, 2.11, 3.514, 0, 0.156, 0.142, 5);
  for (let j = 0; j < 17; j++) box(slat, 3.08, 1.611, -1.57 + j * 0.196, 0.105, 2.26, 0.18);
  for (let j = 0; j < 4; j++) box(post, 2.33 + 0.113 * j, 0.938, 0.1, 0.104, 0.069, 2.884);
  for (const d of [-1.15, 1.15])
    for (const x of [2.335, 2.679]) box(black, x, 0.695, d, 0.07, 0.475, 0.087);
  // Alpha-cut paint reveals the real oak scan between letters and border.
  box(slat, 2.11, 2.648, -1.82, 2.09, 0.554, 0.106, 0, 0.012);
  for (const sign of [-1, 1]) {
    box(brass, 2.11, 2.65 + sign * 0.236, -1.899, 1.99, 0.005, 0.005);
    box(brass, 2.11 + sign * 0.988, 2.65, -1.899, 0.005, 0.472, 0.005);
  }
  for (const sign of [-1, 1]) {
    box(slat, 2.11, 2.65 + sign * 0.258, -1.878, 2.075, 0.035, 0.041);
    box(slat, 2.11 + sign * 1.012, 2.65, -1.878, 0.04, 0.495, 0.041);
    box(black, 2.11 + sign * 0.775, 2.99, -1.823, 0.057, 0.238, 0.058);
    for (const y of [2.485, 2.815]) s.ball(brass, 2.11 + sign * 0.904, y, -1.881, 0.016);
  }
  s.add(enamel("STATION", "FOREST RAILWAY", true), new PlaneGeometry(2, 0.5), 2.11, 2.65, -1.879);
  for (const d of [-1.72, 1.68]) {
    lamp(s, 1.145, 2.064, d - 0.182);
    s.line(black, 0.012, [1.145, 2.313, d - 0.182], [1.145, 2.381, d]);
  }
  const dial = [2.086, 1.94, -1.81] as const;
  s.round(black, ...dial, 0.29, 0.103, 0.29, 40).rotation.x = Math.PI / 2;
  const face = document.createElement("canvas");
  face.width = face.height = 768;
  const ctx = face.getContext("2d")!;
  ctx.translate(384, 384);
  const ivory = ctx.createRadialGradient(-60, -60, 20, 0, 0, 384);
  ivory.addColorStop(0, "#fff7da");
  ivory.addColorStop(0.86, "#eddfba");
  ivory.addColorStop(1, "#968562");
  ctx.fillStyle = ivory;
  ctx.fillRect(-384, -384, 768, 768);
  ctx.fillStyle = ctx.strokeStyle = "#262820";
  for (const radius of [290, 357]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, 2 * Math.PI);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.font = "bold 78px Georgia";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30;
    ctx.save();
    ctx.rotate(a);
    ctx.fillRect(i % 5 ? -2 : -6, -348, i % 5 ? 4 : 12, i % 5 ? 23 : 47);
    ctx.restore();
    if (i % 5 === 0) ctx.fillText(String(i / 5 || 12), 240 * Math.sin(a), -240 * Math.cos(a) + 5);
  }
  ctx.font = "bold 23px Georgia";
  ctx.fillText("FOREST RAILWAY", 0, -109);
  ctx.font = "italic 23px Georgia";
  ctx.fillText("No. 07", 0, 118);
  const map = new CanvasTexture(face);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  s.add(
    new MeshStandardMaterial({ map, roughness: 0.58 }),
    new CircleGeometry(0.27, 80),
    2.086,
    1.94,
    -1.87,
  );
  s.ring(brass, 2.086, 1.94, -1.891, 0.27, 0.021);
  s.ring(black, 2.086, 1.94, -1.901, 0.253, 0.005);
  s.ring(brass, 2.086, 1.94, -1.88, 0.29, 0.004);
  s.round(black, 2.086, 2.318, -1.81, 0.025, 0.29);
  for (const h of [2.238, 2.337]) s.round(brass, 2.086, h, -1.81, 0.044, 0.022);
  s.add(
    new MeshPhysicalMaterial({
      color: 0xc9e6ee,
      transparent: true,
      opacity: 0.073,
      roughness: 0.12,
      clearcoat: 1,
      depthWrite: false,
    }),
    new CircleGeometry(0.254, 64),
    2.086,
    1.94,
    -1.907,
  );
  s.ball(brass, 2.086, 1.94, -1.902, 0.015);
  const platform = place(s.finish(), halt.d);
  const hands = [
    [0.014, 0.153],
    [0.009, 0.218],
    [0.004, 0.235],
  ].map(([w, l], i) => {
    const length = l!;
    const hand = new Mesh(
      new BoxGeometry(w!, length + 0.04, 0.004).translate(0, (length - 0.04) / 2, 0),
      new MeshStandardMaterial({ color: i === 2 ? 0xb33419 : 0x171c1d, roughness: 0.45 }),
    );
    hand.position.set(2.086, 1.94, 1.879 + i * 0.008);
    platform.add(hand);
    return hand;
  });
  return Object.assign(platform, {
    tick(now: Date) {
      const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
      const minutes = now.getMinutes() + seconds / 60;
      hands[0]!.rotation.z = (-(now.getHours() + minutes / 60) * Math.PI) / 6;
      hands[1]!.rotation.z = (-minutes * Math.PI) / 30;
      hands[2]!.rotation.z = (-seconds * Math.PI) / 30;
    },
  });
}

function viaduct(s: Shop, stone: Material) {
  const { box, post } = s;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      box(stone, side * 2, 0.165 + i * 0.346, 0, 0.89, 0.337, 1.52, 0, 0.027);
      box(stone, side * 2.97, 0.165 + i * 0.346, 0, 1.048, 0.337, 1.46, 0, 0.022);
    }
    box(stone, side * 2, 2.41, 0, 1.12, 0.214, 1.7);
    lamp(s, side * 1.851, 1.893, -0.904);
    box(s.black, side * 1.851, 1.722, -0.838, 0.221, 0.068, 0.285);
    // Staggered spandrel masonry behind the arch stones.
    for (let i = 0; i < 7; i++) {
      const y = 2.626 + i * 0.316;
      const edge = Math.sqrt(Math.max(0, 1.99 ** 2 - (y - 2.5) ** 2));
      const joint = 2.58 + (i % 2) * 0.33;
      box(stone, side * (edge + joint) * 0.5, y, 0, joint - edge, 0.311, 1.411, 0, 0.018);
      box(stone, side * (joint + 3.48) * 0.5, y, 0, 3.48 - joint, 0.311, 1.405, 0, 0.018);
    }
  }
  for (let i = -9; i <= 9; i++) {
    const a = (i * Math.PI) / 19;
    const r = 1.913;
    box(
      stone,
      r * Math.sin(a),
      2.5 + r * Math.cos(a),
      0,
      0.349,
      i === 0 ? 0.967 : 0.716,
      i === 0 ? 1.778 : 1.53,
      0,
      0.026,
    ).rotation.z = -a;
  }
  for (let j = -6; j <= 6; j++) {
    box(stone, j * 0.863, 4.823, 0, 0.853, 0.242, 1.854);
    box(post, j * 0.863, 5.365, 0, 0.098, 0.933, 0.096);
  }
  box(post, 0, 5.76, 0, 11, 0.09, 0.114);
  return place(s.finish(), 110.25);
}

function gallery(s: Shop) {
  const { box, post, black } = s;
  for (let j = 0; j <= 6; j++) {
    const z = -3.9 + j * 1.3;
    for (const k of [-1, 1]) {
      box(post, k * 1.48, 1.367, z, 0.208, 4.07, 0.27);
      box(black, k * 1.48, 2.514, z, 0.224, 0.159, 0.296);
      box(post, k * 1.047, 2.922, z, 0.149, 1.394, 0.19).rotation.z = k * 0.784;
      if (j < 6)
        box(post, k * 1.519, 1.582, z + 0.65, 0.157, 3.16, 0.156).rotation.x =
          j % 2 ? 0.414 : -0.414;
    }
    box(post, 0, 3.407, z, 3.701, 0.258, 0.267);
    if (j % 2 === 0) {
      lamp(s, 0, 2.898, z);
      s.round(black, 0, 3.206, z, 0.013, 0.169);
    }
  }
  for (let i = 0; i < 24; i++) box(s.slat, 0, 3.582, -4.1 + i * 0.35, 3.68, 0.123, 0.278);
  for (const k of [-1, 1]) box(post, k * 1.405, 3.217, 0, 0.182, 0.162, 8.67);
  return place(s.finish(), 118);
}

function signals(s: Shop) {
  let last: Point | undefined;
  for (const d of [99, 104, 109, 114, 119, 124, 129, 133]) {
    const [x, , z] = offset(d, -2.29, 0);
    const y = ground(x, z);
    s.round(s.post, x, y + 2.42, z, 0.112, 4.84, 0.071, 14);
    s.round(s.black, x, y + 0.1, z, 0.153, 0.52, 0.12, 12);
    s.shade(x, y + 0.014, z, 0.76, 0.76);
    s.box(s.post, x, y + 4.376, z, 1.17, 0.095, 0.09);
    s.round(s.black, x, y + 4.065, z, 0.092, 0.062);
    for (const side of [-1, 1])
      s.line(s.black, 0.016, [x, y + 4.065, z], [x + side * 0.372, y + 4.339, z]);
    for (const k of [-1, 1]) {
      s.round(s.white, x + k * 0.454, y + 4.498, z, 0.055, 0.164);
      s.round(s.black, x + k * 0.454, y + 4.458, z, 0.063, 0.045);
    }
    const next: Point = [x + 0.454, y + 4.543, z];
    if (last)
      s.line(
        s.black,
        0.012,
        last,
        [(x + 0.454 + last[0]) / 2, (next[1] + last[1]) / 2 - 0.29, (z + last[2]) / 2],
        next,
      );
    last = next;
    if (d !== 99 && d !== 129) continue;
    s.box(s.black, x, y + 2.312, z - 0.079, 0.303, 0.733, 0.143);
    s.round(s.black, x, y + 2.683, z - 0.079, 0.158, 0.143).rotation.x = Math.PI / 2;
    for (const k of [-1, 1]) {
      const mat = k < 0 ? new MeshBasicMaterial({ color: 0x60f4ac }) : s.black;
      s.ring(s.brass, x, y + 2.351 + 0.173 * k, z - 0.171, 0.105, 0.015);
      s.ball(mat, x, y + 2.351 + 0.173 * k, z - 0.173, 0.09);
    }
    s.box(s.mat(0xb5331e), x + 0.49, y + 3.16, z - 0.117, 1.26, 0.205, 0.064).rotation.z = 0.363;
    s.box(s.white, x + 0.891, y + 3.314, z - 0.117, 0.114, 0.21, 0.073).rotation.z = 0.363;
  }
}

function lanternWalk(s: Shop, stone: Material) {
  for (const [i, d] of [133, 136.8, 140.6, 145.6, 149.1].entries()) {
    const k = i % 2 === 0 ? 1 : -1;
    const [x, , z] = offset(d, 1.716 * k, 0);
    const y = ground(x, z);
    s.shade(x, y + 0.018, z, 1.12, 1.12);
    for (let j = 0; j < 4; j++)
      s.box(stone, x, y + 0.172 * j, z, 0.536 - 0.06 * j, 0.176, 0.536 - 0.06 * j, j * 0.046);
    s.round(s.black, x, y + 1.48, z, 0.063, 1.89, 0.037);
    s.line(
      s.black,
      0.025,
      [x, y + 2.205, z],
      [x - k * 0.18, y + 2.42, z],
      [x - k * 0.409, y + 2.482, z],
      [x - k * 0.586, y + 2.383, z],
      [x - k * 0.535, y + 2.302, z],
    );
    lamp(s, x - k * 0.533, y + 2.04, z);
    s.ring(s.brass, x, y + 2.431, z, 0.068, 0.014);
  }
}

export function railway(maps: Finishes) {
  const group = new Group();
  const s = workshop(maps);
  const stone = coating(maps, "concrete", 0x949083, 1.21, 0, 1.65);
  permanentWay(s);
  signals(s);
  lanternWalk(s, stone);
  const car = trolley(maps);
  const platformShop = workshop(maps),
    archShop = workshop(maps),
    shedShop = workshop(maps);
  const platform = station(platformShop),
    arch = viaduct(archShop, stone),
    shed = gallery(shedShop);
  group.add(s.finish(), car.frame);
  // Only fixed structures participate in the baked forest sunlight.
  const structures = new Group();
  structures.add(platform, arch, shed);
  // Share two local lights among the fixed lanterns. Use the authored
  // fixture positions, including the rotation of the bridge and platform.
  const lamps = fixtures.get(s)!;
  for (const [shop, structure] of [
    [platformShop, platform],
    [archShop, arch],
    [shedShop, shed],
  ] as const) {
    structure.updateMatrix();
    for (const position of fixtures.get(shop)!) lamps.push(position.applyMatrix4(structure.matrix));
  }
  lamps.sort((a, b) => b.z - a.z);
  const lights = [new PointLight(0xffbc72, 0, 5.6, 2), new PointLight(0xffbc72, 0, 5.6, 2)];
  group.add(...lights);
  // Each light fades to zero before being reassigned, including in reverse.
  const pools = lamps.map((position, i) => ({
    position,
    light: lights[i % 2]!,
    before: Math.min(8, ((lamps[i - 2]?.z ?? Infinity) - position.z) / 2),
    after: Math.min(8, (position.z - (lamps[i + 2]?.z ?? -Infinity)) / 2),
  }));
  return {
    group,
    structures,
    update(d: number, time: number) {
      group.visible = structures.visible = d > 68 && d < 157;
      if (!group.visible) return;
      platform.visible = d < 112;
      if (platform.visible) platform.tick(new Date());
      arch.visible = d > 78 && d < 127;
      shed.visible = d > 82 && d < 139;
      for (const light of lights) light.intensity = 0;
      for (const { light, position, before, after } of pools) {
        const delta = d + position.z;
        if (delta <= -before || delta >= after) continue;
        const t = Math.abs(delta) / (delta < 0 ? before : after);
        light.position.copy(position);
        light.position.z += 0.14;
        light.position.y -= 0.1;
        light.intensity =
          (3.18 + 0.065 * Math.sin(time * 2.9 + position.z) + 0.03 * Math.cos(time * 6.8)) *
          (1 - smooth(t, 0.32, 1));
      }
      car.update(d, time);
    },
  };
}
