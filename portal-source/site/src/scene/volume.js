import {
  WebGLRenderTarget,
  NearestFilter,
  BufferGeometry,
  Float32BufferAttribute,
  ShaderMaterial,
  Mesh,
  Camera,
  Data3DTexture,
  RGBAFormat,
  UnsignedByteType,
  LinearMipmapLinearFilter,
  LinearFilter,
  RepeatWrapping,
} from 'three'
const NOISE_SIZE = 128
const PERIOD = 16
const COLUMNS = 16
const bakeShader = `
vec3 h33(vec3 p3){ p3 = fract(p3 * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yxz + 33.33); return fract((p3.xxy + p3.yxx) * p3.zyx); }
// a unit vector at each corner of the lattice, the lattice wrapping every PERIOD cells
vec3 G(vec3 i){ return normalize(h33(mod(i, ${PERIOD}.0) + 0.5) * 2.0 - 1.0); }
void main(){
  // the slices are laid out side by side: which one this pixel is in, and where in it
  vec2 px = floor(gl_FragCoord.xy);
  vec2 tile = floor(px / ${NOISE_SIZE}.0);
  vec3 x = (vec3(px - tile * ${NOISE_SIZE}.0, tile.y * ${COLUMNS}.0 + tile.x) + 0.5) * (${PERIOD}.0 / ${NOISE_SIZE}.0);
  vec3 i = floor(x), f = fract(x);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec3 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec3 ga = G(i), gb = G(i + vec3(1, 0, 0)), gc = G(i + vec3(0, 1, 0)), gd = G(i + vec3(1, 1, 0));
  vec3 ge = G(i + vec3(0, 0, 1)), gf = G(i + vec3(1, 0, 1)), gg = G(i + vec3(0, 1, 1)), gh = G(i + vec3(1, 1, 1));
  float va = dot(ga, f), vb = dot(gb, f - vec3(1, 0, 0)), vc = dot(gc, f - vec3(0, 1, 0)), vd = dot(gd, f - vec3(1, 1, 0));
  float ve = dot(ge, f - vec3(0, 0, 1)), vf = dot(gf, f - vec3(1, 0, 1)), vg = dot(gg, f - vec3(0, 1, 1)), vh = dot(gh, f - vec3(1, 1, 1));
  float k = -va + vb + vc - vd + ve - vf - vg + vh;
  float v = va + u.x * (vb - va) + u.y * (vc - va) + u.z * (ve - va) + u.x * u.y * (va - vb - vc + vd) + u.y * u.z * (va - vc - ve + vg) + u.z * u.x * (va - vb - ve + vf) + k * u.x * u.y * u.z;
  vec3 d = ga + u.x * (gb - ga) + u.y * (gc - ga) + u.z * (ge - ga) + u.x * u.y * (ga - gb - gc + gd) + u.y * u.z * (ga - gc - ge + gg) + u.z * u.x * (ga - gb - ge + gf) + (-ga + gb + gc - gd + ge - gf - gg + gh) * u.x * u.y * u.z
         + du * (vec3(vb, vc, ve) - va + u.yzx * vec3(va - vb - vc + vd, va - vc - ve + vg, va - vb - ve + vf) + u.zxy * vec3(va - vb - ve + vf, va - vb - vc + vd, va - vc - ve + vg) + u.yzx * u.zxy * k);
  // the noise stays inside ±0.66 and its slope inside ±2: spread each over the 8 bits
  gl_FragColor = vec4(v / 1.32 + 0.5, d / 4.0 + 0.5);
}`
function bakeNoise(renderer) {
  const width = 2048
  const height = 1024
  const target = new WebGLRenderTarget(width, height, {
    depthBuffer: false,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    generateMipmaps: false,
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const material = new ShaderMaterial({
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: bakeShader,
    depthTest: false,
    depthWrite: false,
  })
  const quad = new Mesh(geometry, material)
  quad.frustumCulled = false
  const previous = renderer.getRenderTarget()
  renderer.setRenderTarget(target)
  renderer.render(quad, new Camera())
  const pixels = new Uint8Array(width * height * 4)
  renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels)
  renderer.setRenderTarget(previous)
  target.dispose()
  geometry.dispose()
  material.dispose()
  const volume = new Uint8Array(16384 * NOISE_SIZE * 4)
  for (let e = 0; e < NOISE_SIZE; e++) {
    const n = e % COLUMNS
    const r = (e / COLUMNS) | 0
    for (let i = 0; i < NOISE_SIZE; i++) {
      const a = ((r * NOISE_SIZE + i) * width + n * NOISE_SIZE) * 4
      volume.set(pixels.subarray(a, a + 512), (e * NOISE_SIZE + i) * 512)
    }
  }
  const texture = new Data3DTexture(volume, NOISE_SIZE, NOISE_SIZE, NOISE_SIZE)
  texture.format = RGBAFormat
  texture.type = UnsignedByteType
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping
  texture.generateMipmaps = true
  texture.needsUpdate = true
  renderer.initTexture(texture)
  return texture
}
export { bakeNoise }
