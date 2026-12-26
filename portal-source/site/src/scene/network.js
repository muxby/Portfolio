import {
  DataTexture,
  RedFormat,
  UnsignedByteType,
  NearestFilter,
  RepeatWrapping,
  Vector3,
  BufferAttribute,
  CatmullRomCurve3,
  Color,
  Mesh,
  MeshStandardMaterial,
  BoxGeometry,
  PlaneGeometry,
  ShaderMaterial,
  CylinderGeometry,
} from 'three'
import { Chapter } from './chapter.js'
import { randomStream } from './math.js'
import { sweptTube } from './sculpture.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { patchMaterial, insertShader } from './surfaces.js'
import { sharedUniforms, fogUniforms, uniformsGLSL, fogGLSL } from './uniforms.js'
import { noiseGLSL } from './noise.js'
import { createDust } from './dust.js'
import { createClouds } from './clouds.js'
const glyphs = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 17, 25, 21, 19, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 17, 10, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14],
  1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 2, 4, 8, 31],
  3: [31, 2, 4, 2, 1, 17, 14],
  4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 30, 1, 1, 17, 14],
  6: [6, 8, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 2, 12],
  '.': [0, 0, 0, 0, 0, 12, 12],
  '-': [0, 0, 0, 31, 0, 0, 0],
  ':': [0, 12, 12, 0, 12, 12, 0],
  '/': [0, 1, 2, 4, 8, 16, 0],
  '>': [8, 4, 2, 1, 2, 4, 8],
  '·': [0, 0, 0, 4, 0, 0, 0],
  '+': [0, 4, 4, 31, 4, 4, 0],
  ' ': [0, 0, 0, 0, 0, 0, 0],
}
function matrixTexture(text) {
  const characters = [...text.toUpperCase()]
  const rows = characters.length * 9
  const pixels = new Uint8Array(7 * rows)
  characters.forEach((e, t) => {
    const i = glyphs[e] || glyphs[' ']
    for (let e = 0; e < 7; e++)
      for (let a = 0; a < 5; a++)
        if (i[e] & (1 << (4 - a))) {
          const i = rows - 1 - (t * 9 + 1 + e)
          pixels[i * 7 + (a + 1)] = 255
        }
  })
  const texture = new DataTexture(pixels, 7, rows, RedFormat, UnsignedByteType)
  texture.magFilter = texture.minFilter = NearestFilter
  texture.wrapT = RepeatWrapping
  texture.needsUpdate = true
  return {
    tex: texture,
    rows: rows,
  }
}
const messages = [
  'ONE THREAD · ONE THREAD · ',
  'ORIGIN > MEMORY > REFRACTION > ',
  'WORK · THRESHOLD · NETWORK · ',
  'NETWORK 06 · ALL CONNECTED · ',
  'SIGNAL 001 · 002 · 003 · ',
  'HOLD ON · HOLD ON · ',
  '06:32:17 · LINK OK · ',
  'EVERYTHING IS CONNECTED · ',
  'ETHER OS · WA ECOM · XAI · CITYMIND · ',
  'FOLLOW THE RED LINE · ',
  'SYNC 99.8% · NODE 42 · ',
  'THE THREAD HOLDS · ',
]
function buildNetwork(context) {
  const layout = context.layout
  const chapter = new Chapter({
    id: 'network',
    index: 5,
    origin: layout.network,
    yaw: layout.networkYaw,
  })
  const random = randomStream(700)
  const hub = new Vector3(0, 0, -8)
  const segments = []
  const addSegment = (e, t, n, r, i, o) => {
    const s = sweptTube(e, {
      segments: o,
      radial: 5,
      radius: () => i,
    })
    const c = s.attributes.position.count
    const l = s.attributes.uv
    const u = new Float32Array(c)
    const d = new Float32Array(c * 2)
    const f = new Float32Array(c)
    const p = e.getLength()
    for (let e = 0; e < c; e++) {
      const i = l.getX(e)
      u[e] = t(i)
      d[e * 2] = n
      d[e * 2 + 1] = r
      f[e] = i * p
    }
    s.setAttribute('aW', new BufferAttribute(u, 1))
    s.setAttribute('aSeed', new BufferAttribute(d, 2))
    s.setAttribute('aL', new BufferAttribute(f, 1))
    s.deleteAttribute('uv')
    segments.push(s)
  }
  for (let e = 0; e < 300; e++) {
    const e = random() * Math.PI * 2
    const t = 2.2 + random() ** 0.7 * 34
    const n = hub.x + Math.cos(e) * t
    const a = hub.z + Math.sin(e) * t * 1.2
    const s = 14 + random() * 30
    const c = new Vector3((random() - 0.5) * 1.2, 0, (random() - 0.5) * 1.2)
    const l = []
    for (let e = 0; e <= 6; e++) {
      const t = e / 6
      l.push(new Vector3(n + c.x * t * t, 34 - s * t, a + c.z * t * t))
    }
    addSegment(
      new CatmullRomCurve3(l),
      (e) => e * e,
      random(),
      +(random() < 0.28),
      0.028 + random() * 0.05,
      56,
    )
  }
  for (let e = 0; e < 70; e++) {
    const e = random() * Math.PI * 2
    const t = 4 + random() * 30
    const n = new Vector3(hub.x + Math.cos(e) * t, 34 - random() * 4, hub.z + Math.sin(e) * t)
    const a = e + (random() - 0.5) * 1.2
    const s = t + (random() - 0.5) * 10
    const c = new Vector3(hub.x + Math.cos(a) * s, 34 - random() * 4, hub.z + Math.sin(a) * s)
    const l = 6 + random() * 18
    const u = []
    for (let e = 0; e <= 10; e++) {
      const t = e / 10
      const r = n.clone().lerp(c, t)
      r.y -= l * 4 * t * (1 - t)
      u.push(r)
    }
    addSegment(
      new CatmullRomCurve3(u),
      (e) => Math.sin(Math.PI * e),
      random(),
      +(random() < 0.35),
      0.03 + random() * 0.04,
      72,
    )
  }
  const geometry = mergeGeometries(segments)
  const uniforms = {
    uPulseCol: {
      value: new Color('#ff3a24').multiplyScalar(5),
    },
  }
  const mesh = new Mesh(
    geometry,
    patchMaterial(
      new MeshStandardMaterial({
        color: '#0b0707',
        roughness: 0.34,
        metalness: 0.55,
      }),
      {
        key: 'cables',
        uniforms: uniforms,
        vertex: (e) => {
          e = insertShader(
            e,
            '#include <common>',
            'attribute float aW; attribute vec2 aSeed; attribute float aL; varying float vL; varying vec2 vSeed;',
          )
          return insertShader(
            e,
            '#include <begin_vertex>',
            `
        vec3 wq = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vec3 sway = vec3(snoise(vec3(aSeed.x * 40.0, uTime * 0.18, 0.0)), 0.0, snoise(vec3(aSeed.x * 40.0, uTime * 0.18, 5.0))) * 0.7;
        sway += vec3(sin(uTime * 0.9 + aSeed.x * 30.0 + transformed.y * 0.15), 0.0, cos(uTime * 0.7 + aSeed.x * 20.0)) * 0.12;
        // the cursor parts them in a wide, soft wake: nothing on the ray itself (no snapping
        // from side to side), most a little way out, fading beyond — so a cable bows in one
        // smooth curve instead of kinking
        float cd, ca;
        vec3 away = cursorAway(wq, cd, ca);
        float sw = 5.0 + ca * 0.05;
        float infl = cd * exp(-cd * cd / sw) * inversesqrt(sw) * 2.3 * smoothstep(80.0, 0.0, ca);
        vec3 toCam = wq - cameraPosition;
        float dc = length(toCam.xz);
        vec3 camPush = vec3(toCam.x, 0.0, toCam.z) / max(dc, 1e-3) * exp(-dc * dc / 14.0) * 3.2;
        vec3 wdisp = sway + vec3(away.x, 0.0, away.z) * infl * (1.3 + uCursorVel * 2.6) + camPush;
        transformed += transpose(mat3(modelMatrix)) * wdisp * aW;
        vL = aL; vSeed = aSeed;
      `,
          )
        },
        fragment: (e) => {
          e = insertShader(
            e,
            '#include <common>',
            'varying float vL; varying vec2 vSeed; uniform vec3 uPulseCol;',
          )
          return insertShader(
            e,
            '#include <emissivemap_fragment>',
            `
        float sp = 3.0 + vSeed.x * 5.0;
        float pl = pow(fract(vL * 0.08 - uTime * sp * 0.08 + vSeed.x * 7.0), 18.0);
        float pl2 = pow(fract(vL * 0.21 - uTime * 0.9 + vSeed.x * 3.0), 40.0) * 0.6;
        totalEmissiveRadiance += uPulseCol * (pl + pl2) * vSeed.y;
      `,
          )
        },
      },
    ),
  )
  mesh.frustumCulled = false
  mesh.castShadow = true
  chapter.group.add(mesh)
  const material = new MeshStandardMaterial({
    color: '#0d0909',
    roughness: 0.6,
    metalness: 0.5,
  })
  const columns = []
  for (let e = -3; e <= 3; e++) {
    const t = new BoxGeometry(0.5, 0.5, 90)
    t.translate(e * 10 + hub.x, 34.6, hub.z)
    columns.push(t)
    const n = new BoxGeometry(90, 0.4, 0.4)
    n.translate(hub.x, 35.2, hub.z + e * 12)
    columns.push(n)
  }
  chapter.group.add(new Mesh(mergeGeometries(columns), material))
  const panels = []
  ;[
    [-3.4, 9, -14, 0.4],
    [4.2, 11, -18, -0.3],
    [-8.5, 12, -4, 0.8],
    [9.5, 8, -6, -0.9],
    [-2, 13, -28, 0.1],
    [13, 13, -20, -0.5],
    [-13, 10, -22, 0.6],
    [6.5, 7, 6, -0.2],
    [-7, 8, 12, 0.3],
    [2.5, 15, -36, 0],
    [-16, 14, 4, 1.1],
    [17, 11, -2, -1.2],
  ].forEach(([e, t, r, i], a) => {
    const { tex: o, rows: s } = matrixTexture(messages[a % messages.length].repeat(2))
    const c = 9 * (16 + (a % 3) * 4)
    const l = 0.55
    const d = (c / 7) * l
    const p = {
      uFont: {
        value: o,
      },
      uRows: {
        value: s,
      },
      uVis: {
        value: c,
      },
      uSpeed: {
        value: 6 + (a % 4) * 2.5,
      },
      uCol: {
        value: new Color('#ff2a18').multiplyScalar(4.2),
      },
      uHover: {
        value: 0,
      },
      ...sharedUniforms,
      ...fogUniforms,
    }
    const m = new Mesh(
      new PlaneGeometry(l, d),
      new ShaderMaterial({
        uniforms: p,
        transparent: true,
        depthWrite: false,
        blending: 2,
        side: 2,
        vertexShader:
          'varying vec2 vUv; varying vec3 vWorld; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `
          uniform sampler2D uFont; uniform float uRows, uVis, uSpeed, uHover; uniform vec3 uCol;
          varying vec2 vUv; varying vec3 vWorld;
          ${uniformsGLSL}
          ${noiseGLSL}
          ${fogGLSL}
          void main(){
            vec2 cell = vec2(vUv.x * 7.0, vUv.y * uVis);
            vec2 id = floor(cell);
            vec2 f = fract(cell) - 0.5;
            float row = mod(id.y + floor(uTime * uSpeed * (1.0 + uHover * 2.0)), uRows);
            float on = texture2D(uFont, vec2((id.x + 0.5) / 7.0, (row + 0.5) / uRows)).r;
            float dotm = smoothstep(0.42, 0.28, length(f));
            float halo = exp(-dot(f, f) * 9.0) * 0.35;
            float flick = 0.9 + 0.1 * step(0.97, hash12(vec2(floor(uTime * 20.0), id.y)));
            vec3 col = uCol * (on * (dotm * 1.6 + halo) * flick + dotm * 0.025);
            gl_FragColor = vec4(col * fogTransmittance(cameraPosition, vWorld), 1.0);
          }`,
      }),
    )
    m.position.set(e, t, r)
    m.rotation.y = i
    m.renderOrder = 18
    chapter.group.add(m)
    const h = new Mesh(new BoxGeometry(0.6900000000000001, d + 0.2, 0.12), material)
    h.position.set(e, t, r)
    h.rotation.y = i
    h.translateZ(-0.08)
    chapter.group.add(h)
    panels.push({
      m,
      lu: p,
    })
  })
  const base = new Mesh(
    new CylinderGeometry(6, 6.2, 0.4, 64),
    patchMaterial(
      new MeshStandardMaterial({
        color: '#0a0707',
        roughness: 0.3,
        metalness: 0.6,
      }),
      {
        key: 'net-plat',
        fragment: (e) => {
          e = insertShader(e, '#include <common>', 'varying vec3 vPw;')
          return insertShader(
            e,
            '#include <emissivemap_fragment>',
            `
          vec2 q = vPw.xz;
          float r = length(q);
          float rings = smoothstep(0.03, 0.0, abs(fract(r * 0.8 - uTime * 0.12) - 0.5) - 0.46);
          float spokes = smoothstep(0.02, 0.0, abs(fract(atan(q.y, q.x) / 6.2831853 * 24.0) - 0.5) - 0.47) * step(1.2, r);
          totalEmissiveRadiance += vec3(1.0, 0.12, 0.06) * (rings * 0.9 + spokes * 0.35) * smoothstep(6.0, 1.0, r);
        `,
          )
        },
        vertex: (e) => {
          e = insertShader(e, '#include <common>', 'varying vec3 vPw;')
          return insertShader(e, '#include <begin_vertex>', 'vPw = position;')
        },
      },
    ),
  )
  base.position.set(hub.x, -0.2, hub.z)
  base.receiveShadow = true
  chapter.group.add(base)
  chapter.slot('figure', [hub.x + 1.4, 0, hub.z + 0.6], {
    rotY: -0.5,
    height: 1.8,
  })
  chapter.hub = hub
  const position = new Vector3()
  chapter.floorAt = (e) => {
    const t = chapter.group.worldToLocal(position.copy(e))
    return Math.hypot(t.x - hub.x, t.z - hub.z) < 7 ? chapter.group.position.y + 0.45 : -1 / 0
  }
  const particles = createDust({
    mode: 'float',
    count: 2400,
    seed: 71,
    center: [hub.x, 12, hub.z],
    spread: [30, 14, 30],
    size: 0.03,
    color: '#ff4a30',
    color2: '#ffb098',
    intensity: 1.3,
    speed: 0.3,
    repel: 2,
  })
  const sparks = createDust({
    mode: 'rise',
    count: 900,
    seed: 72,
    center: [hub.x, -4, hub.z],
    spread: [18, 1, 18],
    height: 38,
    size: 0.02,
    color: '#ff6a50',
    intensity: 2.4,
    speed: -0.9,
    repel: 1,
  })
  const clouds = createClouds({
    count: 12,
    seed: 73,
    center: [hub.x, 1.5, hub.z],
    spread: [24, 2, 24],
    sizeMin: 10,
    sizeMax: 20,
    lit: '#8a1208',
    litMul: 1.1,
    shadow: '#140202',
    opacity: 0.42,
    density: 0.45,
  })
  chapter.group.add(particles.points, sparks.points, clouds.mesh)
  chapter.addLight([hub.x, 22, hub.z - 26], '#ff2410', 1800, 70)
  chapter.addLight([hub.x + 4, 3.5, hub.z + 3], '#ff3a22', 140, 16)
  chapter.addLight([hub.x - 16, 10, hub.z + 12], '#ff160a', 600, 44)
  chapter.setKey([hub.x, 4, hub.z], [0.3, 0.9, -0.6], '#ff5a44', 1.2, 18, 160)
  chapter.setGlow([hub.x, 16, hub.z - 30], '#ff2412', 0.55)
  const door = layout.networkDoor
  chapter.thread.push(
    chapter.w(door[0] + 0.5, door[1] - 22, door[2] - 12),
    chapter.w(2.5, 20, 30),
    chapter.w(1.2, 8, 18),
    chapter.w(-1.6, 3.5, 6),
    chapter.w(0.8, 1.4, -2),
    chapter.w(hub.x, 0.5, hub.z + 0.3),
    chapter.w(hub.x, 3, hub.z),
    chapter.w(hub.x, 20, hub.z),
    chapter.w(hub.x, 60, hub.z - 2),
    chapter.w(hub.x, 150, hub.z - 20),
  )
  chapter.onUpdate(({ raycaster: e, dt: t }) => {
    for (let n of panels) {
      const r = e.ray.distanceToPoint(n.m.getWorldPosition(new Vector3()))
      n.lu.uHover.value += (+(r < 3) - n.lu.uHover.value) * Math.min(1, t * 4)
    }
  })
  return chapter
}
export { buildNetwork }
