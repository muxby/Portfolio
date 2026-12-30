import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  type Texture,
  ShaderMaterial,
  MathUtils,
} from "three";
import { projection } from "./alpine";
import { ground } from "./valley";
import { trail, smooth, stream } from "./route";

// The seeded field averages just under 30 vertices per clump. Write the
// attributes as floats from the start instead of growing arrays of doubles.
function fieldAttribute(count: number, size: 1 | 2 | 3) {
  let data = new Float32Array(count * 30 * size);
  let length = 0;
  return {
    get length() {
      return length;
    },
    push(x: number, y = 0, z = 0) {
      if (length === data.length) {
        const larger = new Float32Array(Math.max(size, length * 2));
        larger.set(data);
        data = larger;
      }
      data[length++] = x;
      if (size > 1) data[length++] = y;
      if (size > 2) data[length++] = z;
    },
    finish() {
      // Three copies just the populated range into its final, exact-size buffer.
      return new Float32BufferAttribute(data.subarray(0, length), size);
    },
  };
}

// Curved ribbons with tapered tips. All blades share one draw call and sample
// the same moving wave, so gusts reach the closest clumps at different times.
export function grasses(count: number, image: Texture, roadside = false) {
  const geometry = new BufferGeometry();
  const vertices = fieldAttribute(count, 3),
    bands = Array.from({ length: roadside ? 154 : 13 }, (): number[] => []),
    colors = fieldAttribute(count, 3),
    bend = fieldAttribute(count, 1),
    roots = fieldAttribute(count, 2);
  let indices = bands[0]!;
  const rand = MathUtils.seededRandom;
  rand(roadside ? 1541 : 931);
  // Stems and petals use the same wind weight at the attachment point.
  function daisy(x: number, y: number, z: number, h: number) {
    const size = 0.019 + rand() * 0.047;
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
    const run = roadside ? rand() * 118 : 0;
    const distance = roadside ? run + (run < 53 ? 10 : 34) : 2.8 + rand() ** 1.12 * 9.4;
    indices = bands[Math.floor(distance)]!;
    const z = -distance;
    const clumpX = roadside
      ? trail(distance) + (rand() < 0.5 ? -1 : 1) * (0.83 + rand() ** 1.6 * 2.55)
      : (rand() - 0.5) * Math.min(15, distance * 1.6);
    const edge = Math.abs(clumpX - trail(distance));
    if (
      roadside &&
      (Math.abs(distance - stream(clumpX)) < 2.8 ||
        (distance < 12.2 && rand() > smooth(distance, 10, 12.2)))
    )
      continue;
    if (distance > 5.57 + rand() * 1.6 && edge < 0.58 + rand() * 0.51) continue;
    const baseY = ground(clumpX, distance) - 0.032;
    // Long grass on the shoulders catches the breeze above the crest.
    // Leave shorter tufts in the hollow where the camera crosses the field.
    const crest = smooth(distance, 3.4, 5.4) * (1 - smooth(distance, 7.5, 10.6));
    const growth = roadside
      ? (1.28 + 0.36 * Math.sin(distance * 1.61 + clumpX * 2)) *
        (0.56 + 0.6 * smooth(edge, 0.8, 1.7))
      : 1 + crest * (0.44 + 0.63 * smooth(edge, 0.38, 2));
    const length =
      growth * (0.18 + rand() ** 2 * 0.34) * (0.94 + 0.16 * Math.sin(clumpX * 2.7 + distance * 3));
    for (let k = 0; k < (roadside ? 5 : 3); k++) {
      const x = clumpX + (roadside ? 0.17 : 0.1) * rand();
      const y = baseY - 0.05 * rand();
      const h = length * (0.41 + 0.65 * rand());
      const dx = (rand() - 0.36) * h;
      const dz = (rand() - 0.45) * h;
      const flower =
        (!roadside || distance < 28) && k === 0 && h > 0.38 && h < 0.73 && rand() > 0.936;
      const width = (roadside ? 1.9 : 1) * (0.006 + rand() * 0.017) * Math.min(0.48, h);
      const gold = Math.pow(rand(), 9);
      const light = rand() * 0.64 + 0.73;
      // Short blades have almost straight silhouettes; spend tessellation on
      // the long, curved foreground ribbons and flowers instead of duplicate tips.
      const steps = flower || h > 0.45 ? 5 : h > 0.28 ? 4 : 3;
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
      else if (k === 0 && h > 0.31 && rand() < 0.18) {
        // Oat seed heads with staggered awns, sharing their parent stem’s bend.
        const sway = 0.04 + rand() * 0.106;
        for (let seg = 0; seg < 9; seg++) {
          const t = seg / 9;
          const at = vertices.length / 3;
          const tipY = y + h - 0.31 * Math.abs(dx);
          for (const [u, v] of [
            [0, 0],
            [0.05, 0.77],
            [0.17, 1],
            [0.09, 0.36],
          ] as const) {
            const a = t + u;
            vertices.push(
              x + dx + sway * a * a + 0.011 * v * (seg % 2 ? 1 : -1),
              tipY + 0.104 * a + 0.018 * v,
              z + dz,
            );
            colors.push(0.91, 0.73 + 0.12 * v, 0.41);
            bend.push(h);
            roots.push(x + dx, z + dz);
          }
          indices.push(at, at + 1, at + 2, at, at + 2, at + 3);
        }
      }
    }
  }
  // Keep the original ribbons and flowers in a single draw. Sorting only
  // their triangle indices lets the GPU skip bands already behind the eye.
  let total = 0;
  const offsets = bands.map((band) => {
    const start = total;
    total += band.length;
    return start;
  });
  const triangles = new Uint32Array(total);
  bands.forEach((band, i) => triangles.set(band, offsets[i]!));
  geometry.setIndex(new BufferAttribute(triangles, 1));
  geometry.setAttribute("position", vertices.finish());
  geometry.setAttribute("color", colors.finish());
  geometry.setAttribute("root", roots.finish());
  geometry.setAttribute("bend", bend.finish());
  const material = new ShaderMaterial({
    side: DoubleSide,
    defines: roadside ? { ROADSIDE: 1 } : {},
    vertexColors: true,
    uniforms: {
      panorama: { value: image },
      time: { value: 0 },
      wind: { value: 0 },
      cursor: { value: 0.5 },
      phase: { value: 0 },
    },
    vertexShader: /* glsl */ `
      ${projection}
      uniform sampler2D panorama, shadeMap;
      attribute float bend;
      attribute vec2 root;
      uniform float time,wind,cursor,phase;
      varying vec3 tone;
      void main(){
        vec3 p=position;
        float wave=sin(root.x*1.91+root.y*1.34-phase);
        float ripple=sin(root.x*4.11+root.y*2.2-1.84*phase);
        float local=0.;
        if(abs(wind)>.0001){
          vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
          float gap=.5+.5*clip.x/max(.1,clip.w)-cursor;
          local=exp(-10.*gap*gap);
        }
        float gust=(.205+wind*(.53+.47*local))*(.87+.41*wave+.22*ripple)+.032*cos(root.y*7.+time*2.);
        p.x += bend*gust;
        p.y -= bend*gust*gust*.59;
        p.z += bend*.056*ripple;
        #ifdef ROADSIDE
        float d=-root.y;
        float sun=smoothstep(.21,.79,texture2D(shadeMap,vec2(.5+(position.x-.56*position.y)/48.,(d+.31*position.y)/192.)).r);
        float shade=smoothstep(20.,36.,d)*(1.-smoothstep(49.,60.,d))+smoothstep(85.,104.,d);
        vec3 blade=color*mix(vec3(.42,.59,.62),vec3(1.03,1.16,1.32),sun)*(1.-.28*shade);
        if(color.r>=color.g)blade=color*(.64+.36*sun)*(1.-.24*shade);
        p.y-=smoothstep(8.,14.,cameraPosition.z-p.z)*1.25;
        #else
        vec2 coord=alpineUV(position-vec3(0.,3.06,0.));
        vec3 source=texture2D(panorama,coord).rgb;
        float grain=step(color.g,color.r);
        vec3 blade=mix(color,source*(.8+.46*color.g),.76*(1.-grain));
        #endif
        tone = blade*(.95+.12*wave+.065*ripple+.16*bend);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 tone;
      void main(){
        // Match the terrain in both the direct and linear offscreen passes.
        gl_FragColor=sRGBTransferEOTF(vec4(tone,1.));
        #include <colorspace_fragment>
      }`,
  });
  return Object.assign(new Mesh(geometry, material), {
    trimBehind(distance: number) {
      // Leave a two-metre margin for bent tips and turns of the camera.
      const start = offsets[Math.max(0, Math.floor(distance) - 2)] ?? total;
      const end = roadside ? (offsets[Math.floor(distance) + 16] ?? total) : total;
      geometry.setDrawRange(start, end - start);
    },
  });
}
