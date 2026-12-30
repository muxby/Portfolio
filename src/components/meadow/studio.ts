import {
  CanvasTexture,
  CircleGeometry,
  LatheGeometry,
  SphereGeometry,
  SpotLight,
  DoubleSide,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  SRGBColorSpace,
  Vector2,
} from "three";
import { studioFloor } from "./route";
import { random } from "./materials";
import { retryAsset, retryUrl } from "./assetRetry";
import { workshop, coating, type Finishes, type Point } from "./joinery";

function instruments(index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 406;
  const c = canvas.getContext("2d")!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new MeshPhysicalMaterial({
    color: 0x071414,
    emissive: 0xeafffb,
    emissiveMap: texture,
    emissiveIntensity: 1.38,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.125,
    envMapIntensity: 0.32,
  });
  let graph: HTMLImageElement | undefined;
  let ready: Promise<void> = Promise.resolve();
  if (index === 0) {
    ready = retryAsset(async (attempt) => {
      const image = new Image();
      image.src = retryUrl("/api/public/github-contributions", attempt);
      await image.decode();
      return image;
    })
      .then((image) => {
        graph = image;
        last = -1;
      })
      .catch(() => {
        /* retain the honest unavailable state */
      });
  }
  let last = -1,
    station = -1;
  function draw(state: number, time: number) {
    const tick = index === 0 ? 0 : Math.floor(time * 8);
    // Only the spectrum depends on the role. The filtered contribution
    // graph stays on the same texture until its image actually changes.
    if (last === tick && (index === 0 || station === state)) return;
    last = tick;
    station = state;
    const phase = time * 0.48 + state * 1.7;
    c.fillStyle = "#041319";
    c.fillRect(0, 0, 768, 406);
    c.strokeStyle = "#153334";
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i < 768; i += 24) {
      c.moveTo(i, 54);
      c.lineTo(i, 380);
    }
    for (let i = 54; i < 395; i += 24) {
      c.moveTo(0, i);
      c.lineTo(768, i);
    }
    c.stroke();
    c.font = "bold 18px monospace";
    c.fillStyle = "#ffca86";
    c.fillText(
      index === 0 ? "ACTIVITY" : ["FAST COMPUTING SOCIETY", "NASCON", "PKS"][state]!,
      26,
      35,
    );
    c.fillStyle = "#bde4cd";
    c.fillText("M. KHALID", 632, 35);
    if (!index) {
      c.fillStyle = "#0a1b20";
      c.fillRect(14, 54, 740, 338);
      c.fillStyle = "#deebc2";
      c.font = "bold 29px monospace";
      c.fillText("GITHUB CONTRIBUTIONS", 32, 112);
      c.font = "18px monospace";
      c.fillText("github.com/muxby", 32, 147);
      if (graph) {
        c.save();
        c.filter = "invert(1) hue-rotate(145deg)";
        const scale = Math.min(704 / graph.width, 185 / graph.height);
        c.drawImage(graph, 32, 181, graph.width * scale, graph.height * scale);
        c.restore();
      } else {
        c.fillStyle = "#9fb8b6";
        c.fillText("Contribution graph unavailable / loading", 32, 220);
      }
      texture.needsUpdate = true;
      return;
    } else {
      for (let i = 0; i < 28; i++) {
        c.strokeStyle = i % 9 ? "#7adbd8bb" : "#fec480";
        c.beginPath();
        for (let j = 0; j <= 140; j++) {
          const u = j / 140;
          const z = i * 0.22;
          const height =
            (Math.sin(phase + u * (12 + state) + z) + Math.sin(u * 22 + z * 2 - phase) * 0.55) *
            Math.sin(Math.PI * u);
          c.lineTo(36 + u * 580 + i * 3.2, 191 + i * 5.2 - 65 * height);
        }
        c.stroke();
      }
      c.fillStyle = "#deebc2";
      c.font = "15px monospace";
      c.fillText("SPECTRUM     /     " + (18 + 0.5 * Math.cos(phase)).toFixed(3) + " MHz", 38, 89);
    }
    texture.needsUpdate = true;
  }
  draw(0, 0);
  return { material, draw, ready };
}

function glazing(maps: Finishes) {
  const glass = new MeshPhysicalMaterial({
    color: 0x8babad,
    transparent: true,
    opacity: 0.145,
    depthWrite: false,
    roughness: 0.072,
    metalness: 0.18,
    ior: 1.51,
    specularIntensity: 1,
    envMapIntensity: 1.52,
    normalMap: maps.concrete.normalMap,
    normalScale: new Vector2(0.054, 0.054),
    roughnessMap: maps.steel.roughnessMap,
  });
  // The panes have separate inner and outer faces. Increase reflected
  // light at grazing angles without a full-scene transmission pass.
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
      diffuseColor.a+=.48*grazing+.055*roughnessFactor;
      outgoingLight+=reflectedLight.indirectSpecular*1.3;
      #include <opaque_fragment>`,
    );
  };
  return glass;
}

