import { retryAsset, retryUrl } from '../../../../src/components/meadow/assetRetry'
import {
  VideoTexture,
  SRGBColorSpace,
  ImageLoader,
  Texture,
  Vector3,
  Mesh,
  Group,
  Color,
  MeshPhysicalMaterial,
  BufferGeometry,
  Vector2,
  PlaneGeometry,
  ShaderMaterial,
  Raycaster,
} from 'three'
import { Chapter } from './chapter.js'
import { randomStream, smoothstep, damp, clamp } from './math.js'
import { rockGeometry, createRocks } from './rocks.js'
import { createGrass } from './grass.js'
import { createClouds } from './clouds.js'
import { createDust } from './dust.js'
import { projects } from '../content.js'
import { sharedUniforms } from './uniforms.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
function coverTexture(media, onResize, onLoad) {
  if (media.type === 'video') {
    const r = document.createElement('video')
    r.crossOrigin = 'anonymous'
    r.muted = true
    r.loop = true
    r.playsInline = true
    r.preload = 'auto'
    r.poster = media.poster
    r.src = media.src
    const i = new VideoTexture(r)
    i.colorSpace = SRGBColorSpace
    const a = () => {
      if (r.readyState >= 2) {
        i.needsUpdate = true
      }
    }
    r.addEventListener('loadedmetadata', () => onResize(r.videoWidth / Math.max(1, r.videoHeight)))
    r.addEventListener('loadeddata', () => {
      a()
      onLoad()
    })
    r.addEventListener('seeked', a)
    return {
      tex: i,
      video: r,
    }
  }
  const texture = new Texture()
  const loader = new ImageLoader().setCrossOrigin('anonymous')
  retryAsset(attempt => loader.loadAsync(retryUrl(media.src, attempt)))
    .then(image => {
      texture.image = image
      texture.needsUpdate = true
      onResize(image.width / Math.max(1, image.height))
      onLoad()
    })
    .catch(() => onLoad(false))
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return {
    tex: texture,
    video: null,
  }
}
function buildWork(context) {
  const layout = context.layout
  const chapter = new Chapter({
    id: 'work',
    index: 3,
    origin: layout.work,
    yaw: layout.workYaw,
  })
  const random = randomStream(330)
  const center = new Vector3(0, 3.4, 0)
  chapter.center = center
  chapter.eggS = null
  const basalt = context.materials.basalt
  const placements = [
    [0, 0.35, 0, 2.2, 1],
    [-9.5, 1.2, -6, 1.6, 0.7],
    [10.5, 4.4, -4.5, 1.2, 0.6],
    [-7.5, 6.8, 7.5, 0.9, 0.5],
    [7, -1.6, 9.5, 1.5, 0.7],
    [-3, -3.5, -11, 2.4, 0.8],
    [13, 0.5, 6, 0.8, 0.4],
  ]
  const islands = []
  placements.forEach(([e, t, i, o, c], l) => {
    const u = new Mesh(
      rockGeometry({
        seed: 900 + l,
        detail: 4,
        amp: 0.2,
        cuts: 10,
        cutDepth: 0.5,
        flat: 1,
        scale: [1.35, 0.55, 1.15],
      }),
      basalt,
    )
    u.position.set(e, t, i)
    u.scale.setScalar(o)
    u.rotation.set(random() * 0.3, random() * 6, random() * 0.3)
    u.castShadow = u.receiveShadow = true
    chapter.group.add(u)
    islands.push({
      x: e,
      y: t + o * 0.42,
      z: i,
      r: o * 1.05,
      fl: c,
    })
  })
  const grass = createGrass({
    count: Math.round(22e3 * (context.quality.grass ?? 1)),
    seed: 331,
    placer: (e, t) => {
      let n = t() * islands.reduce((e, t) => e + t.fl, 0)
      let r = islands[0]
      for (let e of islands)
        if (((n -= e.fl), n <= 0)) {
          r = e
          break
        }
      const i = t() * Math.PI * 2
      const a = Math.sqrt(t()) * r.r * 1.14
      e.set(
        r.x + Math.cos(i) * a,
        r.y - (a / r.r) * (a / r.r) * 0.35 * r.r,
        r.z + Math.sin(i) * a * 0.85,
      )
    },
    hMin: 0.15,
    hMax: 0.95,
    width: 0.036,
    lean: 0.38,
    base: '#040202',
    tipA: '#5a2a20',
    tipB: '#3e3430',
    glow: '#ff3a1e',
    glowAmt: 0.06,
    rim: 0.16,
  })
  chapter.group.add(grass.mesh)
  chapter.grass = grass
  const clouds = createClouds({
    count: 16,
    seed: 336,
    center: [0, -1.5, 0],
    spread: [16, 1.2, 16],
    sizeMin: 8,
    sizeMax: 16,
    lit: '#4a1410',
    litMul: 0.8,
    shadow: '#030101',
    opacity: 0.2,
    density: 0.42,
  })
  chapter.group.add(clouds.mesh)
  const sparks = createDust({
    mode: 'swirl',
    count: 1100,
    seed: 337,
    center: [0, center.y, 0],
    spread: [9, 3.2, 9],
    size: 0.028,
    color: '#ff3a22',
    color2: '#ffb08a',
    intensity: 2.6,
    speed: 0.45,
    repel: 1.4,
    twinkle: 0.6,
  })
  chapter.group.add(sparks.points)
  const dust = createDust({
    mode: 'float',
    count: 1200,
    seed: 338,
    center: [0, 3, 0],
    spread: [30, 14, 30],
    size: 0.024,
    color: '#c9a99e',
    intensity: 1,
    speed: 0.35,
    repel: 1.8,
  })
  chapter.group.add(dust.points)
  const scatter = (e, t, n, r, a) => (o, s) => {
    for (let c = 0; c < 30; c++) {
      const c = s() * Math.PI * 2
      const l = e + s() ** 0.8 * (t - e)
      o.set(Math.cos(c) * l, n + s() * (r - n), Math.sin(c) * l)
      if (o.distanceTo(center) > a && Math.abs(Math.hypot(o.x, o.z) - radius) > 1.1) return
    }
  }
  const radius = 5.7
  const large = createRocks({
    count: Math.round(100 * (context.quality.debrisK ?? 1)),
    seed: 340,
    material: basalt,
    variants: 5,
    detail: 3,
    sizeMin: 0.35,
    sizeMax: 1.8,
    spin: 0.05,
    push: 0.6,
    placer: scatter(9, 34, -7, 15, 7.5),
    orbit: {
      center: [0, 0, 0],
      speed: 0.035,
    },
  })
  const medium = createRocks({
    count: Math.round(380 * (context.quality.debrisK ?? 1)),
    seed: 342,
    material: basalt,
    variants: 5,
    detail: 2,
    sizeMin: 0.12,
    sizeMax: 0.6,
    spin: 0.15,
    push: 1,
    placer: scatter(4, 22, -3, 11, 3.2),
    rock: {
      amp: 0.32,
      cuts: 4,
    },
    orbit: {
      center: [0, 0, 0],
      speed: 0.05,
    },
  })
  const small = createRocks({
    count: Math.round(2e3 * (context.quality.debrisK ?? 1)),
    seed: 341,
    material: basalt,
    variants: 6,
    detail: 1,
    sizeMin: 0.035,
    sizeMax: 0.32,
    spin: 0.35,
    push: 1.4,
    placer: scatter(2.6, 26, -5, 13, 2.6),
    rock: {
      amp: 0.3,
      cuts: 5,
    },
    orbit: {
      center: [0, 0, 0],
      speed: 0.07,
    },
  })
  chapter.group.add(large.group, medium.group, small.group)
  const panels = []
  const tiles = []
  const loaders = []
  const heights = [0.35, -0.3, 0.5, -0.15]
  projects.forEach((e, t) => {
    const a = 0.6 + (t / projects.length) * Math.PI * 2
    const o = new Group()
    const s = new Vector3(
      Math.sin(a) * radius,
      center.y + heights[t % heights.length],
      Math.cos(a) * radius,
    )
    o.position.copy(s)
    o.lookAt(s.clone().multiplyScalar(2).setY(s.y))
    o.rotateY((t % 2 ? -1 : 1) * 0.22)
    o.rotateX((random() - 0.5) * 0.08)
    o.rotateZ((random() - 0.5) * 0.06)
    const c = o.rotation.clone()
    const l = new Color(e.color)
    const u = new MeshPhysicalMaterial({
      color: '#0b0a10',
      roughness: 0.18,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.3,
      specularIntensity: 1,
      iridescence: 0.35,
      iridescenceIOR: 1.3,
      iridescenceThicknessRange: [120, 480],
      emissive: l,
      emissiveIntensity: 0.05,
    })
    const d = new Mesh(new BufferGeometry(), u)
    d.userData.panel = t
    d.castShadow = true
    o.add(d)
    tiles.push(d)
    const f = {
      map: {
        value: null,
      },
      uSize: {
        value: new Vector2(1, 1),
      },
      uRad: {
        value: 0.05,
      },
      uTint: {
        value: l.clone(),
      },
      uReady: {
        value: 0,
      },
      uTime: sharedUniforms.uTime,
    }
    const m = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        uniforms: f,
        vertexShader:
          'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
          uniform sampler2D map; uniform vec2 uSize; uniform float uRad, uReady, uTime; uniform vec3 uTint;
          varying vec2 vUv;
          void main(){
            vec2 q = abs((vUv - 0.5) * uSize) - (uSize * 0.5 - uRad);
            if (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRad > 0.0) discard;
            vec3 idle = uTint * (0.05 + 0.06 * (0.5 + 0.5 * sin(vUv.x * 3.0 + uTime * 0.8)));
            gl_FragColor = vec4(mix(idle, texture2D(map, vUv).rgb, uReady), 1.0);
          }`,
      }),
    )
    o.add(m)
    const h = 3.4
    const g = 0.07
    let aspect
    const x = (e) => {
      // Poster, metadata and decoded frames usually have the same aspect.
      if (aspect === e) return
      aspect = e
      const t = h
      const n = h / e
      d.geometry.dispose()
      d.geometry = new RoundedBoxGeometry(3.54, n + g * 2, 0.14, 4, 0.065)
      m.scale.set(t, n, 1)
      m.position.z = 0.07400000000000001
      f.uSize.value.set(t, n)
      S.size.set(3.54, n + g * 2)
    }
    loaders.push(
      () =>
        new Promise(resolve => {
          // A video can stay at HAVE_METADATA until the first user gesture.
          // Prepare its poster in parallel so the rest of the scene can start.
          const cover = e.cover
          const animated = cover.type === 'video'
          let videoReady = false
          const still = coverTexture(animated ? { src: cover.poster } : cover, x, ok => {
            if (!videoReady) {
              f.uReady.value = Number(ok !== false)
              if (ok === false) console.warn('Project image unavailable', e.id)
            }
            resolve()
          })
          f.map.value = still.tex
          S.media = still
          if (!animated) return
          const clip = coverTexture(cover, x, () => {
            videoReady = true
            f.map.value = clip.tex
            f.uReady.value = 1
            resolve()
          })
          S.media = { ...clip, poster: still.tex }
          clip.video.addEventListener('error', () => {
            videoReady = false
            f.map.value = still.tex
            f.uReady.value = Number(!!still.tex.image)
            S.media = still
            clip.tex.dispose()
          }, { once: true })
        }),
    )
    chapter.group.add(o)
    const S = {
      p: e,
      k: t,
      g: o,
      base: s,
      baseRot: c,
      tile: u,
      mu: f,
      media: {
        tex: null,
        video: null,
      },
      size: new Vector2(),
      hover: 0,
      tiltX: 0,
      tiltY: 0,
      phase: random() * 10,
      ang: a,
    }
    panels.push(S)
    x(16 / 9.4)
  })
  chapter.panels = panels
  chapter.loadMedia = () => Promise.all(loaders.splice(0).map((e) => e()))
  chapter.panelShot = (
    e,
    { dist: t = 12.6, lead: n = 0.34, lift: r = 0.6, mix: a = 0.28 } = {},
  ) => {
    const o = panels[e]
    const s = o.ang + n
    return {
      pos: [Math.sin(s) * t, o.base.y + r, Math.cos(s) * t],
      look: o.base.clone().lerp(center, a).toArray(),
      focus: o.base.toArray(),
      k: e,
    }
  }
  chapter.shotS = []
  chapter.orbitShot = (e, t, n = 0.4) => ({
    pos: [Math.sin(e) * t, center.y + n, Math.cos(e) * t],
    look: center.toArray(),
  })
  chapter.addLight([0.5, 2.6, -4.2], '#ff2410', 420, 26)
  chapter.addLight([-5, 14, 9], '#b4ccd8', 520, 60)
  chapter.addLight([3.5, -2.5, 4.5], '#ff3a1c', 220, 24)
  chapter.setKey([0, 2.5, 0], [0.35, 0.95, 0.5], '#ffd2c4', 2.4, 9, 160)
  chapter.setGlow(
    [0, 3.4, -2],
    '#ff2412',
    0.12,
    () => 0.92 + 0.08 * Math.sin(performance.now() * 0.003),
  )
  chapter.thread.push(
    chapter.w(12, 11, 24),
    chapter.w(5.5, 8.6, 7.5),
    chapter.w(2.6, 6.2, 2.4),
    chapter.w(2.9, 4.6, -1.6),
    chapter.w(0.4, 4.3, -3.4),
    chapter.w(-2.9, 3.9, -1.9),
    chapter.w(-3, 3.5, 1.5),
    chapter.w(-1.2, 3.3, 2.6),
    chapter.w(-0.4, 3.25, 1.35),
    chapter.w(0.05, 3.1, 0.62),
    chapter.w(0.35, 2.8, -1.3),
    chapter.w(0.7, 1.3, -3.5),
    chapter.w(2.6, -1.4, -9.5),
  )
  chapter.threadTouch = 9
  const gallery = context.gallery
  chapter.modal = gallery
  const labels = context.labels
  let hovered = -1
  const hitTest = new Raycaster()
  const pointer = new Vector2()
  chapter.pick = (x, y) => {
    if (!chapter.group.visible || gallery.isOpen) return -1
    pointer.set((x/innerWidth)*2-1, -(y/innerHeight)*2+1)
    hitTest.setFromCamera(pointer, context.camera)
    const hit = hitTest.intersectObjects(tiles, false)[0]
    return hit?.object.userData.panel ?? -1
  }
  const localPoint = new Vector3()
  let lastCheck = -1 / 0
  chapter.onUpdate(({ t: e, dt: t, raycaster: r, camera: i, st: a, awake: o = 0 }) => {
    // The final flight also renders this chapter in the distance. Don't
    // decode two HD loops behind the character or during the shell reveal.
    const showFilms = !gallery.isOpen && !document.hidden && a.s >= 20 && a.s < 30
    if (!showFilms && lastCheck !== -Infinity) {
      for (const panel of panels) panel.media.video?.pause()
      lastCheck = -Infinity
    }
    if (showFilms && e - lastCheck > 0.8) {
      lastCheck = e
      for (let e of panels) {
        const t = e.media.video
        if (t && t.paused) {
          t.play().catch(() => {})
        }
      }
    }
    const s = gallery.isOpen || !context.input.moved || context.input.coarse ? null : r.intersectObjects(tiles, false)[0]
    const c = s && o < 0.05 ? s.object.userData.panel : -1
    const l = smoothstep(0, 1, o)
    const u = 1 + l * 0.9
    if (c !== hovered) {
      hovered = c
      document.body.classList.toggle('hovering', c >= 0)
    }
    let d = hovered
    if (d < 0 && !gallery.isOpen && o < 0.05)
      for (let e = 0; e < chapter.shotS.length; e++) {
        if (Math.abs(a.s - chapter.shotS[e]) < 0.55) {
          d = e
        }
      }
    for (let n of panels) {
      const r = +(n.k === hovered)
      n.hover = damp(n.hover, r, 6, t)
      let i = 0
      let a = 0
      if (r && s) {
        localPoint.copy(s.point)
        n.g.worldToLocal(localPoint)
        i = clamp(localPoint.x / (n.size.x / 2), -1, 1)
        a = clamp(localPoint.y / (n.size.y / 2), -1, 1)
      }
      n.tiltX = damp(n.tiltX, -a * 0.14 * r, 5, t)
      n.tiltY = damp(n.tiltY, i * 0.18 * r, 5, t)
      const o = Math.sin(e * 0.6 + n.phase) * 0.12
      n.g.position.set(n.base.x * u, n.base.y + o + n.hover * 0.08 - l * 1.6, n.base.z * u)
      n.g.rotation.set(
        n.baseRot.x + n.tiltX + Math.sin(e * 0.4 + n.phase) * 0.02,
        n.baseRot.y + n.tiltY,
        n.baseRot.z + Math.sin(e * 0.33 + n.phase) * 0.015,
      )
      n.g.scale.setScalar(1 + n.hover * 0.04)
      n.tile.emissiveIntensity = 0.05 + n.hover * 0.3
    }
    if (a.s < 21.8 || a.s > 30.25) {
      labels.reset()
    } else if (d >= 0) {
      labels.show(d, hovered === d)
    } else {
      labels.show(-1)
    }
  })
  chapter.onHide = () => {
    panels.forEach((e) => e.media.video && e.media.video.pause())
    lastCheck = -1 / 0
    labels.reset()
    if (hovered >= 0) {
      hovered = -1
      document.body.classList.remove('hovering')
    }
  }
  return chapter
}
export { buildWork }

