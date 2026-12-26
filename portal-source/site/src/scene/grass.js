import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
  Vector4,
  Color,
  MeshLambertMaterial,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Euler,
  InstancedBufferAttribute,
} from 'three'
import { randomStream } from './math.js'
import { patchMaterial, insertShader } from './surfaces.js'
const GRASS_SEGMENTS = 3
const grassGLSL = `
  vec3 base = (modelMatrix * vec4(aRoot.xyz, 1.0)).xyz;
  float hgt = aRoot.w;
  float kk = clamp(position.y, 0.0, 1.0);
  kk *= kk;
  // the cursor parts the grass: the push grows from nothing on the ray itself (so a blade
  // right under it never flips from one side to the other) to its peak a little way out,
  // then fades — smooth everywhere, however the hand moves
  float cd, ca;
  vec3 away = cursorAway(base + vec3(0.0, hgt * 0.6, 0.0), cd, ca);
  float push = cd * exp(-cd * cd / 2.6) * 1.6 * (0.45 + uCursorVel * 1.3);
  // wind: two slow swells rolling across the field and a flutter of each blade's own
  float ph = dot(base.xz, vec2(0.62, 0.39));
  vec3 wind = vec3(sin(uTime * 0.9 + ph) + 0.45 * sin(uTime * 1.9 + base.z * 0.7 + aVar * 6.28), 0.0,
                   cos(uTime * 0.7 + ph * 0.8) + 0.45 * sin(uTime * 2.3 + base.x * 0.6 + aVar * 3.1)) * 0.075;
  away.y = 0.0;
  vec3 disp = (wind * uWind + away * push) * hgt * kk * 1.4;
  if (uShockA > 0.001) {
    vec2 sv = base.xz - uShock.xz;
    float sd = length(sv);
    float band = exp(-pow((sd - uShock.w) / 0.9, 2.0)) + 0.35 * smoothstep(uShock.w, 0.0, sd);
    disp.xz += sv / max(sd, 1e-3) * band * uShockA * hgt * kk * 2.4;
  }
  // the lens parts the grass: when the camera is down among the blades, the ones round it
  // lean away and duck, as they would round a body walking through (so none fills the frame)
  vec3 toC = base - cameraPosition;
  float dC = length(toC.xz);
  float low = smoothstep(hgt * 1.3, hgt * 0.5, cameraPosition.y - base.y);
  float near = (1.0 - smoothstep(0.5, 0.6 + hgt * 1.4, dC)) * low;
  disp.xz += toC.xz / max(dC, 1e-3) * near * hgt * kk * 0.9;
  disp.y -= length(disp) * 0.45 * kk;
  vec4 fw = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
  fw.xyz = mix(fw.xyz, base, near * 0.65);
  fw.xyz += disp;
  vec4 mvPosition = viewMatrix * fw;
  gl_Position = projectionMatrix * mvPosition;
`
function bladeGeometry(subdivisions = 8) {
  const vertices = []
  const normals = []
  const indices = []
  for (let r = 0; r <= subdivisions; r++) {
    const i = r / subdivisions
    const a = 0.5 * (1 - i ** 1.5)
    const o = i * i * 0.24
    const s = 0.45 - 0.25 * i
    if (r < subdivisions) {
      vertices.push(-a, i, o, a, i, o)
      normals.push(-0.3, 1, s, 0.3, 1, s)
    } else {
      vertices.push(0, i, o)
      normals.push(0, 1, s)
    }
  }
  for (let t = 0; t < subdivisions - 1; t++) {
    const e = t * 2
    indices.push(e, e + 1, e + 2, e + 1, e + 3, e + 2)
  }
  const last = (subdivisions - 1) * 2
  indices.push(last, last + 1, last + 2)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setIndex(indices)
  const normal = geometry.attributes.normal
  const vector = new Vector3()
  for (let e = 0; e < normal.count; e++) {
    vector.fromBufferAttribute(normal, e).normalize()
    normal.setXYZ(e, vector.x, vector.y, vector.z)
  }
  return geometry
}
function createGrass({
  count = 6e3,
  seed = 7,
  placer: placer,
  ground = null,
  tuft = null,
  hMin = 0.25,
  hMax = 0.8,
  width = 0.04,
  lean = 0.28,
  base = '#07070a',
  tipA = '#3a3448',
  tipB = '#2a3a48',
  glow = '#000000',
  glowAmt = 0,
  rim = 0.25,
  wind = 1,
} = {}) {
  const random = randomStream(seed)
  const blade = bladeGeometry()
  hMin *= GRASS_SEGMENTS
  hMax *= GRASS_SEGMENTS
  width *= 1.3
  const uniforms = {
    uWind: {
      value: wind,
    },
    uShock: {
      value: new Vector4(0, 0, 0, 0),
    },
    uShockA: {
      value: 0,
    },
    uBase: {
      value: new Color(base),
    },
    uTipA: {
      value: new Color(tipA),
    },
    uTipB: {
      value: new Color(tipB),
    },
    uGlow: {
      value: new Color(glow),
    },
    uGlowAmt: {
      value: glowAmt,
    },
    uRimAmt: {
      value: rim,
    },
  }
  const material = patchMaterial(
    new MeshLambertMaterial({
      color: '#ffffff',
      side: 2,
    }),
    {
      key: 'grass',
      uniforms: uniforms,
      keyShadeGlow: true,
      vertex: (e) => {
        e = insertShader(
          e,
          '#include <common>',
          'uniform float uWind, uShockA; uniform vec4 uShock; attribute vec4 aRoot; attribute float aVar; varying float vBY; varying float vVar;',
        )
        e = insertShader(e, '#include <begin_vertex>', 'vBY = position.y; vVar = aVar;')
        e = e.replace('#include <project_vertex>', grassGLSL)
        return e.replace(
          '#include <worldpos_vertex>',
          `
        #if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
          vec4 worldPosition = fw;
        #endif`,
        )
      },
      fragment: (e) => {
        e = insertShader(
          e,
          '#include <common>',
          'uniform vec3 uBase, uTipA, uTipB, uGlow; uniform float uGlowAmt, uRimAmt; varying float vBY; varying float vVar;',
        )
        e = insertShader(
          e,
          '#include <color_fragment>',
          `
        vec3 tipC = mix(uTipA, uTipB, vVar);
        diffuseColor.rgb = mix(uBase, tipC, smoothstep(0.0, 1.0, vBY)) * (0.4 + 1.0 * fract(vVar * 7.31));
        diffuseColor.rgb *= mix(0.3, 1.0, smoothstep(0.0, 0.45, vBY)); // dark down in the thatch
      `,
        )
        return insertShader(
          e,
          '#include <emissivemap_fragment>',
          `
        float bRim = pow(1.0 - saturate(abs(dot(normal, normalize(vViewPosition)))), 2.0);
        totalEmissiveRadiance += tipC * bRim * uRimAmt * vBY;
        totalEmissiveRadiance += uGlow * uGlowAmt * pow(vBY, 3.0) * (0.35 + 0.65 * vVar);
      `,
        )
      },
    },
  )
  const mesh = new InstancedMesh(blade, material, count)
  const matrix = new Matrix4()
  const rotation = new Quaternion()
  const angles = new Euler(0, 0, 0, 'YXZ')
  const position = new Vector3()
  const scale = new Vector3()
  const target = new Vector3()
  const colors = new Float32Array(count * 4)
  const phases = new Float32Array(count)
  const place = (e, t, n, r, i, a, o, s, c) => {
    position.set(t, n, r)
    angles.set(o, a, s)
    rotation.setFromEuler(angles)
    target.set(c, i, i)
    matrix.compose(position, rotation, target)
    mesh.setMatrixAt(e, matrix)
    colors[e * 4] = t
    colors[e * 4 + 1] = n
    colors[e * 4 + 2] = r
    colors[e * 4 + 3] = i
    phases[e] = random()
  }
  let current = 0
  for (; current < count;) {
    placer(scale, random)
    if (!tuft) {
      const e = hMin + random() * (hMax - hMin)
      place(
        current++,
        scale.x,
        scale.y - 0.02,
        scale.z,
        e,
        random() * 6.283,
        (random() - 0.3) * lean,
        (random() - 0.5) * lean * 0.6,
        width * (0.7 + random() * 0.6),
      )
      continue
    }
    const t = 0.75 + random() * 0.5
    for (let n = 0; n < tuft.n && current < count; n++) {
      const e = random() * 6.283
      const n = Math.sqrt(random()) * tuft.r * t
      const l = scale.x + Math.cos(e) * n
      const u = scale.z + Math.sin(e) * n
      const d = ground ? ground(l, u) : scale.y
      const f = n / (tuft.r * t)
      const p = (hMin + random() * (hMax - hMin)) * t * (1 - f * 0.45)
      place(
        current++,
        l,
        d - 0.03,
        u,
        p,
        Math.atan2(Math.cos(e), Math.sin(e)) + (random() - 0.5) * 0.6,
        lean * (0.3 + f * 1.4) * (0.6 + random() * 0.6),
        (random() - 0.5) * 0.2,
        width * (0.7 + random() * 0.6),
      )
    }
  }
  blade.setAttribute('aRoot', new InstancedBufferAttribute(colors, 4))
  blade.setAttribute('aVar', new InstancedBufferAttribute(phases, 1))
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  mesh.name = 'grass'
  return {
    mesh: mesh,
    group: mesh,
    material: material,
    uniforms: uniforms,
  }
}
export { createGrass }