type Shop = ReturnType<typeof workshop>;
function architecture(shop: Shop, maps: Finishes) {
  const { box, round, black, timber, slat, warm, brass, shade } = shop;
  const glass = glazing(maps);
  const floor = coating(maps, "oak", 0xd4ac8d, 0.715, 0, 1.55);
  const woodShader = floor.onBeforeCompile;
  floor.onBeforeCompile = (shader, renderer) => {
    woodShader.call(floor, shader, renderer);
    shader.uniforms["wear"] = { value: maps.steel.roughnessMap };
    shader.fragmentShader =
      "uniform sampler2D wear;\n" +
      shader.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `
      #include <roughnessmap_fragment>
      roughnessFactor+=.24*(texture2D(wear,vMapUv*vec2(4.,1.6)).g-.57);`,
      );
  };
  const concrete = coating(maps, "concrete", 0xa49889, 1.1);
  const ceiling = coating(maps, "oak", 0x684537, 0.96);
  const rng = random(132);
  // Recessed plinth, stone apron, expansion joints and staggered hardwood.
  box(black, 0, -0.435, 75, 18.3, 0.76, 19.88);
  for (let i = -5; i <= 5; i++) {
    box(concrete, i * 1.683, -0.36, 65.055, 1.674, 0.62, 0.21);
    box(concrete, i * 1.683, -0.36, 84.94, 1.674, 0.62, 0.21);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 12; i++) box(concrete, 9.17 * s, -0.36, 65.83 + i * 1.665, 0.2, 0.63, 1.65);
  for (let row = 0; row < 80; row++) {
    let x = -9.3;
    while (x < 9.295) {
      const length = Math.min(9.3 - x, x === -9.3 ? 0.72 + rng() * 3.6 : 3.3 + rng() * 2);
      box(
        floor,
        x + length * 0.5,
        -0.03 + rng() * 0.0007,
        65.125 + row * 0.25,
        length - 0.003,
        0.06,
        0.247,
        0,
        0.0018,
      );
      x += length;
    }
  }
  box(black, 0, 5.34, 75.7, 19.6, 0.28, 20.3);
  box(ceiling, 0, 5.13, 75.7, 19.5, 0.14, 20.25);
  box(slat, 0, 5.19, 65.55, 19.61, 0.18, 0.114);
  box(black, 0, 5.435, 65.508, 19.68, 0.065, 0.105);
  box(warm, 0, 5.097, 65.542, 19.46, 0.019, 0.038);
  for (let i = -22; i <= 22; i++) {
    const x = i * 0.43;
    box(timber, x, 4.996, 75.7, 0.092, 0.19, 20.33);
    box(black, x, 5.52, 75.7, 0.046, 0.093, 20.35);
    if (!(i % 5)) box(warm, x + 0.064, 4.98, 75.7, 0.022, 0.017, 20.17);
    for (const y of [5.18, 5.32])
      round(black, x, y, 65.487, 0.013, 0.014, 0.013, 8).rotation.x = Math.PI / 2;
  }
  for (const d of [68, 84]) {
    const center = d === 68 ? 0 : 3.55;
    const facing = d === 68 ? 1 : -1;
    for (const side of [-1, 1]) {
      const edge = side * 8.55,
        door = center + side * 1.42;
      const count = Math.ceil(Math.abs(edge - door) / 2.45);
      const spacing = (edge - door) / count;
      for (let i = 0; i < count; i++) {
        const x = door + i * spacing;
        const span = Math.abs(spacing);
        box(black, x, 2.52, d, 0.11, 5.04, 0.21);
        box(slat, x, 2.52, d - 0.118, 0.064, 5.04, 0.035);
        for (const [y, h] of [
          [1.707, 3.207],
          [4.23, 1.45],
        ] as const)
          box(glass, x + spacing / 2, y, d, span - 0.07, h, 0.036);
        box(black, x + spacing / 2, 0.087, d, span, 0.135, 0.195);
        for (const y of [0.24, 3.24, 3.57, 4.78]) {
          round(brass, x, y, d - 0.146, 0.012, 0.019, 0.012, 8).rotation.x = Math.PI / 2;
        }
        shade(x, 0.002, d, 0.79, 0.68);
      }
      // Open timber-framed glass doors, parked alongside the passage.
      box(timber, door, 1.68, d, 0.32, 3.36, 0.49);
      box(warm, door - side * 0.165, 1.68, d - 0.075, 0.028, 3.32, 0.12);
      const leaf = door - side * 0.17;
      box(glass, leaf, 1.66, d + facing * 0.85, 0.033, 3.14, 1.17);
      for (const t of [0.245, 1.445]) box(slat, leaf, 1.66, d + facing * t, 0.083, 3.27, 0.088);
      for (const y of [0.093, 3.236]) box(slat, leaf, y, d + facing * 0.85, 0.085, 0.116, 1.26);
      for (const y of [0.35, 1.65, 2.94]) {
        round(brass, leaf, y, d + facing * 0.247, 0.027, 0.17);
        box(black, leaf + side * 0.065, y, d + facing * 0.247, 0.126, 0.163, 0.025);
      }
      const handle = d + facing * 1.34;
      round(brass, leaf - side * 0.125, 1.33, handle, 0.023, 0.98);
      for (const h of [0.93, 1.73])
        round(brass, leaf - side * 0.064, h, handle, 0.015, 0.117).rotation.z = Math.PI / 2;
      box(black, door, 3.35, d - 0.272, 0.38, 0.18, 0.04);
      for (const dx of [-0.127, 0.127])
        round(brass, door + dx, 3.35, d - 0.302, 0.023, 0.036, 0.023, 6).rotation.x = Math.PI / 2;
    }
    box(black, 0, 3.4, d, 17.2, 0.19, 0.26);
    box(glass, center, 4.25, d, 2.79, 1.47, 0.036);
    box(slat, center, 3.4, d, 3.23, 0.29, 0.52);
    for (let i = 0; i < 21; i++)
      box(timber, (d === 68 ? 4.3 : -8.33) + i * 0.193, 2.5, d - 0.26, 0.063, 5, 0.33);
  }
  for (const side of [-1, 1]) {
    const x = 8.55 * side;
    for (let i = 0; i <= 8; i++) {
      const d = 68 + 2 * i;
      if (i < 8) {
        box(glass, x, 1.76, d + 1, 0.041, 3.19, 1.89);
        box(glass, x, 4.23, d + 1, 0.041, 1.52, 1.89);
      }
      box(black, x, 2.5, d, 0.23, 5, 0.144);
      box(timber, x - side * 0.155, 2.5, d, 0.095, 5, 0.21);
      box(black, x, 4.83, d, 0.33, 0.18, 0.26);
      shade(x, 0.003, d, 0.99, 1.68);
    }
    box(black, x, 3.4, 76, 0.25, 0.15, 16.3);
    box(slat, x, 0.103, 76, 0.34, 0.206, 16.3);
    box(slat, x, 4.87, 76, 0.27, 0.21, 16.3);
  }
}

