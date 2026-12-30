import { boot, portrait, trouser, uniform, type PatrolMaps } from "./patrolSurfaces";
import { sleeve } from "./patrolSleeves";
import { joint, span, type Gait } from "./patrolMotion";
import {
  Bone,
  BufferGeometry,
  Color,
  CylinderGeometry,
  TorusGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { random } from "./materials";

// Dimensions in metres. Merge rigid pieces by joint so the two sentries
// keep a small draw count while their heads and upper bodies move.
export function sentry(helmet: boolean, maps: PatrolMaps) {
  const root = new Group(),
    chest = new Group(),
    head = new Group();
  const pelvis = new Bone();
  pelvis.name = "pelvis";
  root.add(pelvis);
  root.add(chest);
  chest.add(head);
  head.position.set(0, 0.577, 0.039);
  head.add(portrait(helmet, maps));
  chest.add(uniform(helmet, maps.gear));
  const rng = random(helmet ? 76 : 17);
  const cloth = helmet ? 0x475754 : 0x504334,
    vest = helmet ? 0x393e32 : 0x363227;
  const black = 0x1c1c19,
    steel = 0x333633,
    web = 0x66604b;
  const parts: BufferGeometry[] = [];
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.83,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float finishType; varying float vFinish; varying vec3 vLocal;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vFinish=finishType; vLocal=position;",
      );
    shader.fragmentShader = "varying float vFinish; varying vec3 vLocal;\n" + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      [
        "#include <color_fragment>",
        "float grain=fract(sin(dot(floor(vLocal*640.),vec3(17.73,41.82,12.83)))*1236.63);",
        "float weave=sin(vLocal.y*2310.)*sin((vLocal.x+vLocal.z)*1750.);",
        "float nearDetail=1.-smoothstep(.0006,.003,length(fwidth(vLocal)));",
        "diffuseColor.rgb*=1.+nearDetail*((grain-.5)*.19+weave*.095*(1.-vFinish));",
        "if(vFinish<-.5)diffuseColor.rgb*=.93+.1*sin(vLocal.z*710.+sin(vLocal.x*31.)*2.+vLocal.y*520.)+.065*sin(vLocal.y*1350.+vLocal.x*89.);",
      ].join("\n"),
    );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\n roughnessFactor=mix(.79,.34+.14*grain,clamp(vFinish,0.,1.));",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\n metalnessFactor=.46*clamp(vFinish,0.,1.);",
      );
  };
  const walnut = 0x76412a,
    blued = 0x3e4444,
    edge = 0x71746d;
  function paint(g: BufferGeometry, c: number) {
    if (g.index) g = g.toNonIndexed();
    const p = g.getAttribute("position"),
      colors = [];
    const base = new Color(c);
    const surface = c === steel || c === blued || c === edge ? 1 : c === walnut ? -1 : 0;
    g.setAttribute(
      "finishType",
      new Float32BufferAttribute(new Float32Array(p.count).fill(surface), 1),
    );
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);

      const blot =
        Math.sin(51 * x + 8 * Math.sin(15 * y)) +
        Math.sin(57 * y + 19 * z) +
        Math.cos(41 * z + 35 * x);
      const tint = c === cloth ? (blot > 0.85 ? 1.54 : blot < -0.55 ? 0.52 : 1) : 1;
      const brightness = tint * (0.94 + 0.12 * rng());
      colors.push(base.r * brightness, base.g * brightness, base.b * brightness);
    }
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    parts.push(g);
  }
  function box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    r = 0.009,
    angle = 0,
  ) {
    const g = new RoundedBoxGeometry(w, h, l, 1, Math.min(r, w * 0.46, h * 0.46, l * 0.46));
    paint(g.rotateZ(angle).translate(x, y, z), c);
  }
  function oval(c: number, x: number, y: number, z: number, w: number, h: number, l: number) {
    paint(new SphereGeometry(1, 20, 14).scale(w, h, l).translate(x, y, z), c);
  }
  function limb(c: number, a: Vector3, b: Vector3, r: number) {
    const v = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5);
    const g = new SphereGeometry(1, 18, 16).scale(r, v.length() * 0.56 + r * 0.31, r * 0.94);
    g.rotateZ(-Math.atan2(v.x, Math.hypot(v.y, v.z)));
    g.rotateX(Math.atan2(v.z, v.y));
    paint(g.translate(mid.x, mid.y, mid.z), c);
  }
  function finish(parent: Group, pivot = new Vector3()) {
    const mesh = new Mesh(mergeGeometries(parts), material);
    mesh.geometry.translate(-pivot.x, -pivot.y, -pivot.z);
    // The valley uses a baked shadow map. Moving shadows follow the feet instead.
    mesh.receiveShadow = true;
    parent.add(mesh);
    parts.length = 0;
  }
  const V = Vector3;
  const legs = [-1, 1].map((side) => {
    const hip = new Bone(),
      knee = new Group(),
      ankle = new Group();
    root.add(hip, knee, ankle);
    ankle.name = side < 0 ? "left boot" : "right boot";
    hip.name = side < 0 ? "left hip" : "right hip";
    root.add(trouser(helmet, side, maps.legs, { pelvis, hip }));
    knee.add(trouser(helmet, side, maps.legs));
    ankle.add(boot(helmet, maps.legs));
    return { hip, knee, ankle, side };
  });
  // These pieces add depth to the back and sides of the jacket.
  box(vest, 0, 0.277, -0.142, 0.308, 0.34, 0.121, 0.041);
  box(cloth, 0, 0.25, -0.205, 0.276, 0.218, 0.04, 0.016);
  for (const side of [-1, 1]) {
    box(vest, side * 0.179, 0.065, -0.012, 0.071, 0.138, 0.141, 0.017);
    box(web, side * 0.102, 0.291, -0.228, 0.024, 0.292, 0.012, 0.005);
    box(black, side * 0.102, 0.214, -0.236, 0.033, 0.037, 0.015);
  }
  for (let i = 0; i < 4; i++) box(vest, 0, 0.182 + 0.046 * i, -0.227, 0.257, 0.021, 0.01);
  oval(black, 0, 0.562, 0.012, 0.074, 0.083, 0.078);
  finish(chest);

  // The stock bears on the shoulder. All fingers and the rifle share
  // this pivot. Elbows solve to the moving wrists each frame.
  const carry = new Group();
  carry.name = "shouldered rifle";
  chest.add(carry);
  carry.position.set(-0.174, helmet ? 0.43 : 0.461, 0.126);
  const gunY = 0;
  const grip = helmet ? blued : walnut;
  const pivot = new V(-0.296, -0.022, 0.298);
  const arms = [-1, 1].map((side) => {
    const upper = new Group(),
      lower = new Group();
    upper.add(sleeve(true, helmet, maps.gear));
    lower.add(sleeve(false, helmet, maps.gear));
    chest.add(upper, lower);
    const support = side > 0;
    const wrist = support ? new V(0.232, -0.087, 0.259) : new V(-0.119, -0.072, 0.314);
    const leather = 0x292720;
    const fingertip = helmet ? 0x302f28 : 0x9b674a;
    if (support) {
      // Palm cups the underside. The thumb hooks around the far edge.
      oval(leather, 0.243, -0.053, 0.289, 0.065, 0.031, 0.055);
      limb(leather, new V(0.197, -0.033, 0.26), new V(0.258, 0.015, 0.259), 0.016);
      for (let j = 0; j < 4; j++) {
        const x = 0.211 + 0.021 * j,
          y = [0.009, 0.018, 0.014, 0.002][j]!;
        const tip = x + (j - 2) * 0.0032;
        const r = 0.0108 - j * 0.00046;
        limb(leather, new V(x - 0.004, -0.056, 0.304), new V(x, -0.029, 0.337), 0.012);
        limb(leather, new V(x, -0.035, 0.337), new V(tip, y - 0.012, 0.34), r + 0.0008);
        limb(fingertip, new V(tip, y - 0.015, 0.34), new V(tip + 0.001, y, 0.333), r);
        limb(fingertip, new V(tip, y, 0.333), new V(tip + 0.003, y + 0.008, 0.322), r * 0.86);
        oval(helmet ? 0x433e31 : 0xb68062, tip + 0.001, y + 0.004, 0.338, r * 0.54, 0.005, 0.002);
      }
    } else {
      oval(leather, -0.085, -0.079, 0.318, 0.044, 0.047, 0.035);
      for (let j = 0; j < 3; j++) {
        const y = -0.074 - 0.02 * j;
        limb(leather, new V(-0.084, y, 0.337), new V(-0.026, y, 0.326), 0.0118);
        limb(leather, new V(-0.027, y, 0.326), new V(-0.023, y, 0.302), 0.0112);
      }
      // Straight index finger rests along the receiver.
      limb(leather, new V(-0.082, -0.05, 0.339), new V(-0.032, -0.031, 0.333), 0.012);
      limb(leather, new V(-0.033, -0.031, 0.333), new V(0.018, -0.019, 0.335), 0.009);
      limb(fingertip, new V(0.012, -0.019, 0.335), new V(0.037, -0.018, 0.331), 0.0087);
      limb(leather, new V(-0.095, -0.064, 0.285), new V(-0.042, -0.059, 0.266), 0.016);
    }
    oval(leather, wrist.x, wrist.y, wrist.z, 0.041, 0.043, 0.042);
    return { upper, lower, side, wrist: wrist.sub(pivot) };
  });
  const barrel = (c: number, x: number, y: number, r: number, length: number) => {
    paint(
      new CylinderGeometry(r, r, length, 24).rotateZ(Math.PI / 2).translate(x, gunY + y, 0.298),
      c,
    );
  };
  // Tapered stock, stepped metalwork and worn edges on the raised fittings.
  box(grip, -0.196, gunY - 0.012, 0.298, 0.206, 0.079, 0.052, 0.014, 0.085);
  box(black, -0.296, gunY - 0.022, 0.298, 0.014, 0.107, 0.058, 0.005);
  barrel(blued, -0.112, 0.012, 0.023, 0.127);
  box(blued, 0.031, gunY, 0.298, 0.266, 0.077, 0.058, 0.008);
  barrel(steel, 0.048, 0.031, 0.03, 0.241);
  box(grip, 0.251, gunY, 0.298, 0.183, 0.064, 0.062, 0.015);
  barrel(blued, 0.444, 0.009, 0.012, 0.223);
  barrel(steel, 0.541, 0.009, 0.016, 0.062);
  barrel(0x090a09, 0.575, 0.009, 0.009, 0.008);
  for (const x of [0.165, 0.336, 0.446, 0.516, 0.562])
    barrel(edge, x, 0.009, x < 0.35 ? 0.034 : 0.017, 0.006);
  for (let j = 0; j < 4; j++) barrel(black, 0.526 + j * 0.011, 0.009, 0.0164, 0.005);
  box(steel, 0.444, gunY + 0.041, 0.298, 0.013, 0.064, 0.018, 0.003);
  box(blued, -0.058, gunY - 0.087, 0.298, 0.046, 0.135, 0.049, 0.004, -0.22);
  paint(
    new TorusGeometry(0.028, 0.003, 6, 20)
      .scale(1.39, 0.86, 1)
      .translate(0.009, gunY - 0.048, 0.298),
    steel,
  );
  box(blued, 0.109, gunY - 0.11, 0.298, 0.081, 0.156, 0.051, 0.005, 0.24);
  if (!helmet) box(blued, 0.149, gunY - 0.202, 0.298, 0.081, 0.083, 0.051, 0.005, 0.61);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      box(
        steel,
        0.083 + i * 0.016,
        gunY - 0.113,
        0.298 + side * 0.026,
        0.005,
        0.123,
        0.004,
        0.001,
        0.24,
      );
      oval(edge, -0.081 + i * 0.058, gunY - 0.013, 0.298 + side * 0.029, 0.004, 0.004, 0.002);
    }
    box(black, 0.04, gunY + 0.021, 0.298 + side * 0.029, 0.098, 0.019, 0.005);
    box(edge, 0.024, gunY + 0.017, 0.298 + side * 0.032, 0.06, 0.005, 0.003);
  }
  if (helmet) {
    for (let i = 0; i < 12; i++) barrel(steel, 0.172 + i * 0.014, 0, 0.036, 0.006);
    box(steel, 0.021, gunY + 0.1, 0.298, 0.145, 0.019, 0.038);
    for (const x of [-0.043, 0.08]) box(steel, x, gunY + 0.073, 0.298, 0.022, 0.06, 0.034);
    box(steel, 0.421, gunY + 0.042, 0.298, 0.01, 0.08, 0.015, 0.002, -0.56);
  } else {
    barrel(blued, 0.259, 0.04, 0.013, 0.23);
    barrel(walnut, 0.249, 0.042, 0.021, 0.14);
    box(blued, 0.348, gunY + 0.028, 0.298, 0.018, 0.059, 0.026);
  }
  finish(carry, pivot);
  return Object.assign(root, {
    walk(t: number, pose: Gait) {
      const phase = helmet ? 0 : 2.1;
      const stride = pose.stride;
      const swing = Math.sin(stride);
      const sway = -0.027 * Math.sin(stride - 0.22);
      const bounce = 0.016 * Math.cos(stride * 2 - 2.64);
      let height = 0.899 + bounce;
      // Advance the side of the pelvis over the leading leg. Drop the
      // swing hip slightly as weight moves onto the opposite foot.
      const twist = 0.15 * Math.tanh(3.6 * (pose.feet[0]!.point.z - pose.feet[1]!.point.z));
      pelvis.rotation.set(0.035 + bounce * 0.85, twist, -0.066 * Math.sin(stride - 0.22), "YXZ");
      legs.forEach(({ side, hip }, i) => {
        const offset = hip.position.set(side * 0.093, 0, 0).applyQuaternion(pelvis.quaternion);
        const p = pose.feet[i]!.point;
        const lateral = p.x - offset.x - sway;
        const forward = p.z - offset.z;
        const reach = Math.sqrt(Math.max(0, 0.811 ** 2 - lateral ** 2 - forward ** 2));
        height = Math.min(height, p.y - offset.y + reach);
      });
      pelvis.position.set(sway, height, 0);
      chest.position.set(0, 0.035, 0).applyQuaternion(pelvis.quaternion).add(pelvis.position);
      legs.forEach(({ side, hip, knee, ankle }, i) => {
        const start = hip.position.add(pelvis.position);
        const foot = pose.feet[i]!;
        const mid = joint(start, foot.point, new V(side * 0.15, 0, 1), 0.426, 0.389);
        span(hip, start, mid, 0.426);
        span(knee, mid, foot.point, 0.389);
        ankle.position.copy(foot.point);
        ankle.rotation.set(foot.pitch, foot.yaw + 0.065 * side, 0, "YXZ");
      });
      chest.rotation.set(0.083 + 0.014 * Math.cos(2 * stride), -0.14 - 0.65 * twist, 0.032 * swing);
      const breath = Math.sin(1.71 * t + phase);
      carry.rotation.set(
        0.04,
        -(helmet ? 0.49 : 0.68) + 0.024 * swing,
        (helmet ? -0.34 : -0.09) + 0.015 * breath + 0.025 * Math.cos(2 * stride),
        "YXZ",
      );
      carry.updateMatrix();
      for (const { upper, lower, side, wrist } of arms) {
        const shoulder = new V(side * 0.202, 0.437, 0.006);
        const target = wrist.clone().applyMatrix4(carry.matrix);
        const elbow = joint(shoulder, target, new V(side * 0.64, -1, -0.21), 0.31, 0.285);
        span(upper, shoulder, elbow, 0.31);
        span(lower, elbow, target, 0.285);
      }
      head.rotation.set(
        -0.084 + 0.018 * breath,
        0.24 + 0.18 * Math.sin(0.78 * t + phase) + 0.39 * pose.lean,
        -0.021 * swing,
        "YXZ",
      );
    },
  });
}
