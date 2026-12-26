import { Chapter } from './chapter.js'
import { randomStream, damp, clamp } from './math.js'
import { createSurface } from './surfaces.js'
import { Group, Mesh, Vector3, Euler, Plane, Vector2 } from 'three'
import { rockGeometry } from './rocks.js'
import { createBeam, createLabel } from './laser.js'
import { createDust } from './dust.js'
function buildOrigin(context) {
  const chapter = new Chapter({
    id: 'origin',
    index: 0,
    origin: context.layout.origin,
    yaw: context.layout.originYaw,
  })
  const random = randomStream(100)
  const basalt = createSurface({
    key: 'basalt',
    color: '#3b3b40',
    roughness: 0.8,
    bump: 0.07,
    bumpFreq: 1.9,
    bump2: 0.016,
    bumpFreq2: 11,
    variation: 0.38,
    varFreq: 0.65,
    cavity: '#070708',
    cavityAmt: 0.55,
  })
  context.materials.basalt = basalt
  const orbit = new Group()
  chapter.group.add(orbit)
  const radius = 6.3
  const rocks = []
  for (let e = 0; e < 8; e++) {
    const t = Math.PI / 8 + (Math.PI / 4) * e + (random() - 0.5) * 0.16
    const s = 1.75 + random() * 0.85
    const c = new Mesh(
      rockGeometry({
        seed: 100 + e * 3,
        detail: 5,
        amp: 0.16,
        cuts: 11 + (e % 3),
        cutDepth: 0.46,
        cutJitter: 0.34,
        flat: 1,
        scale: [1.22, 0.8 + random() * 0.22, 1],
      }),
      basalt,
    )
    c.castShadow = true
    c.receiveShadow = true
    c.scale.setScalar(s)
    const l = radius + (random() - 0.5) * 0.9
    c.position.set(Math.cos(t) * l, Math.sin(t) * l, 4.4 + (random() - 0.5) * 0.8)
    c.rotation.set(random() * 6.28, random() * 6.28, random() * 6.28)
    orbit.add(c)
    rocks.push({
      m: c,
      base: c.position.clone(),
      rot: c.rotation.clone(),
      ang: t,
      spin: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.12),
      phase: random() * 10,
      push: 0,
    })
  }
  for (let e = 0; e < 14; e++) {
    const t = new Mesh(
      rockGeometry({
        seed: 300 + e,
        detail: 2,
        amp: 0.3,
        cuts: 5,
      }),
      basalt,
    )
    const s = 0.08 + random() * 0.22
    t.scale.setScalar(s)
    const c = random() * Math.PI * 2
    const l = radius * (0.75 + random() * 0.55)
    t.position.set(Math.cos(c) * l, Math.sin(c) * l, 2.2 + random() * 2.4)
    orbit.add(t)
    rocks.push({
      m: t,
      base: t.position.clone(),
      rot: new Euler(random() * 6, random() * 6, 0),
      ang: c,
      spin: new Vector3(random(), random(), random()).multiplyScalar(0.8),
      phase: random() * 10,
      push: 0,
      shard: true,
    })
  }
  const crosshair = new Group()
  chapter.group.add(crosshair)
  const vertical = createBeam([0, -8.6, 0], [0, 8.6, 0], {
    width: 0.34,
    intensity: 6,
    centerGap: 0.12,
    gaps: [2.2, 4.9],
  })
  const horizontal = createBeam([-9.2, 0, 0], [9.2, 0, 0], {
    width: 0.34,
    intensity: 6,
    centerGap: 0.12,
    gaps: [1.2, 3.6, 5.6],
    spark: 0.7,
  })
  crosshair.add(vertical.mesh, horizontal.mesh)
  const ticks = []
  for (let [e, t, n, r] of [
    [0, 1.6, 0.34, 0],
    [0, -1.6, 0.34, 0],
    [1.6, 0, 0.34, 1],
    [-1.6, 0, 0.34, 1],
    [0, 3.1, 0.2, 0],
    [0, -3.1, 0.2, 0],
    [3.1, 0, 0.2, 1],
    [-3.1, 0, 0.2, 1],
  ]) {
    const i = r
      ? createBeam([e, -n, 0], [e, n, 0], {
          width: 0.12,
          intensity: 3.5,
          spark: 0,
        })
      : createBeam([-n, t, 0], [n, t, 0], {
          width: 0.12,
          intensity: 3.5,
          spark: 0,
        })
    crosshair.add(i.mesh)
    ticks.push(i)
  }
  const readouts = [
    createLabel(['SYSTEM_TARGET: ORIGIN', 'SECTOR 00 · 0x3F9A'], {
      w: 3.2,
      h: 0.52,
      width: 640,
      height: 104,
    }),
    createLabel(['RANGE 14.20'], {
      w: 1.6,
      h: 0.3,
      width: 320,
      height: 60,
    }),
    createLabel(['THREAD_PROTOCOL: ACTIVE', 'LOCK ▲ 00.0%'], {
      w: 3.2,
      h: 0.52,
      width: 640,
      height: 104,
    }),
    createLabel(['◢ ACQUIRING'], {
      w: 1.6,
      h: 0.3,
      width: 320,
      height: 60,
    }),
  ]
  readouts[0].position.set(-4.3, 0.48, 0.02)
  readouts[1].position.set(3.3, 0.34, 0.02)
  readouts[2].position.set(4.5, -0.48, 0.02)
  readouts[3].position.set(-3.3, -0.34, 0.02)
  readouts.forEach((e) => crosshair.add(e))
  const sparks = createDust({
    mode: 'swirl',
    count: 900,
    seed: 21,
    center: [0, 0, 0],
    spread: [7.5, 1.6, 7.5],
    size: 0.03,
    color: '#ff3a22',
    color2: '#ffb08a',
    intensity: 3,
    speed: 0.6,
    repel: 1.2,
    twinkle: 0.6,
  })
  sparks.points.rotation.x = Math.PI / 2
  chapter.group.add(sparks.points)
  const dust = createDust({
    mode: 'float',
    count: 1400,
    seed: 22,
    center: [0, -2, 0],
    spread: [16, 10, 10],
    size: 0.025,
    color: '#b8cbd4',
    intensity: 1.2,
    speed: 0.4,
    repel: 1.8,
  })
  chapter.group.add(dust.points)
  chapter.addLight([0, 0, 0.6], '#ff2410', 520, 24)
  chapter.addLight([4, 16, 10], '#b4ccd8', 900, 80)
  chapter.addLight([0, -16, -2], '#3d6b7b', 260, 48)
  chapter.setKey([0, 0, 0], [0.25, 1, 0.55], '#9db6c4', 0.8, 12, 160)
  chapter.setGlow([0, 0, 0], '#ff2412', 0.16, () => 0.9 + 0.1 * Math.sin(performance.now() * 0.004))
  chapter.thread.push(
    chapter.w(0, 140, 0),
    chapter.w(0, 40, 0),
    chapter.w(0, 9, 0),
    chapter.w(0, 0, 0),
    chapter.w(0, -9, 0),
    chapter.w(0.5, -24, -3),
  )
  const world = new Vector3()
  const offset = new Vector3()
  const plane = new Plane()
  const intersection = new Vector3()
  const target = new Vector2()
  let timer = 0
  chapter.onUpdate(({ t: e, dt: n, local: r, raycaster: a, input: u }) => {
    orbit.rotation.z = -0.5 + r * 0.9 + e * 0.012
    orbit.rotation.y = Math.sin(e * 0.1) * 0.04
    const f = a.ray.origin
    const p = a.ray.direction
    orbit.updateMatrixWorld()
    for (let t of rocks) {
      world.copy(t.base).applyMatrix4(orbit.matrixWorld)
      offset.copy(world).sub(f)
      const r = Math.max(offset.dot(p), 0)
      const a = offset.addScaledVector(p, -r).length()
      const o = Math.exp(-(a * a) / 6) * (0.6 + u.energy * 1.6)
      t.push = Number.isFinite(o) ? damp(Number.isFinite(t.push) ? t.push : 0, o, 4, n) : 0
      const s = t.push * (t.shard ? 2.2 : 1.2)
      const c = Math.sin(e * 0.4 + t.phase) * 0.12
      t.m.position.set(
        t.base.x + Math.cos(t.ang) * s,
        t.base.y + Math.sin(t.ang) * s + c,
        t.base.z + s * 0.6,
      )
      t.m.rotation.set(
        t.rot.x + e * t.spin.x + t.push * 0.4,
        t.rot.y + e * t.spin.y,
        t.rot.z + e * t.spin.z,
      )
    }
    chapter.group.getWorldPosition(world)
    plane.setFromNormalAndCoplanarPoint(chapter.dir(0, 0, 1), world)
    if (a.ray.intersectPlane(plane, intersection)) {
      chapter.group.worldToLocal(intersection)
      target.set(clamp(intersection.x * 0.08, -0.6, 0.6), clamp(intersection.y * 0.08, -0.6, 0.6))
    }
    crosshair.position.x = damp(crosshair.position.x, target.x, 2.5, n)
    crosshair.position.y = damp(crosshair.position.y, target.y, 2.5, n)
    const b = clamp(r * 1.25, 0, 1)
    timer -= n
    if (timer <= 0) {
      timer = 0.12
      const e = (14.2 - b * 14.2 + Math.abs(u.ndc.x) * 0.9).toFixed(2)
      readouts[1].userData.draw([`RANGE ${e.padStart(5, '0')}`])
      readouts[2].userData.draw([
        'THREAD_PROTOCOL: ACTIVE',
        `LOCK ▲ ${(b * 100).toFixed(1).padStart(4, '0')}%`,
      ])
      readouts[3].userData.draw([b > 0.98 ? '◢ LOCKED' : '◢ ACQUIRING'])
      readouts[0].userData.draw([
        'SYSTEM_TARGET: ORIGIN',
        `SECTOR 00 · 0x${(16282 + Math.floor((u.ndc.x + 1) * 97)).toString(16).toUpperCase()}`,
      ])
    }
    const x = 0.85 + 0.15 * Math.sin(e * 3.1)
    vertical.uniforms.uOpacity.value = x
    horizontal.uniforms.uOpacity.value = x * (0.7 + b * 0.3)
  })
  return chapter
}
export { buildOrigin }