function plant(shop: Shop, x: number, y: number, d: number, size: number, seed: number) {
  const { round, ring, shade, add, mat } = shop;
  const pot = mat(0xa45b39),
    earth = mat(0x231d16),
    green = mat(0x406033);
  green.side = DoubleSide;
  const rng = random(seed);
  round(pot, x, y + size * 0.125, d, size * 0.11, size * 0.25, size * 0.15);
  round(earth, x, y + size * 0.25, d, size * 0.142, 0.012);
  ring(pot, x, y + size * 0.244, d, size * 0.149, size * 0.012).rotation.x = Math.PI / 2;
  shade(x, y, d, 0.68 * size, 0.58 * size);
  for (let k = 0; k < 28; k++) {
    const geo = new PlaneGeometry(1, 1, 4, 8);
    const p = geo.getAttribute("position");
    const length = size * (0.49 + rng() * 0.53);
    const bend = 0.25 + rng() * 1.06;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) + 0.5,
        u = p.getX(i);
      const w = 0.132 * size * Math.pow(Math.sin(Math.PI * t), 0.84);
      p.setXYZ(
        i,
        w * u,
        length * (t - 0.56 * t * t * bend) - w * 0.43 * Math.abs(u),
        length * 0.39 * t * t * bend,
      );
    }
    geo.computeVertexNormals();
    add(green, geo, x, y + size * 0.23, d).rotation.y = k * 2.39;
  }
}

