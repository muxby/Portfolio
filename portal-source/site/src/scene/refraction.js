import {
  Shape,
  PlaneGeometry,
  Mesh,
  ExtrudeGeometry,
  MeshPhysicalMaterial,
  Group,
  Vector3,
  Vector2,
} from 'three'
import { Chapter } from './chapter.js'
import { randomStream, perlinNoise, fractalNoise, damp, smoothstep } from './math.js'
import { fadeTerrain, createSurface } from './surfaces.js'
import { rockGeometry, createRocks } from './rocks.js'
import { createGrass } from './grass.js'
import { createClouds } from './clouds.js'
import { createDust } from './dust.js'
function roundRect(left, bottom, width, height, radius) {
  const shape = new Shape()
  shape.moveTo(left + radius, bottom)
  shape.lineTo(left + width - radius, bottom)
  shape.quadraticCurveTo(left + width, bottom, left + width, bottom + radius)
  shape.lineTo(left + width, bottom + height - radius)
  shape.quadraticCurveTo(left + width, bottom + height, left + width - radius, bottom + height)
  shape.lineTo(left + radius, bottom + height)
  shape.quadraticCurveTo(left, bottom + height, left, bottom + height - radius)
  shape.lineTo(left, bottom + radius)
  shape.quadraticCurveTo(left, bottom, left + radius, bottom)
  return shape
}
function buildRefraction(context) {
  const layout = context.layout
  const chapter = new Chapter({
    id: 'refraction',
    index: 2,
    origin: layout.refraction,
    yaw: layout.refractionYaw,
  })
  const random = randomStream(300)
  const noise = perlinNoise(33)
  const heightAt = (e, t) => {
    const n = Math.hypot(e, t)
    return (
      fractalNoise(noise, e * 0.045, 0.3, t * 0.045, 4) * 2.2 +
      fractalNoise(noise, e * 0.22, 1.7, t * 0.22, 3) * 0.35 +
      0.9 * Math.exp(-(n * n) / 26) -
      0.4
    )
  }
  const terrain = new PlaneGeometry(150, 150, 220, 220)
  terrain.rotateX(-Math.PI / 2)
  const positions = terrain.attributes.position
  for (let e = 0; e < positions.count; e++)
    positions.setY(e, heightAt(positions.getX(e), positions.getZ(e)))
  terrain.computeVertexNormals()
  const ground = new Mesh(
    terrain,
    fadeTerrain(
      createSurface({
        key: 'lava',
        color: '#1d1a19',
        roughness: 0.95,
        bump: 0.06,
        bumpFreq: 1.6,
        bump2: 0.02,
        bumpFreq2: 9,
        variation: 0.4,
        varFreq: 0.35,
        cavity: '#060505',
        cavityAmt: 0.5,
      }),
      {
        radius: 75,
      },
    ),
  )
  ground.receiveShadow = true
  chapter.group.add(ground)
  const basalt = context.materials.basalt
  const stones = []
  ;[
    [0, 0.9, 0, 1.9],
    [-1.9, 0.6, 0.6, 1.3],
    [1.8, 0.55, 0.4, 1.35],
    [0.6, 0.5, 1.9, 1.1],
    [-0.9, 0.45, -1.7, 1.2],
    [1.4, 0.4, -1.5, 1],
    [-2.9, 0.3, -0.6, 0.9],
    [2.9, 0.25, 1.4, 0.8],
    [-0.4, 1.8, 0.1, 1.1],
    [0.9, 1.6, -0.4, 0.9],
    [-2.4, 0.2, 2.1, 0.7],
    [3.4, 0.2, -0.8, 0.75],
    [-1.3, 1.3, -0.3, 0.85],
    [0.2, 0.3, -3.1, 0.9],
  ].forEach(([e, t, i, o], s) => {
    const c = new Mesh(
      rockGeometry({
        seed: 700 + s,
        detail: 4,
        amp: 0.18,
        cuts: 10,
        cutDepth: 0.5,
        cutJitter: 0.3,
        flat: 1,
        scale: [1.15, 0.78, 1],
      }),
      basalt,
    )
    c.position.set(e, heightAt(e, i) + t * 0.6, i)
    c.scale.setScalar(o)
    c.rotation.set(random() * 0.8, random() * 6.28, random() * 0.8)
    c.castShadow = c.receiveShadow = true
    chapter.group.add(c)
    stones.push({
      m: c,
      x: e,
      z: i,
      s: o,
      top: c.position.y + o * 0.62,
    })
  })
  const rocks = createRocks({
    count: 180,
    seed: 81,
    material: basalt,
    sizeMin: 0.2,
    sizeMax: 2.4,
    variants: 5,
    detail: 3,
    spin: 0,
    push: 0.08,
    rock: {
      amp: 0.16,
      cuts: 10,
      cutDepth: 0.48,
      flat: 1,
    },
    placer: (e, t) => {
      const n = t() * Math.PI * 2
      const r = 6 + t() ** 0.8 * 50
      const i = Math.cos(n) * r
      const o = Math.sin(n) * r
      e.set(i, heightAt(i, o) + 0.1, o)
    },
  })
  rocks.meshes.forEach((e) => {
    e.receiveShadow = true
  })
  chapter.group.add(rocks.group)
  const place = (e, t) => {
    for (let n = 0; n < 12; n++)
      if ((scatter(e, t), noise(e.x * 0.45, 5.5, e.z * 0.45) > -0.05 || n === 11)) return
  }
  const scatter = (e, t) => {
    if (t() < 0.45) {
      const n = stones[Math.floor(t() * stones.length)]
      const r = t() * Math.PI * 2
      const i = Math.sqrt(t()) * n.s * 0.55
      const a = n.x + Math.cos(r) * i
      const o = n.z + Math.sin(r) * i
      e.set(a, n.top - 0.12 - (i / n.s) * 0.35, o)
    } else {
      const n = t() * Math.PI * 2
      const r = 1.5 + t() ** 0.6 * 5.5
      const i = Math.cos(n) * r
      const o = Math.sin(n) * r
      e.set(i, heightAt(i, o) - 0.03, o)
    }
  }
  const grass = createGrass({
    count: Math.round(13e3 * (context.quality.grass ?? 1)),
    seed: 91,
    placer: place,
    hMin: 0.3,
    hMax: 1.05,
    width: 0.04,
    lean: 0.32,
    base: '#080504',
    tipA: '#5c2414',
    tipB: '#6e4a26',
    glow: '#ff6a2a',
    glowAmt: 0.07,
    rim: 0.3,
  })
  chapter.group.add(grass.mesh)
  const width = 2.7
  const height = 4.5
  const thickness = 0.36
  const shape = roundRect(-2.7 / 2, -4.5 / 2, width, height, 0.06)
  shape.holes.push(
    roundRect(
      -0.9900000000000001,
      -1.8900000000000001,
      width - 2 * thickness,
      height - 2 * thickness,
      0.03,
    ),
  )
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 6,
  })
  geometry.translate(0, 0, -0.16)
  geometry.computeVertexNormals()
  const glass = new MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.03,
    metalness: 0,
    transmission: 1,
    thickness: 0.5,
    ior: 1.5,
    dispersion: 6,
    attenuationColor: '#ffe7dc',
    attenuationDistance: 3,
    specularIntensity: 1,
    envMapIntensity: 1.1,
  })
  const frame = new Group()
  frame.position.set(0.05, 4, 0.1)
  frame.rotation.set(0, 0.18, -0.2)
  const panel = new Mesh(geometry, glass)
  panel.castShadow = true
  frame.add(panel)
  chapter.group.add(frame)
  chapter.frame = frame
  const clouds = createClouds({
    count: 14,
    seed: 41,
    center: [0, 0.4, -22],
    spread: [34, 1, 8],
    sizeMin: 8,
    sizeMax: 16,
    lit: '#c8401c',
    litMul: 1,
    shadow: '#1a0402',
    opacity: 0.22,
    density: 0.4,
  })
  chapter.group.add(clouds.mesh)
  const sparks = createDust({
    mode: 'rise',
    count: 900,
    seed: 61,
    center: [0, -0.3, 0],
    spread: [9, 1, 9],
    height: 12,
    size: 0.022,
    color: '#ff7a2a',
    color2: '#ffd08a',
    intensity: 3.2,
    speed: 0.55,
    repel: 1.4,
    twinkle: 0.6,
  })
  const dust = createDust({
    mode: 'float',
    count: 1200,
    seed: 62,
    center: [0, 2.5, 0],
    spread: [10, 3.5, 10],
    size: 0.02,
    color: '#ffc49a',
    intensity: 1.4,
    speed: 0.4,
    repel: 1.8,
  })
  chapter.group.add(sparks.points, dust.points)
  chapter.addLight([1.5, 7, -9], '#ff4a16', 1100, 34)
  chapter.addLight([-5, 3.5, 6], '#ff9a60', 240, 22)
  chapter.addLight([0.2, 3.2, 1.2], '#ffb080', 60, 8)
  chapter.setKey([0, 2, 0], [-0.55, 0.6, 0.85], '#ffb48a', 2.6, 10, 160)
  chapter.setGlow([0, 2.5, -40], '#ff4012', 0.32)
  const along = (e) => new Vector3(0, 0, e).applyEuler(frame.rotation).add(frame.position)
  const entry = along(9)
  const center = along(0)
  const exit = along(-12)
  const near = along(4)
  chapter.thread.push(
    chapter.w(14, 3.5, 34),
    chapter.w(6, 3.2, 18),
    chapter.w(entry.x, entry.y, entry.z),
    chapter.w(near.x, near.y, near.z),
    chapter.w(center.x, center.y, center.z),
    chapter.w(exit.x, exit.y, exit.z),
    chapter.w(-3, 8, -40),
  )
  chapter.throughPoint = (e) => along(e)
  const tags = context.makeTags([
    {
      label: 'Branding',
      at: new Vector3(-2.7 / 2, 1.5, 0),
      side: -1,
    },
    {
      label: '3D',
      at: new Vector3(width / 2, 1.9, 0),
      side: 1,
    },
    {
      label: 'Motion',
      at: new Vector3(width / 2, -0.4, 0),
      side: 1,
    },
    {
      label: 'Design engineering',
      at: new Vector3(-2.7 / 2, -1.1, 0),
      side: -1,
    },
    {
      label: 'Product design',
      at: new Vector3(width / 2, -1.9, 0),
      side: 1,
    },
  ])
  const world = new Vector3()
  const screen = new Vector2()
  chapter.onHide = () => tags.hide()
  const ray = new Vector3()
  let tilt = 0
  chapter.onUpdate(({ t: e, dt: t, raycaster: n, input: r, camera: i, local: a }) => {
    tilt = damp(tilt, r.ndc.x * 0.05, 2, t)
    frame.rotation.z = -0.2 + tilt + Math.sin(e * 0.5) * 0.005
    frame.rotation.y = 0.18 + r.ndc.x * 0.04
    ray.copy(n.ray.origin)
    const o = smoothstep(0.22, 0.66, a) * (1 - smoothstep(0.88, 0.97, a))
    frame.updateMatrixWorld()
    tags.update(
      (e, t) => {
        world.copy(e).applyMatrix4(frame.matrixWorld).project(i)
        return world.z > 1 || Math.abs(world.x) > 0.92 || Math.abs(world.y) > 0.9
          ? false
          : (t.set((world.x * 0.5 + 0.5) * innerWidth, (-world.y * 0.5 + 0.5) * innerHeight), true)
      },
      o,
      screen,
    )
  })
  return chapter
}
export { buildRefraction }
