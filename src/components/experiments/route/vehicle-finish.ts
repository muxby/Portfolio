import { vertexStride } from "./vehicle-mesh";

export const finishStride = 4 * Float32Array.BYTES_PER_ELEMENT;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
const smooth = (value: number, low: number, high: number) => {
  const x = clamp((value - low) / (high - low), 0, 1);
  return x * x * (3 - 2 * x);
};

/** The FDV format holds baked color, not glue-on textures or a material table.
 * Interpret its broad, already-authored paint/glass palettes and keep rubber
 * and dark trim matte. This only weights reflected light, never edits color. */
export function clearCoatWeight(
  r: number,
  g: number,
  b: number,
  groundHeight: number,
  side: number,
) {
  const tint = Math.max(r, g, b) - Math.min(r, g, b);
  const brightness = r * 0.2126 + g * 0.7152 + b * 0.0722 + 0.17 * tint;
  const aboveWheel = smooth(
    groundHeight,
    0.19,
    Math.abs(side) > 0.3 ? 0.36 : 0.295,
  );
  const visible = smooth(brightness, 0.20, 0.36) * aboveWheel;
  const glass = smooth(b - r, 0.015, 0.082) * (1 - smooth(g - b, 0.045, 0.09));
  const painted = smooth(tint, 0.028, 0.12);
  const neutral = 0.28 + 0.3 * painted;
  return visible * (neutral + (0.78 - neutral) * glass);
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
  "attribute vec4 rideFinish;varying mediump vec4 vRideFinish;";

export const vehicleFinishVertex = `
  vRideFinish=vec4(0.0);
  if(rideFinish.w>0.0){
    vec3 n=rideFinish.xyz;
    n.yz=vec2(n.y*twist.z+n.z*twist.w,n.z*twist.z-n.y*twist.w);
    n.xy=vec2(n.x*twist.x-n.y*twist.y,n.x*twist.y+n.y*twist.x);
    vRideFinish=vec4(n.x*scale.z-n.z*scale.w,n.y,n.x*scale.w+n.z*scale.z,rideFinish.w);
  }
`;

export const vehicleFinishFragmentDeclarations =
  "varying mediump vec4 vRideFinish;uniform vec3 rideView;";

export const vehicleFinishFragment = `
  if(vRideFinish.w>.002){
    vec3 V=normalize(rideView);
    vec3 N=normalize(vRideFinish.xyz+vec3(0.0,.00001,0.0));
    if(dot(N,V)<0.0)N=-N;
    vec3 H=normalize(V+vec3(-.45,.77,.44));
    float nH=max(dot(N,H),0.0);
    float coat=pow(nH,22.0);
    float broad=nH*nH*nH;
    float rim=1.0-clamp(dot(N,V),0.0,1.0);
    rim=rim*rim*rim;
    float sky=smoothstep(.26,.91,N.y);
    float tint=min(.13,vRideFinish.w*(.106*coat+.032*broad+.045*sky+.034*rim));
    paint=mix(paint,mix(vec3(.93,.95,.99),vec3(1.0,.956,.847),coat),tint);
  }
`;