// An ink study on the open sketchbook; the other leaf is left blank.
function study() {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#eee5d0";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "#a59b7f";
  ctx.lineWidth = 0.5;
  for (let y = 58; y < 476; y += 19) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(355, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#36404a";
  ctx.font = "bold 17px monospace";
  ctx.fillText("M.K.     /     WING STUDY", 27, 42);
  ctx.strokeStyle = "#374557";
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.moveTo(53, 335);
    ctx.bezierCurveTo(111, 90 + i * 6, 280 - i * 7, 180, 350 - i * 5, 85 + i * 21);
    ctx.stroke();
  }
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  return new MeshStandardMaterial({ map: texture, roughness: 0.84 });
}

function workstation(maps: Finishes) {
  const shop = workshop(maps);
  const {
    box,
    round,
    ball,
    shade,
    line,
    ring,
    add,
    group,
    timber,
    black,
    white,
    brass,
    slat,
    mat,
    light,
  } = shop;
  const sage = mat(0x283933);
  const leather = coating(maps, "hide", 0xedc099, 1.04);
  const linen = coating(maps, "concrete", 0x59685b, 1.15, 0, 0.51);
  const cable = mat(0x141717);
  const deskHeight = 0.782;
  const displays = [instruments(0), instruments(1)];
  box(linen, 0, 0.013, -0.42, 4.46, 0.023, 2.91, 0, 0.009);
  const piping = mat(0xaa976e);
  for (const sign of [-1, 1])
    for (const inset of [0.086, 0.108]) {
      box(piping, sign * (2.23 - inset), 0.025, -0.42, 0.007, 0.001, 2.91 - 2 * inset);
      box(piping, 0, 0.025, -0.42 + sign * (1.455 - inset), 4.46 - 2 * inset, 0.001, 0.007);
    }
  shade(0, 0.026, 0, 4.91, 2.69);
  shade(1.037, 0.026, 0.016, 1.47, 1.82);
  for (const s of [-1, 1]) {
    for (const z of [-0.42, 0.42]) {
      box(black, s * 1.42, 0.395, z, 0.085, 0.736, 0.079);
      round(brass, s * 1.42, 0.057, z, 0.05, 0.066);
      shade(s * 1.42, 0.026, z, 0.45, 0.41);
    }
    box(black, s * 1.42, 0.096, 0, 0.09, 0.057, 0.86);
    box(black, s * 1.42, 0.704, 0, 0.095, 0.086, 1.04);
  }
  box(timber, 0, 0.744, 0, 3.26, 0.076, 1.1, 0, 0.015);
  box(slat, 0, 0.663, 0.34, 2.88, 0.102, 0.065);
  // Lockable drawer unit, recessed reveals and curved pulls.
  box(slat, 1.037, 0.35, 0.016, 0.597, 0.65, 0.91);
  for (let i = 0; i < 3; i++) {
    const h = 0.154 + i * 0.208;
    box(timber, 1.037, h, -0.453, 0.574, 0.195, 0.042);
    line(
      brass,
      0.008,
      [0.961, h, -0.474],
      [0.964, h, -0.504],
      [1.109, h, -0.504],
      [1.112, h, -0.474],
    );
  }
  for (const [i, screen] of displays.entries()) {
    const s = i ? 1 : -1,
      x = s * 0.587,
      angle = -s * 0.158;
    box(black, x, 0.806, 0.233, 0.316, 0.045, 0.24, angle);
    shade(x, deskHeight, 0.233, 0.72, 0.47, angle);
    round(black, x, 1.059, 0.255, 0.038, 0.513);
    ring(brass, x, 1.048, 0.255, 0.039, 0.004).rotation.x = Math.PI / 2;
    box(black, x, 1.326, 0.193, 1.164, 0.662, 0.058, angle, 0.014);
    box(sage, x, 1.324, 0.238, 0.748, 0.353, 0.082, angle, 0.02);
    add(
      screen.material,
      new PlaneGeometry(1.134, 0.603),
      x + 0.032 * Math.sin(angle),
      1.334,
      0.193 - 0.032 * Math.cos(angle),
    ).rotation.y = angle;
    ball(light, x, 0.978, 0.155, 0.004);
    line(
      cable,
      0.007,
      [x, 1.182, 0.28],
      [x - 0.062, 0.894, 0.34],
      [x - s * 0.145, 0.798, 0.405],
      [0.023, 0.787, 0.423],
    );
  }
  round(black, 0.023, 0.783, 0.42, 0.057, 0.007);
  line(
    cable,
    0.009,
    [0, 0.69, 0.435],
    [-0.46, 0.48, 0.462],
    [-1.35, 0.61, 0.454],
    [-1.427, 0.083, 0.39],
  );
  // A compact keyboard with sculpted keycaps, wrist mat and mouse.
  box(sage, 0, 0.788, -0.228, 1.034, 0.012, 0.51, 0, 0.006);
  box(black, -0.048, 0.816, -0.219, 0.501, 0.038, 0.18, 0, 0.013);
  shade(-0.048, 0.795, -0.219, 0.812, 0.29);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 15; i++) {
      if (j === 4 && i > 4 && i < 10) continue;
      const space = j === 4 && i === 4;
      box(
        i === 0 && j === 0 ? brass : white,
        -0.048 + (i - 7 + (space ? 2.5 : 0)) * 0.032,
        0.844 - j * 0.001,
        -0.151 - j * 0.033,
        space ? 0.189 : 0.029,
        0.018,
        0.028,
        0,
        0.003,
      );
    }
  // Molded shell with a low nose, flared shoulders and a recessed wheel.
  const shell = new MeshPhysicalMaterial({ color: 0xe2ded3, roughness: 0.43, clearcoat: 0.17 });
  const rubber = mat(0x191e20);
  const mouse = new SphereGeometry(1, 48, 28);
  const vertices = mouse.getAttribute("position");
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    vertices.setXYZ(
      i,
      x * 0.041 * (1 + 0.09 * z - 0.08 * Math.cos(4 * z)),
      Math.max(-0.006, y * 0.033 * (1 + 0.29 * z)),
      z * 0.068,
    );
  }
  mouse.computeVertexNormals();
  add(shell, mouse, 0.332, 0.805, -0.238);
  ball(rubber, 0.332, 0.801, -0.238, 0.041).scale.set(0.94, 0.155, 1.59);
  line(
    rubber,
    0.00082,
    [0.332, 0.805, -0.17],
    [0.332, 0.823, -0.19],
    [0.332, 0.833, -0.215],
    [0.332, 0.838, -0.239],
  );
  ball(rubber, 0.332, 0.83, -0.211, 0.009).scale.set(0.83, 0.51, 1.73);
  round(rubber, 0.332, 0.832, -0.211, 0.011, 0.009, 0.011, 32).rotation.z = Math.PI / 2;
  for (const side of [-1, 1])
    ring(brass, 0.332 + side * 0.0044, 0.832, -0.211, 0.0097, 0.00075).rotation.y = Math.PI / 2;
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 12;
    round(
      rubber,
      0.332,
      0.832 + 0.011 * Math.sin(a),
      -0.211 + 0.011 * Math.cos(a),
      0.00065,
      0.009,
    ).rotation.z = Math.PI / 2;
  }
  for (const d of [-0.228, -0.25]) box(rubber, 0.294, 0.812, d, 0.004, 0.006, 0.017, 0, 0.002);
  shade(0.332, 0.795, -0.238, 0.153, 0.226);
  // Open notebook, bookmark, pencil and a glazed cup with visible coffee.
  box(leather, -0.85, 0.801, -0.258, 0.488, 0.039, 0.345, 0.19);
  for (const s of [-1, 1]) {
    const x = -0.85 + s * 0.112,
      d = -0.258 + s * 0.022;
    box(white, x, 0.827, d, 0.223, 0.021, 0.325, 0.19, 0.003);
    if (s === 1) {
      const page = add(study(), new PlaneGeometry(0.222, 0.322).rotateX(-Math.PI / 2), x, 0.838, d);
      page.rotation.y = 0.19;
    }
  }
  line(brass, 0.005, [-0.949, 0.847, -0.369], [-0.836, 0.847, -0.186]);
  // A continuous turned profile leaves a real hollow inside the rolled lip.
  const glaze = new MeshPhysicalMaterial({
    color: 0xf3e4cd,
    roughness: 0.24,
    clearcoat: 0.62,
    clearcoatRoughness: 0.18,
  });
  const profile = [
    new Vector2(0, 0),
    new Vector2(0.048, 0),
    new Vector2(0.052, 0.004),
    new Vector2(0.052, 0.009),
    new Vector2(0.061, 0.014),
    new Vector2(0.066, 0.024),
    new Vector2(0.075, 0.139),
    new Vector2(0.074, 0.143),
    new Vector2(0.071, 0.144),
    new Vector2(0.068, 0.141),
    new Vector2(0.059, 0.027),
    new Vector2(0.052, 0.019),
    new Vector2(0, 0.019),
  ];
  add(glaze, new LatheGeometry(profile, 72), 0.704, 0.783, -0.239);
  line(
    glaze,
    0.009,
    [0.768, 0.897, -0.239],
    [0.809, 0.91, -0.239],
    [0.826, 0.895, -0.239],
    [0.821, 0.854, -0.239],
    [0.799, 0.83, -0.239],
    [0.765, 0.829, -0.239],
  );
  for (const h of [0.896, 0.901])
    ring(sage, 0.704, h, -0.239, 0.073, 0.0012).rotation.x = Math.PI / 2;
  const crema = document.createElement("canvas");
  crema.width = crema.height = 512;
  const foam = crema.getContext("2d")!;
  const wash = foam.createRadialGradient(242, 267, 8, 256, 256, 256);
  for (const [at, color] of [
    [0, "#411e0d"],
    [0.72, "#632c11"],
    [0.93, "#994f21"],
    [0.98, "#d69556"],
    [1, "#50210e"],
  ] as const)
    wash.addColorStop(at, color);
  foam.fillStyle = wash;
  foam.fillRect(0, 0, 512, 512);
  const bubbles = random(732);
  for (let i = 0; i < 1800; i++) {
    const a = bubbles() * Math.PI * 2,
      r = 253 - 65 * bubbles() ** 4 * (1 + 0.64 * Math.cos(3 * a));
    foam.beginPath();
    foam.arc(
      256 + r * Math.cos(a),
      256 + r * Math.sin(a),
      0.6 + 3 * bubbles() ** 5,
      0,
      Math.PI * 2,
    );
    foam.fillStyle = i % 4 ? "#ffcd8780" : "#431a0bac";
    foam.fill();
  }
  const brew = new CanvasTexture(crema);
  brew.colorSpace = SRGBColorSpace;
  add(
    new MeshPhysicalMaterial({ map: brew, roughness: 0.16, clearcoat: 0.7 }),
    new CircleGeometry(0.067, 72).rotateX(-Math.PI / 2),
    0.704,
    0.912,
    -0.239,
  );
  shade(0.704, 0.783, -0.239, 0.277, 0.244);
  plant(shop, 1.331, 0.784, 0.17, 0.65, 81);
  // Articulated task light with a folded arm, cable and spun shade.
  round(black, -1.35, 0.804, 0.17, 0.125, 0.045, 0.112);
  const arm: Point[] = [
    [-1.35, 0.818, 0.17],
    [-1.53, 1.26, 0.19],
    [-1.374, 1.545, 0.048],
  ];
  for (let i = 0; i < arm.length; i++) {
    const p = arm[i]!;
    ball(brass, ...p, 0.033);
    if (i > 0) line(black, 0.017, arm[i - 1]!, p);
  }
  line(
    cable,
    0.005,
    [-1.35, 0.811, 0.14],
    [-1.5, 0.945, 0.12],
    [-1.516, 1.274, 0.189],
    [-1.365, 1.536, 0.035],
  );
  round(black, -1.374, 1.476, 0.048, 0.139, 0.15, 0.046, 32);
  round(light, -1.374, 1.404, 0.048, 0.131, 0.009, 0.129, 32);
  ring(brass, -1.374, 1.402, 0.048, 0.137, 0.004).rotation.x = Math.PI / 2;
  round(brass, -1.374, 1.557, 0.048, 0.042, 0.017);
  for (const p of arm) {
    round(black, ...p, 0.022, 0.086).rotation.x = Math.PI / 2;
    ball(brass, p[0], p[1], p[2] - 0.044, 0.012);
  }
  const lamp = new SpotLight(0xffcf92, 4.3, 2.6, 0.88, 0.73, 2);
  lamp.position.set(-1.374, 1.377, -0.048);
  lamp.target.position.set(-1.12, 0.79, 0.16);
  group.add(lamp, lamp.target);
  // Turned walnut shell, stitched leather pads and a five-spoke rolling base.
  const cx = -0.747,
    cd = -1.08;
  shade(cx, 0.026, cd, 1.4, 1.34);
  shade(cx, 0.026, cd, 0.94, 0.9);
  round(black, cx, 0.262, cd, 0.042, 0.38);
  round(brass, cx, 0.162, cd, 0.057, 0.17);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257,
      x = cx + 0.318 * Math.sin(a),
      d = cd + 0.318 * Math.cos(a);
    line(black, 0.024, [cx, 0.167, cd], [x, 0.104, d]);
    round(black, x, 0.066, d, 0.04, 0.057, 0.04, 14).rotation.z = Math.PI / 2;
    shade(x, 0.026, d, 0.199, 0.172);
  }
  box(slat, cx, 0.457, cd, 0.62, 0.063, 0.581, 0, 0.04);
  box(leather, cx, 0.52, cd, 0.609, 0.099, 0.57, 0, 0.048);
  for (const s of [-1, 1]) {
    line(
      black,
      0.018,
      [cx + s * 0.25, 0.448, cd - 0.185],
      [cx + s * 0.31, 0.706, cd - 0.127],
      [cx + s * 0.31, 0.712, cd + 0.129],
      [cx + s * 0.245, 0.444, cd + 0.192],
    );
    box(timber, cx + s * 0.31, 0.741, cd, 0.074, 0.046, 0.387, 0, 0.023);
    line(
      black,
      0.021,
      [cx + s * 0.18, 0.431, cd - 0.127],
      [cx + s * 0.18, 0.51, cd - 0.317],
      [cx + s * 0.19, 0.987, cd - 0.419],
    );
  }
  // Steam-bent plywood wraps the upholstered back. Bend the edge trim
  // and cushion around the same profile and preserve the veneer grain.
  function back(
    material: MeshStandardMaterial,
    w: number,
    h: number,
    depth: number,
    offset: number,
  ) {
    const panel = new PlaneGeometry(w, h, 24, 14);
    const p = panel.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i);
      const v = p.getY(i);
      x *= 1 - 0.16 * (v / h - 0.31) ** 2 - 0.12 * Math.pow(Math.abs(v / h) * 2, 9);
      const y = v - 0.262 * x * x;
      p.setXYZ(i, x, y, -1.23 * x * x + y * 0.18 + depth);
    }
    panel.computeVertexNormals();
    material.side = DoubleSide;
    add(material, panel, cx, 0.91, cd - offset);
  }
  back(slat, 0.69, 0.541, 0, 0.386);
  back(leather, 0.663, 0.511, -0.026, 0.386);
  for (const s of [-1, 1]) {
    const y = 0.91 + s * 0.268;
    line(
      slat,
      0.017,
      [cx - 0.29, y - 0.028, cd - 0.285 - s * 0.046],
      [cx, y, cd - 0.374 - s * 0.046],
      [cx + 0.29, y - 0.028, cd - 0.285 - s * 0.046],
    );
    line(
      slat,
      0.014,
      [cx + 0.264 * s, 0.611, cd - 0.25],
      [cx + 0.307 * s, 0.694, cd - 0.241],
      [cx + 0.34 * s, 0.98, cd - 0.254],
      [cx + 0.306 * s, 1.143, cd - 0.313],
    );
    for (const h of [0.738, 0.955])
      ball(brass, cx + 0.182 * s, h, cd - 0.35 - (h - 0.91) * 0.18, 0.014);
  }
  shop.finish();
  group.position.set(-4.68, 0, -74.12);
  group.rotation.y = 0.96;
  return {
    group,
    ready: displays[0]!.ready,
    draw: (state: number, time: number) => displays.forEach((screen) => screen.draw(state, time)),
  };
}

