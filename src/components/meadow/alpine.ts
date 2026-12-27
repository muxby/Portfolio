import { DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import { channel, smooth } from "./route";

// Survey points along the three ridges of alpine.webp in source pixels.
// Project each ridge back along the opening lens at its own distance.
const cols = [0, 120, 240, 340, 480, 580, 710, 845, 965, 1080, 1200, 1340, 1490, 1672];
const profile = (heights: number[]) => channel(cols.map((x, i) => [x, heights[i]!]));
const mountains = profile([532, 519, 530, 508, 505, 526, 520, 530, 516, 522, 515, 506, 472, 456]);
const foothills = profile([584, 585, 601, 586, 575, 551, 570, 585, 579, 569, 531, 508, 479, 456]);
const pasture = profile([638, 667, 682, 688, 678, 659, 636, 602, 579, 569, 531, 508, 479, 456]);
const field = profile([695, 708, 724, 719, 704, 690, 674, 658, 647, 640, 620, 604, 569, 522]);
export const sourceAspect = 1672 / 941;
const pitch = 0.105,
  sine = Math.sin(pitch),
  cosine = Math.cos(pitch),
  lens = Math.tan((Math.PI * 21) / 180);
export function onRay(u: number, v: number, d: number) {
  const rise = (1 - 2 * v) * lens;
  const length = d / (cosine - rise * sine);
  return [
    length * (2 * u - 1) * sourceAspect * lens,
    3.06 + length * (sine + cosine * rise),
    -d,
  ] as const;
}

// The near hill has a real crest and a reverse slope down to the trail.
// The front surface and every stem use the same elevation.
export function meadowGround(x: number, d: number) {
  const bank = smooth(x, -0.35, 6.4);
  return (
    1.62 +
    smooth(d, 2.1, 6.2) * (0.51 + 0.83 * bank) +
    0.043 * Math.sin(1.7 * x + 0.82 * d) +
    0.027 * Math.sin(2.35 * d - 0.53 * x)
  );
}

// Rest-pose projection is fixed in world space. As the camera moves,
// the painted grain remains attached to each blade and patch of soil.
export const projection = /* glsl */ `
vec2 alpineUV(vec3 p) {
  float depth=-p.z*${cosine} + p.y*${sine};
  vec2 uv=.5+.5*vec2(p.x/${sourceAspect},p.y*${cosine}+p.z*${sine})/(max(.1,depth)*${lens});
  return 1.-abs(mod(uv,2.)-1.);
}`;

export function alpine(image: Texture) {
  const width = 384,
    height = 76;
  const geometry = new PlaneGeometry(1, 1, width, height);
  const pos = geometry.getAttribute("position"),
    uv = geometry.getAttribute("uv");
  for (let i = 0; i <= width; i++) {
    // Continue well past the sides of the first frame for the first turn.
    const t = (2 * i) / width - 1;
    const u = 0.5 + 0.93 * t + 0.55 * t * t * t;
    const x = (1 - Math.abs(u - 1)) * 1672;
    const top = mountains(Math.abs(x));
    const hills = Math.max(top + 1, foothills(Math.abs(x)));
    const near = Math.max(hills + 1, pasture(Math.abs(x)));
    const rows = channel([
      [0, -220],
      [14, top],
      [31, hills],
      [48, near],
      [60, field(Math.abs(x))],
      [height, 1070],
    ]);
    const depths = channel([
      [0, 92],
      [14, 85],
      [31, 51 + 6 * Math.sin(u * 15)],
      [48, 27 + 2 * Math.cos(u * 23)],
      [60, 18],
      [height, 15],
    ]);
    for (let j = 0; j <= height; j++) {
      const v = rows(j) / 941,
        k = j * (width + 1) + i;
      pos.setXYZ(k, ...onRay(u, v, depths(j)));
      uv.setXY(k, u, 1 - v);
    }
  }
  const material = new ShaderMaterial({
    side: DoubleSide,
    depthWrite: false,
    uniforms: { view: { value: image }, time: { value: 0 }, wind: { value: 0 } },
    vertexShader: `varying vec2 coord;
      uniform float time,wind;
      void main(){
        coord=uv;
        vec3 p=position;
        float cloud=smoothstep(.5,.81,uv.y);
        p.x+=cloud*(1.3*sin(time*.07)+.92*sin(wind*.105));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `uniform sampler2D view;
      uniform float wind;
      varying vec2 coord;
      void main(){
        vec2 uv=vec2(1.-abs(mod(coord.x,2.)-1.),clamp(coord.y,.002,.997));
        vec3 col=texture2D(view,uv).rgb;
        float meadow=smoothstep(.0,.11,col.g-col.b)*(1.-smoothstep(.23,.48,uv.y));
        float gust=sin(uv.x*38.+18.*uv.y-wind)*cos(uv.y*115.-uv.x*26.+wind*.47);
        col*=1.+meadow*gust*.055;
        // The route bends out of the open basin into blue atmospheric haze.
        col=mix(col,vec3(.787,.845,.888),smoothstep(12.,23.,-cameraPosition.z));
        gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
        #include <colorspace_fragment>
      }`,
  });
  const peaks = new Mesh(geometry, material);
  peaks.renderOrder = -9;
  return peaks;
}
