import { uniformsGLSL, fogGLSL, sharedUniforms, fogUniforms } from './uniforms.js'
import { noiseGLSL } from './noise.js'
import { Chapter } from './chapter.js'
import { randomStream, perlinNoise, damp, clamp } from './math.js'
import { createSurface, fadeTerrain } from './surfaces.js'
import {
  PlaneGeometry,
  Mesh,
  Group,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  BoxGeometry,
  MeshStandardMaterial,
  ShaderMaterial,
  ConeGeometry,
  RingGeometry,
} from 'three'
import { createRocks, rockGeometry } from './rocks.js'
import { columnGeometry, friezeGeometry, sculptureGeometry } from './sculpture.js'
import { createGrass } from './grass.js'
import { labelTexture } from './laser.js'
import { createClouds } from './clouds.js'
import { createDust } from './dust.js'
const hologramVertex = `
  varying vec3 vN; varying vec3 vWorld; varying vec3 vObj;
  uniform float uGlitch;
  ${uniformsGLSL}
  ${noiseGLSL}
  void main(){
    vec3 p = position;
    float band = floor(p.y * 18.0 + uTime * 7.0);
    float g = step(0.9, hash12(vec2(band, floor(uTime * 12.0)))) * uGlitch;
    p.x += g * (hash11(band) - 0.5) * 0.25;
    vObj = p;
    vec4 w = modelMatrix * vec4(p, 1.0);
    vWorld = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`
const hologramFragment = `
  varying vec3 vN; varying vec3 vWorld; varying vec3 vObj;
  uniform float uOpacity, uGlitch;
  ${uniformsGLSL}
  ${noiseGLSL}
  ${fogGLSL}
  vec3 thermal(float t){
    t = clamp(t, 0.0, 1.0);
    vec3 a = vec3(0.05, 0.9, 0.35), b = vec3(0.95, 0.95, 0.15), c = vec3(1.0, 0.35, 0.05), d = vec3(1.0, 0.1, 0.25);
    return t < 0.4 ? mix(a, b, t / 0.4) : t < 0.75 ? mix(b, c, (t - 0.4) / 0.35) : mix(c, d, (t - 0.75) / 0.25);
  }
  void main(){
    vec3 V = normalize(cameraPosition - vWorld);
    float fres = pow(max(1.0 - abs(dot(normalize(vN), V)), 0.0), 1.6);
    float heat = 0.55 - vObj.y * 0.22 + fbm3(vObj * 2.2 + uTime * 0.15) * 0.35 - fres * 0.45;
    float scan = 0.55 + 0.45 * sin(vObj.y * 160.0 - uTime * 5.0);
    float sweep = smoothstep(0.08, 0.0, abs(fract(vObj.y * 0.3 - uTime * 0.18) - 0.5) - 0.44);
    vec3 col = thermal(heat) * (0.12 + fres * 1.6) * scan;
    col += vec3(0.5, 1.0, 0.7) * sweep * 0.9;
    col *= uOpacity * (1.0 - uGlitch * 0.3 * step(0.5, hash12(vec2(floor(uTime * 20.0), 1.0))));
    gl_FragColor = vec4(col * fogTransmittance(cameraPosition, vWorld), 1.0);
  }`