export function studio(maps: Finishes) {
  const shop = workshop(maps);
  const {
    add,
    box,
    brass,
    timber,
    slat,
    light,
    warm,
    white,
    black,
    group,
    mat,
    round,
    ring,
    ball,
    shade,
  } = shop;
  const rand = random(115);
  group.position.y = studioFloor;
  architecture(shop, maps);
  const bindings = [
    0x3e5155, 0x9a4e2c, 0xd2bc96, 0x797358, 0x732e1b, 0x294342, 0x797869, 0xce9a51,
  ].map((v) => mat(v));
  function shelf(x: number, d: number, width: number) {
    box(slat, x, 1.84, d + 0.263, width, 3.66, 0.103);
    box(black, x, 0.129, d, width, 0.258, 0.449);
    const columns = Math.round(width / 1.26),
      bay = width / columns;
    for (let i = 0; i <= columns; i++) {
      const px = x - width / 2 + i * bay;
      box(timber, px, 1.821, d, 0.058, 3.642, 0.527);
      shade(px, 0.003, d - 0.214, 1.92, 1.11);
    }
    for (let row = 0; row <= 7; row++) {
      const y = 0.26 + row * 0.48;
      box(timber, x, y, d, width, 0.041, 0.497);
      if (row === 7) break;
      if (row % 2 === 0) box(warm, x, y + 0.427, d - 0.154, width, 0.009, 0.012);
      for (let j = 0; j < columns; j++) {
        const left = x - width / 2 + j * bay + 0.035;
        if ((row * 3 + j * 5) % 13 === 4) {
          plant(shop, left + 0.47, y + 0.024, d, 0.382, 487 + row);
          for (let i = 0; i < 4; i++)
            box(
              bindings[(i + row) % bindings.length]!,
              left + 0.924,
              y + 0.055 + i * 0.062,
              d,
              0.347,
              0.059,
              0.262,
              rand() * 0.24,
            );
          continue;
        }
        for (let t = 0; t < bay - 0.16;) {
          const w = 0.032 + rand() * 0.065,
            h = 0.236 + rand() * 0.184;
          const bx = left + t + w / 2,
            bz = d - 0.024 - rand() * 0.048;
          const cover = bindings[Math.floor(rand() * bindings.length)]!;
          if (rand() > 0.069) {
            box(cover, bx, y + 0.024 + h * 0.5, bz, w, h, 0.284, 0, 0.006);
            // Pages and foil on the bindings sit flush on the milled covers.
            add(
              white,
              new PlaneGeometry(w * 0.84, 0.246).rotateX(-Math.PI / 2),
              bx,
              y + 0.025 + h,
              bz + 0.009,
            );
            if (rand() < 0.65) {
              for (const dy of [0.074, 0.092, h - 0.028])
                add(brass, new PlaneGeometry(w * 0.78, 0.005), bx, y + dy, bz - 0.143);
              add(white, new PlaneGeometry(w * 0.56, 0.017), bx, y + h * 0.65, bz - 0.143);
            }
          }
          t += w + 0.004;
        }
      }
    }
  }
  shelf(-3.28, 83.49, 7.9);
  shelf(6.76, 83.49, 2.88);
  plant(shop, 1.36, 0.004, 82.51, 1.54, 96);
  plant(shop, -6.98, 0.004, 70.39, 1.89, 102);
  plant(shop, 2.09, 0.004, 69.88, 1.22, 13);
  plant(shop, -7.29, 0.004, 80.74, 1.62, 145);
  const cabinet = mat(0x213732);
  shade(3.64, 0.002, 74.45, 6.37, 3.71);
  box(black, 3.64, 0.089, 74.45, 3.01, 0.178, 1.625);
  box(cabinet, 3.64, 0.583, 74.45, 3.25, 0.876, 1.8);
  box(timber, 3.64, 1.069, 74.45, 3.45, 0.098, 1.95);
  for (let i = 0; i < 6; i++) {
    const x = 2.29 + i * 0.54;
    box(slat, x, 0.581, 73.541, 0.53, 0.833, 0.044);
    box(brass, x, 0.91, 73.505, 0.151, 0.024, 0.043);
  }
  box(warm, 3.64, 1.003, 73.513, 3.24, 0.011, 0.03);
  // Stepped scale model of the timber pavilion.
  box(white, 2.818, 1.146, 74.28, 1.21, 0.055, 1.19);
  for (const s of [-1, 1])
    for (let j = 0; j < 5; j++)
      box(timber, 2.818 + s * 0.472, 1.363, 73.82 + j * 0.23, 0.028, 0.399, 0.028);
  for (let j = 0; j < 16; j++) box(white, 2.292 + 0.07 * j, 1.58, 74.28, 0.062, 0.047, 1.116);
  round(black, 4.242, 1.169, 74.429, 0.382, 0.098, 0.341);
  round(brass, 4.242, 1.324, 74.429, 0.039, 0.31);
  ball(light, 4.242, 1.903, 74.429, 0.147);
  for (let i = 0; i < 5; i++) {
    const r = 0.414 + i * 0.055;
    const arm = ring(brass, 4.242, 1.903, 74.429, r, 0.011);
    arm.rotation.set(0.38 + i * 0.22, 0.61 + i * 0.25, 0.133);
    const direction = arm.localToWorld(arm.position.clone().set(r, 0, 0));
    ball(i === 2 ? cabinet : brass, direction.x, direction.y, -direction.z, 0.024 + 0.008 * i);
  }
  plant(shop, 4.98, 1.12, 74.814, 0.68, 955);
  // Spun metal pendants, diffuser plates, collars and warm pools of light.
  for (const [x, d, h, intensity] of [
    [-4.52, 74.2, 3.013, 14],
    [3.86, 74.34, 3.42, 17],
    [0.16, 79.47, 3.239, 20],
  ] as const) {
    round(black, x, 4.919, d, 0.121, 0.08);
    round(black, x, (4.92 + h) / 2, d, 0.009, 4.92 - h);
    round(brass, x, h + 0.219, d, 0.066, 0.24);
    round(black, x, h, d, 0.423, 0.307, 0.092, 48);
    round(light, x, h - 0.154, d, 0.411, 0.012, 0.413, 48);
    ring(brass, x, h - 0.153, d, 0.422, 0.012).rotation.x = Math.PI / 2;
    const lamp = new PointLight(0xffbd7c, intensity, 6.87, 2);
    lamp.position.set(x, h - 0.221, -d);
    group.add(lamp);
  }
  const desk = workstation(maps);
  group.add(desk.group);
  shop.finish();
  return { group, draw: desk.draw, ready: desk.ready };
}
