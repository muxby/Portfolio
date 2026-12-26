import { Chapter } from './chapter.js'
import { perlinNoise, fractalNoise, damp, clamp } from './math.js'
import {
  PlaneGeometry,
  Color,
  Mesh,
  MeshStandardMaterial,
  Group,
  BoxGeometry,
  ShaderMaterial,
  Vector3,
} from 'three'
import { fadeTerrain, patchMaterial, insertShader } from './surfaces.js'
import { sharedUniforms, fogUniforms, uniformsGLSL, fogGLSL } from './uniforms.js'
import { noiseGLSL } from './noise.js'
import { createGrass } from './grass.js'
import { createRocks } from './rocks.js'
import { createDust } from './dust.js'
const ravineBend = (e) => 2.2 * Math.sin(e * 0.045) + 0.8 * Math.sin(e * 0.11 + 1.3)
const ravineGLSL = `
  float pathX(float z){ return 2.2 * sin(z * 0.045) + 0.8 * sin(z * 0.11 + 1.3); }
`
function buildThreshold(context) {
  const layout = context.layout
  const chapter = new Chapter({
    id: 'threshold',
    index: 4,
    origin: layout.threshold,
    yaw: layout.thresholdYaw,
  })
  const noise = perlinNoise(55)
  const pathAt = (e) => -60 + 5 * Math.sin(e * 0.03) + 3 * Math.sin(e * 0.071 + 1.2)
  const profile = (e, t, n, r, i, a, o) => {
    const s = t - n
    return r * Math.exp(s > 0 ? -s / i : s / a) * Math.exp(-(e * e) / o)
  }
  const heightAt = (e, t) => {
    let n = profile(e, t, pathAt(e), 21, 55, 13, 9e3)
    n = Math.max(n, profile(e - 40, t, -150 + 12 * Math.sin(e * 0.02), 34, 70, 18, 26e3))
    n = Math.max(n, profile(e + 120, t, -40 + 0.35 * e, 16, 40, 10, 5e3))
    n = Math.max(n, profile(e - 150, t, -20 - 0.3 * e, 14, 35, 11, 6e3))
    n +=
      fractalNoise(noise, e * 0.025, 0.4, t * 0.025, 3) * 2.4 +
      fractalNoise(noise, e * 0.09, 2.1, t * 0.09, 2) * 0.35
    return n
  }
  chapter.H = heightAt
  const terrain = new PlaneGeometry(460, 460, 340, 340)
  terrain.rotateX(-Math.PI / 2)
  terrain.translate(0, 0, -60)
  const positions = terrain.attributes.position
  for (let e = 0; e < positions.count; e++)
    positions.setY(e, heightAt(positions.getX(e), positions.getZ(e)))
  terrain.computeVertexNormals()
  const uniforms = {
    uPathCol: {
      value: new Color('#ff2414').multiplyScalar(3),
    },
    uDoorZ: {
      value: pathAt(0),
    },
    uGlint: {
      value: new Color('#ffd9c8').multiplyScalar(2.2),
    },
  }
  const ground = new Mesh(
    terrain,
    fadeTerrain(
      patchMaterial(
        new MeshStandardMaterial({
          color: '#15130f',
          roughness: 0.92,
          metalness: 0,
        }),
        {
          key: 'sand',
          uniforms: uniforms,
          vertex: (e) => {
            e = insertShader(e, '#include <common>', 'varying vec3 vL; varying vec3 vSW;')
            return insertShader(
              e,
              '#include <begin_vertex>',
              'vL = position; vSW = (modelMatrix * vec4(position, 1.0)).xyz;',
            )
          },
          fragment: (e) => {
            e = insertShader(
              e,
              '#include <common>',
              `varying vec3 vL; varying vec3 vSW; uniform vec3 uPathCol, uGlint; uniform float uDoorZ;\n${ravineGLSL}`,
            )
            e = insertShader(
              e,
              '#include <normal_fragment_maps>',
              `
        // wind ripples, bending with the dune
        vec2 wdir = normalize(vec2(0.35, 1.0) + vec2(snoise(vec3(vL.xz * 0.02, 1.0)), snoise(vec3(vL.xz * 0.02, 7.0))) * 0.35);
        float ph = dot(vL.xz, wdir) * 5.2 + snoise(vec3(vL.xz * 0.35, 3.0)) * 2.2;
        float rip = (sin(ph) * 0.5 + 0.5);
        rip = rip * rip;
        float fine = snoise(vec3(vL.xz * 6.0, 2.0)) * 0.25;
        float dist0 = distance(cameraPosition, vSW);
        float fadeR = smoothstep(80.0, 6.0, dist0);
        normal = perturbNormalH(-vViewPosition, normal, (rip * 0.05 + fine * 0.006) * fadeR);
      `,
            )
            return insertShader(
              e,
              '#include <emissivemap_fragment>',
              `
        // the path: a glowing seam in the sand, broken here and there like embers
        float pz = clamp(vL.z, uDoorZ + 1.0, 46.0);
        float dx = abs(vL.x - pathX(vL.z));
        float onRange = smoothstep(46.0, 38.0, vL.z) * smoothstep(uDoorZ - 1.0, uDoorZ + 2.0, vL.z);
        float breakup = 0.55 + 0.45 * smoothstep(-0.3, 0.4, snoise(vec3(vL.z * 0.4, uTime * 0.25, 1.0)));
        float line = exp(-dx * dx / 0.006) * 2.2 + exp(-dx * dx / 0.08) * 0.6 + exp(-dx * dx / 2.2) * 0.12;
        totalEmissiveRadiance += uPathCol * line * onRange * breakup;
        // cursor: the sand warms where you point
        float cd, ca;
        cursorAway(vSW, cd, ca);
        totalEmissiveRadiance += vec3(1.0, 0.25, 0.12) * exp(-cd * cd / 0.9) * (0.25 + uCursorVel * 1.4) * smoothstep(120.0, 10.0, ca);
        // glints: sparkles that flicker as the camera moves
        vec3 cell = floor(vL * 42.0);
        float gh = hash13(cell);
        float tw = hash13(cell + floor(cameraPosition * 4.0) + floor(uTime * 3.0) * 0.0);
        float glint = step(0.9965, gh) * step(0.5, tw) * smoothstep(40.0, 2.0, dist0);
        totalEmissiveRadiance += uGlint * glint;
      `,
            )
          },
        },
      ),
      {
        center: [0, -60],
        radius: 230,
      },
    ),
  )
  ground.receiveShadow = true
  chapter.group.add(ground)
  const doorX = pathAt(0)
  const floor = heightAt(0, doorX) - 0.4
  const height = 6.4
  const gate = new Group()
  gate.position.set(0, floor, doorX)
  chapter.group.add(gate)
  const material = new MeshStandardMaterial({
    color: '#070707',
    roughness: 0.32,
    metalness: 0.7,
  })
  const column = new BoxGeometry(0.45, 7.300000000000001, 0.55)
  for (let e of [-1, 1]) {
    const t = new Mesh(column, material)
    t.position.set(e * 1.475, 7.300000000000001 / 2, 0)
    t.castShadow = true
    gate.add(t)
  }
  const top = new Mesh(new BoxGeometry(3.4, 0.45, 0.55), material)
  top.position.set(0, 7.075, 0)
  gate.add(top)
  const shimmer = {
    uPulse: {
      value: 0,
    },
    uHover: {
      value: 0,
    },
    uOpen: {
      value: 0,
    },
    ...sharedUniforms,
    ...fogUniforms,
  }
  const portal = new Mesh(
    new PlaneGeometry(2.5, height, 1, 1),
    new ShaderMaterial({
      uniforms: shimmer,
      side: 2,
      vertexShader:
        'varying vec2 vUv; varying vec3 vWorld; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `
        uniform float uPulse, uHover, uOpen;
        varying vec2 vUv; varying vec3 vWorld;
        ${uniformsGLSL}
        ${noiseGLSL}
        ${fogGLSL}
        void main(){
          vec2 p = vUv - 0.5;
          float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
          // slow red weather inside the frame, pulled up toward a hot seam in the middle
          float flow = fbm3(vec3(p * vec2(2.0, 5.0), uTime * 0.15)) * 0.5 + 0.5;
          float veins = pow(max(1.0 - abs(fbm3(vec3(p * vec2(5.0, 2.2) + flow, uTime * 0.22)) * 2.0), 0.0), 6.0);
          float core = exp(-dot(p * vec2(2.6, 1.1), p * vec2(2.6, 1.1)) * 3.0);
          float seam = exp(-p.x * p.x * 180.0) * smoothstep(0.5, 0.2, abs(p.y));
          float rim = exp(-edge * 38.0);
          vec3 red = vec3(1.0, 0.07, 0.03);
          // brightness falls off as you get close, so the doorway stays red instead of white
          float nearK = 1.0 - 0.55 * smoothstep(12.0, 2.0, distance(cameraPosition, vWorld));
          vec3 col = red * (0.75 + flow * 0.7 + veins * 0.9 + uPulse * 0.35 + uHover * 0.5);
          col += vec3(1.0, 0.3, 0.16) * core * (0.45 + uPulse * 0.2 + uOpen * 0.6);
          col += vec3(1.0, 0.62, 0.5) * (seam * (0.8 + uHover) + rim * 1.1);
          col *= (1.0 + uOpen * 0.4) * nearK;
          gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
        }`,
    }),
  )
  portal.position.set(0, 3.6500000000000004, 0.02)
  gate.add(portal)
  chapter.doorCenter = new Vector3(0, floor + height / 2 + 0.45, doorX)
  const point = new Vector3()
  chapter.floorAt = (e) => {
    const t = chapter.group.worldToLocal(point.copy(e))
    return t.z > doorX + 1.5 ? chapter.group.position.y + heightAt(t.x, t.z) + 0.5 : -1 / 0
  }
  const grass = createGrass({
    count: Math.round(9500 * (context.quality.grass ?? 1)),
    seed: 404,
    ground: heightAt,
    tuft: {
      n: 18,
      r: 0.36,
    },
    placer: (e, t) => {
      const n = doorX + 3 + t() * (48 - doorX)
      const r = (t() < 0.3 ? 6 + t() * 22 : 0.9 + t() ** 1.6 * 6) * (t() < 0.5 ? -1 : 1)
      const i = ravineBend(n) + r
      e.set(i, heightAt(i, n), n)
    },
    hMin: 0.35,
    hMax: 1.05,
    width: 0.032,
    lean: 0.4,
    base: '#0a0907',
    tipA: '#5e564a',
    tipB: '#4a4034',
    glow: '#ff3a24',
    glowAmt: 0.03,
    rim: 0.35,
  })
  chapter.group.add(grass.mesh)
  chapter.slot('walker', [ravineBend(-34) + 0.25, heightAt(ravineBend(-34), -34) - 0.02, -34], {
    rotY: Math.PI,
    height: 1.8,
  })
  const scatter = (e, t, n, r) => (i, a) => {
    for (let s = 0; s < 40; s++) {
      const s = doorX - 30 + a() * 110
      const c = (a() - 0.5) * 2 * t
      if (Math.abs(c) < e && a() < 0.7) continue
      const l = heightAt(c, s) + n[0] + a() ** 1.4 * (n[1] - n[0])
      i.set(c, l, s)
      if (Math.abs(c - ravineBend(s)) > r || l > heightAt(c, s) + 7) return
    }
  }
  const basalt = context.materials.basalt
  const boulders = createRocks({
    count: Math.round(1300 * (context.quality.debrisK ?? 1)),
    seed: 410,
    material: basalt,
    variants: 6,
    detail: 1,
    sizeMin: 0.04,
    sizeMax: 0.34,
    spin: 0.3,
    push: 1.4,
    placer: scatter(0, 40, [1.2, 16], 2.6),
    rock: {
      amp: 0.3,
      cuts: 5,
    },
    orbit: {
      center: [0, 0, doorX],
      speed: 0.012,
    },
  })
  const rocks = createRocks({
    count: Math.round(60 * (context.quality.debrisK ?? 1)),
    seed: 411,
    material: basalt,
    variants: 5,
    detail: 3,
    sizeMin: 0.5,
    sizeMax: 2.4,
    spin: 0.04,
    push: 0.5,
    placer: scatter(14, 80, [6, 30], 10),
    orbit: {
      center: [0, 0, doorX],
      speed: 0.008,
    },
  })
  chapter.group.add(boulders.group, rocks.group)
  const dust = createDust({
    mode: 'float',
    count: 1600,
    seed: 91,
    center: [0, heightAt(0, 0) + 1.2, -8],
    spread: [16, 1.6, 50],
    size: 0.02,
    color: '#ff5a3a',
    color2: '#ffc0a0',
    intensity: 1.4,
    speed: 0.35,
    repel: 2.2,
    twinkle: 0.7,
  })
  const swirl = createDust({
    mode: 'swirl',
    count: 700,
    seed: 92,
    center: [0, floor + 3.5, doorX + 1],
    spread: [4.5, 3.4, 4.5],
    size: 0.022,
    color: '#ff3a24',
    color2: '#ffb090',
    intensity: 2.2,
    speed: 0.3,
    repel: 1.4,
  })
  const sparks = createDust({
    mode: 'float',
    count: 1200,
    seed: 93,
    center: [0, floor + 2, doorX - 6],
    spread: [60, 5, 20],
    size: 0.03,
    color: '#9aa4ae',
    intensity: 0.8,
    speed: 0.6,
    repel: 1.5,
  })
  chapter.group.add(dust.points, swirl.points, sparks.points)
  chapter.addLight([0, floor + 2.6, doorX + 3.5], '#ff2414', 300, 40)
  chapter.addLight([0, floor + 4, doorX - 4], '#ff1a0c', 180, 26)
  chapter.addLight([-30, 60, 60], '#8c96a2', 1600, 220)
  chapter.setKey([0, 10, -20], [-0.35, 0.55, 0.75], '#aab4c0', 1.1, 60, 260, 0.7)
  chapter.setGlow(
    [0, floor + 3.2, doorX + 0.5],
    '#ff2412',
    0.28,
    () => 1 + shimmer.uPulse.value * 0.4,
  )
  const route = [
    chapter.w(-11, 56, 134),
    chapter.w(-13, 43, 114),
    chapter.w(-10, 29.5, 94),
    chapter.w(-4, 16, 73),
    chapter.w(ravineBend(52) + 0.6, heightAt(ravineBend(52), 52) + 1.4, 52),
  ]
  for (let e = 44; e > doorX + 2; e -= 7)
    route.push(chapter.w(ravineBend(e), heightAt(ravineBend(e), e) + 0.05, e))
  route.push(
    chapter.w(0, floor + 0.55, doorX + 1.2),
    chapter.w(0, floor + 0.6, doorX),
    chapter.w(0, floor - 0.6, doorX - 4),
    chapter.w(0, floor - 8, doorX - 9),
  )
  chapter.thread.push(...route)
  chapter.pathX = ravineBend
  let pulse = 0
  const world = new Vector3()
  chapter.onUpdate(({ t: e, dt: t, raycaster: r, input: i, camera: a }) => {
    pulse = 0.5 + 0.5 * Math.sin(e * 1.3) * Math.sin(e * 0.37 + 1)
    shimmer.uPulse.value = pulse
    world.copy(chapter.doorCenter).applyMatrix4(chapter.group.matrixWorld)
    const o = r.ray.distanceToPoint(world)
    shimmer.uHover.value = damp(
      shimmer.uHover.value,
      clamp(1 - o / 5, 0, 1) * (0.6 + i.energy),
      4,
      t,
    )
    shimmer.uOpen.value = 1 - clamp((a.position.distanceTo(world) - 1.5) / 7, 0, 1)
  })
  return chapter
}
export { buildThreshold }
