import { vertexStride } from "./vehicle-mesh";

export const finishStride = 4 * Float32Array.BYTES_PER_ELEMENT;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
const smooth = (value: number, low: number, high: number) => {
  const x = clamp((value - low) / (high - low), 0, 1);
  return x * x * (3 - 2 * x);
};

// These are broad color properties shared by the existing cyan/blue glazing.
const glassThresholds = {
  cyan: [0.025, 0.089],
  blue: [-0.033, 0.015],
  light: [0.18, 0.295],
} as const;
const textThresholds = (p: readonly [number, number]) =>
  p.map((q) => q.toFixed(3)).join(",");

export function glassFinishWeight(r: number, g: number, b: number) {
  const light = r * 0.2126 + g * 0.7152 + b * 0.0722;
  return (
    smooth(Math.max(g, b) - r, ...glassThresholds.cyan) *
    smooth(b - g, ...glassThresholds.blue) *
    smooth(light, ...glassThresholds.light)
  );
}

/** The FDV format holds baked color, not textures or material indices.
 * Preserve the authored colors. Weight their clear coat by broad palette and
 * height, so the rubber, dark trim, and matte upholstery do not catch sky. */
export function clearCoatWeight(
  r: number,
  g: number,
  b: number,
  groundHeight: number,
  side: number,
) {
  const tint = Math.max(r, g, b) - Math.min(r, g, b);
  const light = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const aboveWheel = smooth(
    groundHeight,
    0.19,
    Math.abs(side) > 0.3 ? 0.36 : 0.295,
  );
  const visible = smooth(light + 0.17 * tint, 0.2, 0.36);
  const painted = smooth(tint, 0.028, 0.12);
  const interior =
    (1 - smooth(Math.abs(side), 0.24, 0.34)) *
    smooth(r - b, 0.22, 0.34) *
    smooth(g - r * 0.45, 0.032, 0.086);
  const panel = visible * (0.33 + 0.37 * painted) * (1 - 0.9 * interior);
  return aboveWheel * Math.max(panel, glassFinishWeight(r, g, b) * 0.79);
}

/** Derive one smooth normal per indexed vertex, without welding across the
 * artist's existing hard seams or altering the input mesh. One CPU pass after
 * download, one compact four-number attribute, no extra network resource. */
export function buildVehicleFinish(vertices: Uint8Array, indices: Uint8Array) {
  const view = new DataView(
    vertices.buffer,
    vertices.byteOffset,
    vertices.byteLength,
  );
  const order = new DataView(
    indices.buffer,
    indices.byteOffset,
    indices.byteLength,
  );
  const n = vertices.byteLength / vertexStride;
  const finish = new Float32Array(n * 4);
  const xyz = (index: number, axis: number) =>
    view.getFloat32(index * vertexStride + axis * 4, true);

  for (let i = 0; i < order.byteLength; i += 6) {
    const a = order.getUint16(i, true),
      b = order.getUint16(i + 2, true),
      c = order.getUint16(i + 4, true);
    const ax = xyz(a, 0),
      ay = xyz(a, 1),
      az = xyz(a, 2);
    const ux = xyz(b, 0) - ax,
      uy = xyz(b, 1) - ay,
      uz = xyz(b, 2) - az;
    const vx = xyz(c, 0) - ax,
      vy = xyz(c, 1) - ay,
      vz = xyz(c, 2) - az;
    const nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-20) continue;
    for (const j of [a * 4, b * 4, c * 4]) {
      finish[j] = finish[j]! + nx;
      finish[j + 1] = finish[j + 1]! + ny;
      finish[j + 2] = finish[j + 2]! + nz;
    }
  }

  for (let i = 0; i < n; i++) {
    const j = i * 4,
      at = i * vertexStride;
    const len = Math.hypot(finish[j]!, finish[j + 1]!, finish[j + 2]!);
    if (len < 1e-10) {
      finish[j + 1] = 1;
      continue;
    }
    finish[j] = finish[j]! / len;
    finish[j + 1] = finish[j + 1]! / len;
    finish[j + 2] = finish[j + 2]! / len;
    finish[j + 3] = clearCoatWeight(
      view.getUint8(at + 20) / 255,
      view.getUint8(at + 21) / 255,
      view.getUint8(at + 22) / 255,
      xyz(i, 1),
      xyz(i, 2),
    );
  }
  return finish;
}

export const vehicleFinishVertexDeclarations =
  "attribute vec4 rideFinish;varying mediump vec4 vRideFinish;varying mediump vec3 vRideOffset;";

export const vehicleFinishVertex = `
  vRideFinish=vec4(0.0);
  vRideOffset=vec3(0.0);
  if(rideFinish.w>0.0){
    vec3 n=rideFinish.xyz;
    n.yz=vec2(n.y*twist.z+n.z*twist.w,n.z*twist.z-n.y*twist.w);
    n.xy=vec2(n.x*twist.x-n.y*twist.y,n.x*twist.y+n.y*twist.x);
    vRideFinish=vec4(n.x*scale.z-n.z*scale.w,n.y,n.x*scale.w+n.z*scale.z,rideFinish.w);
    vRideOffset=q-model.xyz;
  }
`;

export const vehicleFinishFragmentDeclarations =
  "varying mediump vec4 vRideFinish;varying mediump vec3 vRideOffset;uniform vec3 rideView;";

export const vehicleFinishFragment = `
  if(vRideFinish.w>.002){
    vec3 V=normalize(rideView);
    vec3 N=normalize(vRideFinish.xyz+vec3(0.0,.00001,0.0));
    float facing=dot(N,V);
    if(facing<0.0)N=-N;
    facing=clamp(abs(facing),0.0,1.0);
    vec3 R=reflect(-V,N);

    // A broad horizon and a finite sky opening give a readable, soft band
    // that travels over the paint with view, roll, and curvature. Ground is
    // less reflective and warmer; pigment stays visible between highlights.
    float horizon=smoothstep(-.42,.04,R.y)*(1.0-smoothstep(.20,.70,R.y));
    float upward=smoothstep(-.33,.34,R.y);
    vec3 environment=mix(vec3(.425,.413,.333),vec3(.626,.748,.827),upward);
    environment=mix(environment,vec3(.908,.901,.823),horizon*.70);
    vec3 panel=normalize(vec3(-.78,2.50,-1.65)-.78*vRideOffset);
    float reflected=clamp(dot(R,panel),0.0,1.0);
    float soft=smoothstep(.53,.985,reflected);
    float bright=soft*soft;
    environment=mix(environment,vec3(.965,.982,1.0),bright*.92);

    float edge=1.0-facing;
    float fresnel=edge*edge*edge;
    float lighting=dot(paint,vec3(.2126,.7152,.0722));
    float glass=smoothstep(${textThresholds(glassThresholds.cyan)},max(paint.g,paint.b)-paint.r)
      *smoothstep(${textThresholds(glassThresholds.blue)},paint.b-paint.g)
      *smoothstep(${textThresholds(glassThresholds.light)},lighting);
    float bodyFilm=.062+.245*soft+.105*horizon+.155*fresnel;
    float glassFilm=.219+.39*bright+.284*horizon+.245*fresnel;
    vec3 coolGlass=mix(vec3(.245,.392,.462),vec3(.700,.857,.942),upward);
    coolGlass=mix(coolGlass,vec3(.911,.967,.988),max(bright,horizon*.84));
    float strength=min(.49,vRideFinish.w*mix(bodyFilm,glassFilm,glass));
    paint=mix(paint,mix(environment,coolGlass,glass),strength);
  }
`;
