import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  Group,
  MathUtils,
} from "three";

// Curved ribbons with tapered tips. All blades share one draw call and sample
// the same moving wave, so gusts reach the closest clumps at different times.
export function grasses(count: number) {
  const geometry = new BufferGeometry();
  const vertices: number[] = [],
    indices: number[] = [],
    colors: number[] = [],
    bend: number[] = [],
    roots: number[] = [];
  const rand = MathUtils.seededRandom;
  rand(931);
  const steps = 5;
  // Stems and petals use the same wind weight at the attachment point.
  function daisy(x: number, y: number, z: number, h: number) {
    const size = 0.058 + rand() * 0.078;
    const slope = rand() - 0.5;
    const face = 0.34 + 0.36 * rand();
    const petals = 14 + Math.floor(5 * rand());
    function point(a: number, r: number, rise: number, lum: number, yellow = false) {
      const u = Math.cos(a) * r * size;
      const v = Math.sin(a) * r * size;
      vertices.push(x + u, y + slope * u + v * face + size * rise, z - v);
      if (yellow) colors.push(lum, 0.68 * lum, 0.12 * lum);
      else colors.push(lum, 0.99 * lum, 0.93 * lum);
      bend.push(h);
      roots.push(x, z);
    }
    for (let i = 0; i < petals; i++) {
      const a = (i * Math.PI * 2) / petals;
      const r = 0.86 + rand() * 0.2;
      const j = vertices.length / 3;
      const light = 0.74 + 0.25 * rand();
      point(a, 0.13, 0, 0.62);
      point(a - 0.164, 0.7, 0.08, light * 0.86);
      point(a - 0.086, r, 0.1, light);
      point(a + 0.086, r, 0.09, light);
      point(a + 0.16, 0.7, 0.06, light * 0.92);
      point(a, 0.64, 0.02, light * 0.88);
      indices.push(
        j,
        j + 1,
        j + 5,
        j + 1,
        j + 2,
        j + 5,
        j + 2,
        j + 3,
        j + 5,
        j + 3,
        j + 4,
        j + 5,
        j + 4,
        j,
        j + 5,
      );
      point(a, 0, 0.22, 0.99, true);
      point(a, 0.29, 0, 0.87, true);
      point(a + (Math.PI * 2) / petals, 0.29, 0, 0.76, true);
      indices.push(j + 6, j + 7, j + 8);
    }
  }
  for (let i = 0; i < count; i++) {
    const clumpX = rand() * 30 - 15;
    const z = rand() * 3;
    const baseY = -3.82 + 0.39 * z + 0.11 * Math.sin(clumpX * 1.42) + 0.07 * Math.cos(clumpX * 3.3);
    const length = 0.24 + Math.pow(rand(), 2) * 0.86;
    for (let k = 0; k < 3; k++) {
      const x = clumpX + 0.1 * rand();
      const y = baseY - 0.22 * rand();
      const h = length * (0.41 + 0.65 * rand());
      const dx = (rand() - 0.36) * h;
      const dz = (rand() - 0.45) * h;
      const flower = k === 0 && h > 0.725 && rand() > 0.78;
      const width = (0.0035 + rand() * 0.012) * h;
      const gold = Math.pow(rand(), 9);
      const light = rand() * 0.6 + 0.55;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const c = light * (0.49 + 0.51 * t);
        for (const dir of [-1, 1]) {
          vertices.push(
            x + dx * t * t + dir * width * (flower ? 0.72 : 1 - t),
            y + h * t - 0.31 * Math.abs(dx) * t * t,
            z + dz * t,
          );
          colors.push(
            c * (0.37 + gold * 0.58),
            c * (0.47 + gold * 0.32),
            c * (0.095 + gold * 0.31),
          );
          bend.push(t * t * h);
          roots.push(x + dx, z + dz);
        }
        const j = vertices.length / 3 - 2;
        if (s) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
      }
      if (flower) daisy(x + dx, y + h - 0.31 * Math.abs(dx), z + dz, h);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("root", new Float32BufferAttribute(roots, 2));
  geometry.setAttribute("bend", new Float32BufferAttribute(bend, 1));
  const material = new ShaderMaterial({
    side: DoubleSide,
    vertexColors: true,
    uniforms: { time: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float bend;
      attribute vec2 root;
      uniform float time;
      varying vec3 tone;
      void main(){
        vec3 p=position;
        float gust = .16*sin(root.x*1.9 + root.y*2.7-time*2.1)
                     + .07*sin(3.1*root.x-time*3.4) + .065*cos(root.y*7.+time);
        p.x += bend*gust;
        p.y -= bend*abs(gust)*.24;
        tone = color*(1.+.27*gust);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 tone;
      void main(){gl_FragColor=vec4(tone,1.);}`,
  });
  return new Mesh(geometry, material);
}

// A small distant flock on independent bank and wing cycles.
export function flock() {
  const group = new Group();
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(
      [0, 0, 0, 0.4, 0.17, -0.07, 1, 0.21, 0.08, 0.4, 0.05, 0.14, 0, 0, 0.19],
      3,
    ),
  );
  geometry.setIndex([0, 1, 3, 1, 2, 3, 0, 3, 4]);
  const material = new MeshBasicMaterial({ color: 0x263b43, side: DoubleSide });
  for (let i = 0; i < 7; i++) {
    const bird = new Group();
    for (const side of [1, -1]) {
      const wing = new Mesh(geometry, material);
      wing.scale.x = side;
      bird.add(wing);
    }
    bird.scale.setScalar(0.065 + 0.06 * MathUtils.seededRandom());
    group.add(bird);
  }
  function fly(time: number) {
    group.children.forEach((bird, i) => {
      const phase = time * 0.8 + i * 2.9;
      bird.position.set(
        i * 0.41 + Math.cos(phase * 0.31) * 0.42,
        0.48 * Math.sin(phase * 0.74) + i * 0.1,
        Math.sin(phase),
      );
      bird.rotation.z = 0.45 * Math.cos(phase * 0.77);
      const flap = 0.55 * Math.sin(time * 6.6 + i) * Math.max(0.08, Math.cos(phase));
      bird.children[0]!.rotation.z = flap;
      bird.children[1]!.rotation.z = -flap;
    });
  }
  return { group, fly };
}