function buildMemory(context) {
  const layout = context.layout
  const chapter = new Chapter({
    id: 'memory',
    index: 1,
    origin: layout.memory,
    yaw: layout.memoryYaw,
  })
  const random = randomStream(200)
  const noise = perlinNoise(21)
  const stone = createSurface({
    key: 'stone',
    color: '#6f6b63',
    roughness: 0.94,
    bump: 0.012,
    bumpFreq: 9,
    bump2: 0.004,
    bumpFreq2: 40,
    variation: 0.14,
    varFreq: 2.2,
    cracks: 0.8,
    crackFreq: 1.3,
    cavity: '#2a2d26',
    cavityAmt: 0.22,
  })
  const rubble = createSurface({
    key: 'rubble',
    color: '#4a4a45',
    roughness: 0.93,
    bump: 0.02,
    bumpFreq: 5,
    bump2: 0.006,
    bumpFreq2: 26,
    variation: 0.2,
    varFreq: 1.6,
    cavity: '#101310',
    cavityAmt: 0.3,
  })
  const soil = createSurface({
    key: 'ground',
    color: '#2a2c27',
    roughness: 0.97,
    bump: 0.05,
    bumpFreq: 1.2,
    bump2: 0.015,
    bumpFreq2: 9,
    variation: 0.4,
    varFreq: 0.3,
    cavity: '#0a0c0a',
    cavityAmt: 0.5,
  })
  const heightAt = (e, t) => {
    const n = Math.hypot(e, t)
    return (
      1.3 * Math.exp(-(n * n) / 38) +
      noise(e * 0.25, t * 0.25, 0) * 0.35 +
      noise(e * 0.9, t * 0.9, 3) * 0.08 -
      0.2
    )
  }
  const terrain = new PlaneGeometry(70, 70, 200, 200)
  terrain.rotateX(-Math.PI / 2)
  const positions = terrain.attributes.position
  for (let e = 0; e < positions.count; e++)
    positions.setY(e, heightAt(positions.getX(e), positions.getZ(e)))
  terrain.computeVertexNormals()
  const ground = new Mesh(
    terrain,
    fadeTerrain(soil, {
      radius: 35,
      rim: 1,
    }),
  )
  ground.receiveShadow = true
  chapter.group.add(ground)
  const rocks = createRocks({
    count: 420,
    seed: 41,
    material: rubble,
    sizeMin: 0.05,
    sizeMax: 0.5,
    variants: 6,
    detail: 3,
    spin: 0,
    push: 0.12,
    rock: {
      amp: 0.1,
      cuts: 12,
      cutDepth: 0.42,
      cutJitter: 0.3,
      flat: 1,
    },
    placer: (e, t) => {
      const n = t() * Math.PI * 2
      const r = t() ** 0.7 * 8.5
      const i = Math.cos(n) * r
      const a = Math.sin(n) * r
      e.set(i, heightAt(i, a) + 0.05, a)
    },
  })
  rocks.meshes.forEach((e) => {
    e.receiveShadow = true
    e.castShadow = true
  })
  chapter.group.add(rocks.group)
  const placements = []
  for (let e = 0; e < 9; e++) {
    const t = new Mesh(
      rockGeometry({
        seed: 500 + e,
        detail: 3,
        amp: 0.08,
        cuts: 12,
        cutDepth: 0.42,
        cutJitter: 0.15,
        flat: 1,
        scale: [1.3, 0.7, 1],
      }),
      stone,
    )
    const i = random() * Math.PI * 2
    const o = 2.5 + random() * 5.5
    const s = Math.cos(i) * o
    const l = Math.sin(i) * o
    t.position.set(s, heightAt(s, l) + 0.15, l)
    t.scale.setScalar(0.35 + random() * 0.5)
    t.rotation.set(random() * 0.6, random() * 6, random() * 0.6)
    t.castShadow = t.receiveShadow = true
    chapter.group.add(t)
    placements.push(t)
  }
  const column = new Mesh(columnGeometry(3), stone)
  column.position.set(-2.6, heightAt(-2.6, 3.4) + 0.3, 3.4)
  column.rotation.set(0.1, 0.7, Math.PI / 2 - 0.15)
  const brokenColumn = new Mesh(
    columnGeometry(5, {
      r: 0.3,
      h: 0.9,
    }),
    stone,
  )
  brokenColumn.position.set(3.8, heightAt(3.8, -2.4) + 0.4, -2.4)
  brokenColumn.rotation.set(0.05, 0.2, 0.08)
  const frieze = new Mesh(friezeGeometry(4), stone)
  frieze.position.set(3.4, heightAt(3.4, 2.6) + 0.35, 2.6)
  frieze.rotation.set(-1.15, 0.5, 0.25)
  for (let e of [column, brokenColumn, frieze]) {
    e.castShadow = e.receiveShadow = true
    chapter.group.add(e)
  }
  const grass = createGrass({
    count: Math.round(9e3 * (context.quality.grass ?? 1)),
    seed: 202,
    ground: heightAt,
    tuft: {
      n: 12,
      r: 0.28,
    },
    placer: (e, t) => {
      for (let n = 0; n < 20; n++) {
        const r = t() * Math.PI * 2
        const a = 0.8 + t() ** 0.75 * 13
        const o = Math.cos(r) * a
        const s = Math.sin(r) * a
        e.set(o, heightAt(o, s), s)
        if (
          Math.hypot(o - 1.2, s - 0.4) > 2.3 &&
          Math.hypot(o + 1.7, s + 1.4) > 0.9 &&
          (noise(o * 0.4, s * 0.4, 9) > -0.05 || n === 19)
        )
          return
      }
    },
    hMin: 0.2,
    hMax: 0.7,
    width: 0.035,
    lean: 0.35,
    base: '#060705',
    tipA: '#3c4c2c',
    tipB: '#2a3a2c',
    glow: '#9fe0ab',
    glowAmt: 0.05,
    rim: 0.3,
  })
  chapter.group.add(grass.mesh)
  const sculpture = sculptureGeometry(7)
  const statue = new Group()
  const head = new Mesh(sculpture.geometry, stone)
  head.castShadow = head.receiveShadow = true
  statue.add(head)
  const curls = new InstancedMesh(sculpture.curlGeometry, stone, sculpture.curls.length)
  const matrix = new Matrix4()
  const rotation = new Quaternion()
  const orientation = new Quaternion()
  const position = new Vector3()
  sculpture.curls.forEach((e, t) => {
    rotation.setFromUnitVectors(new Vector3(0, 0, 1), e.n)
    orientation.setFromAxisAngle(new Vector3(0, 0, 1), e.spin)
    rotation.multiply(orientation)
    position.setScalar(e.s)
    matrix.compose(e.p, rotation, position)
    curls.setMatrixAt(t, matrix)
  })
  curls.castShadow = curls.receiveShadow = true
  statue.add(curls)
  statue.scale.setScalar(1.5)
  statue.position.set(1.2, heightAt(1.2, 0.4) + 1.05, 0.4)
  statue.rotation.set(-0.95, 0.42, -0.48, 'YXZ')
  chapter.group.add(statue)
  const debris = []
  for (let [t, i, a, o, s] of [
    [-3.4, 7.2, -2.2, 1.5, 61],
    [3.8, 8.8, -1.2, 1.9, 62],
    [0.4, 11, -4.5, 1.2, 63],
    [-6.5, 9.5, 2.5, 0.8, 64],
  ]) {
    const c = new Mesh(
      rockGeometry({
        seed: s,
        detail: 5,
        amp: 0.2,
        cuts: 10,
        cutDepth: 0.5,
        flat: 1,
        scale: [1.2, 0.85, 1],
      }),
      context.materials.basalt,
    )
    c.position.set(t, i, a)
    c.scale.setScalar(o)
    c.rotation.set(random() * 6, random() * 6, random() * 6)
    c.castShadow = true
    chapter.group.add(c)
    debris.push({
      m: c,
      base: c.position.clone(),
      rot: c.rotation.clone(),
      phase: random() * 10,
      push: 0,
    })
  }
  const terminal = new Group()
  terminal.position.set(-4.4, 2.5, 1.2)
  terminal.rotation.y = 0.75
  chapter.group.add(terminal)
  const housing = new Mesh(
    new BoxGeometry(2.86, 1.86, 0.06),
    new MeshStandardMaterial({
      color: '#0b0f0c',
      roughness: 0.35,
      metalness: 0.6,
    }),
  )
  housing.position.z = -0.05
  terminal.add(housing)
  const screen = labelTexture([], {
    width: 1024,
    height: 660,
  })
  const drawScreen = (e, t) => {
    const n = screen.ctx
    n.clearRect(0, 0, 1024, 660)
    n.strokeStyle = 'rgba(80,255,140,0.18)'
    n.lineWidth = 1
    for (let e = 0; e <= 1024; e += 32) {
      n.beginPath()
      n.moveTo(e, 0)
      n.lineTo(e, 660)
      n.stroke()
    }
    for (let e = 0; e <= 660; e += 32) {
      n.beginPath()
      n.moveTo(0, e)
      n.lineTo(1024, e)
      n.stroke()
    }
    n.strokeStyle = 'rgba(120,255,170,0.9)'
    n.lineWidth = 3
    n.strokeRect(14, 14, 996, 632)
    n.fillStyle = 'rgba(140,255,180,0.95)'
    n.font = '500 26px "Geist", sans-serif'
    n.fillText('ARTEFACT_SCAN // LMS-01', 34, 54)
    n.font = '400 18px "Geist", sans-serif'
    ;[
      'ORIGIN   NIMRUD · 865 BCE',
      'MATERIAL GYPSUM ALABASTER',
      `DENSITY  ${(2.31 + Math.sin(e) * 0.02).toFixed(3)} g/cm³`,
      `MESH     ${(918204 + (Math.floor(e * 71) % 999)).toLocaleString('en-US')} pts`,
      `MATCH    ${(96.4 + Math.sin(e * 0.7) * 1.2).toFixed(1)}%`,
    ].forEach((e, t) => n.fillText(e, 34, 96 + t * 28))
    n.fillStyle = 'rgba(140,255,180,0.9)'
    for (let r = 0; r < 48; r++) {
      const i =
        10 + Math.abs(Math.sin(r * 0.7 + e * 2.1) * 60 + Math.sin(r * 1.9 - e) * 30) * (1 + t)
      n.fillRect(34 + r * 9, 620 - i, 5, i)
    }
    n.fillText('SIGNAL ▲ THREAD LINKED', 34, 470)
    n.strokeStyle = 'rgba(140,255,180,0.9)'
    n.beginPath()
    n.arc(880, 150, 70, -Math.PI / 2, -Math.PI / 2 + ((e * 0.4) % 1) * Math.PI * 2)
    n.stroke()
    n.font = '500 30px "Geist", sans-serif'
    n.fillText(`${Math.floor(((e * 0.4) % 1) * 100)}%`, 846, 162)
    screen.texture.needsUpdate = true
  }
  drawScreen(0, 0)
  const screenUniforms = {
    map: {
      value: screen.texture,
    },
    uGlitch: {
      value: 0,
    },
    ...sharedUniforms,
    ...fogUniforms,
  }
  const displayMaterial = new ShaderMaterial({
    uniforms: screenUniforms,
    transparent: true,
    depthWrite: false,
    blending: 2,
    vertexShader:
      'varying vec2 vUv; varying vec3 vWorld; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      uniform sampler2D map; uniform float uGlitch;
      varying vec2 vUv; varying vec3 vWorld;
      ${uniformsGLSL}
      ${noiseGLSL}
      ${fogGLSL}
      void main(){
        vec2 uv = vUv;
        float row = floor(uv.y * 60.0);
        uv.x += (hash12(vec2(row, floor(uTime * 15.0))) - 0.5) * 0.04 * uGlitch * step(0.8, hash12(vec2(row, 3.0)));
        vec4 t = texture2D(map, uv);
        float scan = 0.8 + 0.2 * sin(vUv.y * 500.0 + uTime * 4.0);
        vec3 base = vec3(0.02, 0.09, 0.04) * (0.6 + 0.4 * smoothstep(0.9, 0.2, length(vUv - 0.5)));
        vec3 col = (base + vec3(0.35, 1.0, 0.55) * t.rgb * t.a * 2.2) * scan;
        gl_FragColor = vec4(col * fogTransmittance(cameraPosition, vWorld), 1.0);
      }`,
  })
  const display = new Mesh(new PlaneGeometry(2.7, 1.74), displayMaterial)
  terminal.add(display)
  const hologramUniforms = {
    uOpacity: {
      value: 1,
    },
    uGlitch: {
      value: 0,
    },
    ...sharedUniforms,
    ...fogUniforms,
  }
  const projectionMaterial = new ShaderMaterial({
    uniforms: hologramUniforms,
    vertexShader: hologramVertex,
    fragmentShader: hologramFragment,
    transparent: true,
    depthWrite: false,
    blending: 2,
    side: 2,
  })
  const hologram = new Group()
  hologram.add(new Mesh(sculpture.geometry, projectionMaterial))
  const hair = new InstancedMesh(sculpture.curlGeometry, projectionMaterial, sculpture.curls.length)
  for (let e = 0; e < sculpture.curls.length; e++) {
    curls.getMatrixAt(e, matrix)
    hair.setMatrixAt(e, matrix)
  }
  hologram.add(hair)
  hologram.scale.setScalar(0.36)
  hologram.position.set(0.55, -0.05, 0.25)
  terminal.add(hologram)
  const projector = new Mesh(
    new ConeGeometry(0.5, 1.2, 32, 1, true),
    new ShaderMaterial({
      uniforms: {
        ...sharedUniforms,
        ...fogUniforms,
      },
      transparent: true,
      depthWrite: false,
      blending: 2,
      side: 2,
      vertexShader:
        'varying vec2 vUv; varying vec3 vWorld; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 vUv; varying vec3 vWorld; ${uniformsGLSL} ${fogGLSL}
        void main(){ float a = pow(1.0 - vUv.y, 1.5) * (0.5 + 0.5 * sin(vUv.x * 60.0 + uTime * 3.0)); gl_FragColor = vec4(vec3(0.2, 1.0, 0.45) * a * 0.35 * fogTransmittance(cameraPosition, vWorld), 1.0); }`,
    }),
  )
  projector.position.set(0.55, -0.62, 0.25)
  terminal.add(projector)
  const slot = [-1.7, heightAt(-1.7, -1.4), -1.4]
  chapter.slot('person', slot, {
    rotY: 0.9,
    height: 1.78,
  })
  const marker = new Mesh(
    new RingGeometry(0.55, 0.62, 64),
    new ShaderMaterial({
      uniforms: {
        ...sharedUniforms,
        ...fogUniforms,
      },
      transparent: true,
      depthWrite: false,
      blending: 2,
      vertexShader:
        'varying vec2 vUv; varying vec3 vWorld; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 vUv; varying vec3 vWorld; ${uniformsGLSL} ${fogGLSL}
        void main(){ float a = atan(vWorld.z, vWorld.x); float dash = step(0.5, fract(a * 6.0 + uTime * 0.2)); gl_FragColor = vec4(vec3(0.25, 1.0, 0.5) * (0.25 + dash * 0.5) * fogTransmittance(cameraPosition, vWorld), 1.0); }`,
    }),
  )
  marker.rotation.x = -Math.PI / 2
  marker.position.set(slot[0], slot[1] + 0.04, slot[2])
  chapter.group.add(marker)
  const clouds = createClouds({
    count: 15,
    seed: 31,
    center: [0, 0.6, -2],
    spread: [14, 0.8, 10],
    sizeMin: 6,
    sizeMax: 14,
    lit: '#2f7a48',
    shadow: '#041008',
    opacity: 0.48,
    density: 0.45,
  })
  chapter.group.add(clouds.mesh)
  const motes = createDust({
    mode: 'float',
    count: 1600,
    seed: 51,
    center: [0, 4, 0],
    spread: [12, 6, 10],
    size: 0.028,
    color: '#8dffb0',
    color2: '#e8fff0',
    intensity: 1.4,
    speed: 0.35,
    repel: 1.6,
  })
  chapter.group.add(motes.points)
  const sparks = createDust({
    mode: 'rise',
    count: 500,
    seed: 52,
    center: [-4.4, 0.5, 1.2],
    spread: [1.1, 1, 1.1],
    height: 4,
    size: 0.02,
    color: '#6dff9a',
    intensity: 2.2,
    speed: 0.8,
    repel: 1,
  })
  chapter.group.add(sparks.points)
  chapter.addLight([2.5, 11, 3], '#c8ffd4', 420, 36)
  chapter.addLight([-1.5, 8, -10], '#35ff74', 650, 30)
  chapter.addLight([-3.6, 2.6, 2.4], '#4dff88', 90, 14)
  chapter.setKey([0, 1, 0], [0.8, 0.9, 0.25], '#dcffe4', 2, 11, 160)
  chapter.setGlow([0, 0.4, -7], '#2cff6a', 0.1)
  chapter.thread.push(
    chapter.w(-9, 26, 12),
    chapter.w(-5.2, 7, 2.2),
    chapter.w(-4.4, 3.5, 1.2),
    chapter.w(-4.3, 1.4, 1.25),
    chapter.w(-2.8, 0.75, 3.2),
    chapter.w(1.8, 0.6, 4.6),
    chapter.w(6.5, 1.2, 2.2),
    chapter.w(12, 3.5, -8),
  )
  let timer = 0
  const world = new Vector3()
  const offset = new Vector3()
  let glitch = 0
  chapter.onUpdate(({ t: e, dt: t, local: n, raycaster: r, input: i }) => {
    const a = r.ray.origin
    const o = r.ray.direction
    for (let n of debris) {
      n.m.getWorldPosition(world)
      offset.copy(world).sub(a)
      const r = Math.max(offset.dot(o), 0)
      const s = offset.addScaledVector(o, -r).length()
      n.push = damp(n.push, Math.exp(-(s * s) / 8) * (0.7 + i.energy * 1.5), 3, t)
      n.m.position.set(
        n.base.x,
        n.base.y + Math.sin(e * 0.35 + n.phase) * 0.35 + n.push * 0.8,
        n.base.z,
      )
      n.m.rotation.set(n.rot.x + e * 0.03 + n.push * 0.3, n.rot.y + e * 0.05, n.rot.z)
    }
    terminal.getWorldPosition(world)
    offset.copy(world).sub(a)
    const s = Math.max(offset.dot(o), 0)
    const c = offset.addScaledVector(o, -s).length()
    glitch = damp(glitch, clamp(Math.exp(-(c * c) / 3) * (0.6 + i.energy * 2), 0, 1), 6, t)
    hologramUniforms.uGlitch.value = glitch
    screenUniforms.uGlitch.value = glitch
    hologram.rotation.y = e * 0.35 + i.ndc.x * 0.6
    hologram.rotation.x = -i.ndc.y * 0.2
    timer -= t
    if (timer <= 0) {
      timer = 0.1
      drawScreen(e, glitch)
    }
    statue.rotation.z = -0.48 + Math.sin(e * 0.2) * 0.004
  })
  return chapter
}
export { buildMemory }
