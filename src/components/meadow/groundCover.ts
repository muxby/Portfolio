import {
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  type Texture,
  type Frustum,
} from "three";
import { instanceWindow } from "./instanceWindow";
import { random } from "./materials";
import { smooth, stream, trail, platformDistance } from "./route";
import { ground } from "./valley";
import type { grasses } from "./field";

// A small fan of curved leaves with one flowering stem. Reuse its vertices
// across each five-metre strip, including the backs of the petals.
export function groundCover(field: ReturnType<typeof grasses>, shadeMap: Texture, mobile: boolean) {
  const group = new Group();
  const rng = random(1892);
  const positions: number[] = [],
    parts: number[] = [],
    index: number[] = [];
  function vertex(x: number, y: number, z: number, kind: number) {
    positions.push(x, y, z);
    parts.push(kind);
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4,
      dx = Math.cos(a),
      dz = Math.sin(a);
    const len = 0.11 + rng() * 0.12,
      h = 0.09 + rng() * 0.19;
    const j = parts.length;
    for (const t of [0, 0.55, 1]) {
      const r = t * t * len;
      for (const s of [-1, 1]) {
        const w = (1 - t * t) * s * 0.016;
        vertex(dx * r - dz * w, t * h, dz * r + dx * w, 0);
      }
    }
    index.push(j, j + 1, j + 2, j + 1, j + 3, j + 2, j + 2, j + 3, j + 4);
  }
  const leaves = index.slice();
  const stem = parts.length;
  vertex(-0.004, 0, 0, 1);
  vertex(0.004, 0, 0, 1);
  vertex(0.026, 0.33, 0, 1);
  vertex(0.034, 0.33, 0, 1);
  index.push(stem, stem + 1, stem + 2, stem + 2, stem + 1, stem + 3);
  for (let i = 0; i < 9; i++) {
    const angle = (i * Math.PI * 2) / 9,
      j = parts.length;
    for (const [r, offset, rise] of [
      [0, 0, 0.012],
      [0.016, -0.36, 0],
      [0.016, 0.36, 0],
      [0.046, -0.23, 0.009],
      [0.046, 0.23, 0.009],
      [0.053, 0, 0.015],
    ] as const) {
      const a = angle + offset,
        x = r * Math.cos(a),
        z = r * Math.sin(a);
      vertex(0.03 + x, 0.33 + rise - z * 0.55, z, r < 0.02 ? 2 : 3);
    }
    index.push(j, j + 1, j + 2, j + 1, j + 3, j + 2, j + 2, j + 3, j + 4, j + 3, j + 5, j + 4);
  }
  const position = new Float32BufferAttribute(positions, 3),
    part = new Float32BufferAttribute(parts, 1);
  const material = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...field.material.uniforms, shadeMap: { value: shadeMap } },
    vertexShader: `
   attribute vec4 anchor;
   attribute float part;
   uniform sampler2D shadeMap;
   uniform float wind,cursor,phase;
   varying vec3 tone;
   void main(){
     float seed=anchor.w, d=-anchor.z;
     float a=seed*215.;
     vec3 p=position;
     p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
     float patchiness=.5+.5*sin(anchor.x*3.+d*1.8)*cos(d*2.1);
     if(part>0. && seed>.23+.43*patchiness)p=vec3(0.);
     p*=.66+.74*fract(seed*73.);
     float wave=sin(anchor.x*1.91-d*1.34-phase);
     vec4 clip=projectionMatrix*modelViewMatrix*vec4(anchor.xyz,1.);
     float gap=.5+.5*clip.x/max(.1,clip.w)-cursor;
     float gust=(.18+wind*(.53+.47*exp(-10.*gap*gap)))*(.86+.41*wave);
     float bend=min(p.y, .33)*min(p.y,.33)*2.4;
     p.x+=gust*bend;
     p.y-=gust*gust*bend*.4;
     float light=texture2D(shadeMap,vec2(.5+(anchor.x-.56*anchor.y)/48.,(d+.31*anchor.y)/192.)).r;
     float sun=smoothstep(.21,.79,light);
     float woods=smoothstep(22.,36.,d)*(1.-smoothstep(48.,61.,d))+smoothstep(84.,95.,d);
     vec3 green=mix(vec3(.115,.205,.055),vec3(.41,.56,.15),sun);
     tone=green*(.48+min(1.,p.y*4.))*(.79+.3*fract(seed*13.))*(1.-.26*woods);
     float tint=fract(seed*31.);
     vec3 petals=tint<.58?vec3(1.,.98,.88):tint<.8?vec3(1.,.76,.22):vec3(.79,.66,1.);
     if(part>1.)tone=(part<3.?vec3(.98,.55,.065):petals)*(.65+.35*sun)*(1.-.22*woods);
     p.y-=smoothstep(7.,12.,cameraPosition.z-anchor.z)*.7;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(anchor.xyz+p,1.);
   }`,
    fragmentShader: `varying vec3 tone; void main(){
        // Match the terrain in both the direct and linear offscreen passes.
        gl_FragColor=sRGBTransferEOTF(vec4(tone,1.));
        #include <colorspace_fragment>
      }`,
  });
  const strips: {
    start: number;
    strip: Mesh<InstancedBufferGeometry>;
    select: ReturnType<typeof instanceWindow>;
  }[] = [];
  for (let start = 9; start < 154; start += 5) {
    const flowering: number[] = [],
      foliage: number[] = [];
    const step = mobile ? 0.165 : 0.124;
    for (let z = start; z < start + 5; z += step) {
      for (let lateral = -4.7; lateral < 4.7; lateral += step) {
        const d = z + rng() * step,
          x = trail(d) + lateral + rng() * step;
        if ((d > 64.45 && d < 85.65) || d > 152 || Math.abs(d - stream(x)) < 2.75) continue;
        if (Math.abs(x - trail(d)) < (d > 90 && d < 136 ? 1.24 : 0.74) + rng() * 0.22) continue;
        if (d > 89 && d < 136 && platformDistance(x, d) < 0.45) continue;
        if (rng() > smooth(d, 9, 11.7)) continue;
        // The shader always collapses the flower above .23 + .43 * 1.
        // Don't submit those degenerate triangles in either render pass.
        const seed = rng();
        const roots = start < 84 && seed <= 0.661 ? flowering : foliage;
        roots.push(x, ground(x, d) - 0.034, -d, seed);
      }
    }
    for (const roots of [flowering, foliage]) {
      if (!roots.length) continue;
      const geo = new InstancedBufferGeometry();
      const anchor = new InstancedBufferAttribute(new Float32Array(roots), 4);
      geo.setAttribute("position", position);
      geo.setAttribute("part", part);
      geo.setAttribute("anchor", anchor);
      geo.setIndex(roots === flowering ? index : leaves);
      geo.instanceCount = anchor.count;
      const strip = new Mesh(geo, material);
      strip.frustumCulled = false;
      // Include the strongest gust, the largest scale and the 70cm sink.
      const bounds = anchor.array.slice() as Float32Array;
      for (let i = 3; i < bounds.length; i += 4) bounds[i] = 1.05;
      strips.push({ start, strip, select: instanceWindow(bounds, anchor) });
      group.add(strip);
    }
  }
  return Object.assign(group, {
    update(d: number, view: Frustum, reflection?: Frustum) {
      for (const { start, strip, select } of strips) {
        strip.visible = start < d + 13 && start + 6 > d;
        if (strip.visible) strip.geometry.instanceCount = select(view, reflection);
      }
    },
  });
}
