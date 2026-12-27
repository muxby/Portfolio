import {
  BufferGeometry,
  Float32BufferAttribute,
  ShaderMaterial,
  CanvasTexture,
  OrthographicCamera,
  Mesh,
  Scene,
  HalfFloatType,
  RGBAFormat,
  LinearFilter,
  ClampToEdgeWrapping,
  WebGLRenderTarget,
  DepthTexture,
  Matrix4,
  Vector3,
  Vector4,
  Vector2,
  Color,
} from 'three'
import {
  passVertex,
  occlusionFragment,
  blurOcclusionFragment,
  focusFragment,
  bokehFragment,
  downsampleFragment,
  upsampleFragment,
  streakFragment,
  vapourFragment,
  blurFragment,
  liquidFragment,
  compositeFragment,
} from './passes.js'
import { randomStream } from './math.js'
import { fogUniforms } from './uniforms.js'
function fullscreenTriangle() {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  geometry.setAttribute('uv', new Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
  return geometry
}
function passMaterial(fragmentShader, uniforms, options = {}) {
  return new ShaderMaterial({
    vertexShader: passVertex,
    fragmentShader: fragmentShader,
    uniforms: uniforms,
    depthTest: false,
    depthWrite: false,
    ...options,
  })
}
function lensTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, 512, 512)
  const random = randomStream(42)
  for (let e = 0; e < 90; e++) {
    const e = random() * 512
    const r = random() * 512
    const i = 6 + random() * random() * 70
    const a = ctx.createRadialGradient(e, r, 0, e, r, i)
    const o = 0.04 + random() * 0.14
    a.addColorStop(0, `rgba(255,255,255,${o})`)
    a.addColorStop(0.7, `rgba(255,255,255,${o * 0.6})`)
    a.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = a
    ctx.beginPath()
    ctx.arc(e, r, i, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 0.5
  for (let e = 0; e < 700; e++) {
    ctx.fillStyle = `rgba(255,255,255,${0.2 + random() * 0.6})`
    ctx.beginPath()
    ctx.arc(random() * 512, random() * 512, 0.4 + random() * 1.6, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 0.08
  ctx.strokeStyle = '#fff'
  for (let e = 0; e < 14; e++) {
    ctx.lineWidth = 4 + random() * 18
    ctx.beginPath()
    const e = random() * 512
    const r = random() * 512
    ctx.moveTo(e, r)
    ctx.bezierCurveTo(
      e + random() * 200 - 100,
      r + random() * 200 - 100,
      e + random() * 200 - 100,
      r + random() * 200 - 100,
      e + random() * 300 - 150,
      r + random() * 300 - 150,
    )
    ctx.stroke()
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = ''
  return texture
}
const PostProcessing = class {
  constructor(
    e,
    {
      bloomLevels: t = 6,
      samples: n = 4,
      vapourScale: r = 0.5,
      vapourSteps: i = 6,
      liquidRes: a = 256,
      ao: o = true,
      aoSamples: c = 12,
    } = {},
  ) {
    this.renderer = e
    this.aoOn = o
    this.vapourScale = r
    this.liquidRes = a
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.quad = new Mesh(fullscreenTriangle(), null)
    this.quad.frustumCulled = false
    this.scene = new Scene()
    this.scene.add(this.quad)
    const l = {
      type: HalfFloatType,
      format: RGBAFormat,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      wrapS: ClampToEdgeWrapping,
      wrapT: ClampToEdgeWrapping,
    }
    this.rtScene = new WebGLRenderTarget(4, 4, {
      ...l,
      depthBuffer: true,
      samples: n,
    })
    this.rtScene.depthTexture = new DepthTexture(4, 4)
    this.rtCoc = new WebGLRenderTarget(4, 4, l)
    this.rtDof = new WebGLRenderTarget(4, 4, l)
    this.bloom = Array.from(
      {
        length: t,
      },
      () => new WebGLRenderTarget(4, 4, l),
    )
    this.streakA = new WebGLRenderTarget(4, 4, l)
    this.streakB = new WebGLRenderTarget(4, 4, l)
    this.rtVapour = new WebGLRenderTarget(4, 4, l)
    this.rtVapourB = new WebGLRenderTarget(4, 4, l)
    this.liqA = new WebGLRenderTarget(4, 4, l)
    this.liqB = new WebGLRenderTarget(4, 4, l)
    this.rtAO = new WebGLRenderTarget(4, 4, l)
    this.rtAOB = new WebGLRenderTarget(4, 4, l)
    const u = {
      uInvProj: {
        value: new Matrix4(),
      },
      uCamWorld: {
        value: new Matrix4(),
      },
      uCamPos: {
        value: new Vector3(),
      },
    }
    const d = {
      uEgg: {
        value: new Vector3(),
      },
      uWaveR: {
        value: new Vector4(),
      },
      uWaveA: {
        value: new Vector4(),
      },
      uAura: {
        value: 0,
      },
    }
    this.worldU = u
    this.auraU = d
    const f = {
      value: 0,
    }
    this.timeU = f
    this.aoMat = passMaterial(
      occlusionFragment,
      {
        tDepth: {
          value: this.rtScene.depthTexture,
        },
        uInvProj: {
          value: new Matrix4(),
        },
        uTexel: {
          value: new Vector2(),
        },
        uPixel: {
          value: new Vector2(),
        },
        uRadius: {
          value: 0.8,
        },
        uProjScale: {
          value: 500,
        },
        uIntensity: {
          value: 1,
        },
      },
      {
        defines: {
          AO_N: c,
        },
      },
    )
    this.aoBlurMat = passMaterial(blurOcclusionFragment, {
      tSrc: {
        value: null,
      },
      uDir: {
        value: new Vector2(),
      },
    })
    const p = {
      tAO: {
        value: this.rtAO.texture,
      },
      uAO: {
        value: 0,
      },
    }
    this.aoU = p
    this.cocMat = passMaterial(focusFragment, {
      ...p,
      tColor: {
        value: this.rtScene.texture,
      },
      tDepth: {
        value: this.rtScene.depthTexture,
      },
      uTexel: {
        value: new Vector2(),
      },
      uNear: {
        value: 0.1,
      },
      uFar: {
        value: 1e3,
      },
      uFocus: {
        value: 10,
      },
      uAperture: {
        value: 6,
      },
      uFarMax: {
        value: 6,
      },
      uNearMax: {
        value: 10,
      },
    })
    this.bokehMat = passMaterial(bokehFragment, {
      tCoc: {
        value: this.rtCoc.texture,
      },
      uTexel: {
        value: new Vector2(),
      },
      uMaxR: {
        value: 10,
      },
    })
    this.downMat = passMaterial(downsampleFragment, {
      tSrc: {
        value: null,
      },
      uTexel: {
        value: new Vector2(),
      },
      uThreshold: {
        value: 1,
      },
      uKnee: {
        value: 0.5,
      },
      uPrefilter: {
        value: 0,
      },
    })
    this.upMat = passMaterial(
      upsampleFragment,
      {
        tSrc: {
          value: null,
        },
        uTexel: {
          value: new Vector2(),
        },
        uRadius: {
          value: 1,
        },
        uWeight: {
          value: 1,
        },
      },
      {
        blending: 2,
        transparent: true,
      },
    )
    this.streakMat = passMaterial(streakFragment, {
      tSrc: {
        value: null,
      },
      uTexel: {
        value: new Vector2(),
      },
      uStep: {
        value: 1,
      },
      uThresh: {
        value: 0,
      },
    })
    this.vapourMat = passMaterial(
      vapourFragment,
      {
        tNoise: fogUniforms.tNoise,
        ...u,
        ...d,
        tDepth: {
          value: this.rtScene.depthTexture,
        },
        uTime: f,
        uAmt: {
          value: 0,
        },
        uScale: {
          value: 0.3,
        },
        uRange: {
          value: 30,
        },
        uAmb: {
          value: new Color(),
        },
        uLPos: {
          value: Array.from(
            {
              length: 7,
            },
            () => new Vector3(),
          ),
        },
        uLCol: {
          value: Array.from(
            {
              length: 7,
            },
            () => new Vector4(),
          ),
        },
      },
      {
        defines: {
          STEPS: i,
        },
      },
    )
    this.blurMat = passMaterial(blurFragment, {
      tSrc: {
        value: null,
      },
      uTexel: {
        value: new Vector2(),
      },
      uStep: {
        value: 1,
      },
    })
    this.liquidMat = passMaterial(liquidFragment, {
      tPrev: {
        value: null,
      },
      uTexel: {
        value: new Vector2(),
      },
      uA: {
        value: new Vector2(),
      },
      uB: {
        value: new Vector2(),
      },
      uSplat: {
        value: 0,
      },
      uRadius: {
        value: 0.02,
      },
      uAspect: {
        value: 1,
      },
      uDamp: {
        value: 0.985,
      },
      uVisc: {
        value: 0.1,
      },
    })
    this.liq = {
      acc: 0,
      x: 0.5,
      y: 0.5,
      has: false,
      still: 1e3,
      cur: this.liqA,
      other: this.liqB,
      live: false,
    }
    this.compMat = passMaterial(compositeFragment, {
      tNoise: fogUniforms.tNoise,
      tSharp: {
        value: this.rtScene.texture,
      },
      tDof: {
        value: this.rtDof.texture,
      },
      tBloom: {
        value: this.bloom[0].texture,
      },
      tStreak: {
        value: this.streakB.texture,
      },
      tDirt: {
        value: lensTexture(),
      },
      uRes: {
        value: new Vector2(1, 1),
      },
      uTime: {
        value: 0,
      },
      uLens: {
        value: 0.05,
      },
      uCA: {
        value: 0.003,
      },
      uFbm: {
        value: 0.001,
      },
      uSpeed: {
        value: 0,
      },
      uBloom: {
        value: 0.8,
      },
      uStreak: {
        value: 0.3,
      },
      uDirt: {
        value: 0.5,
      },
      uExposure: {
        value: 1,
      },
      uContrast: {
        value: 1,
      },
      uSaturation: {
        value: 1,
      },
      uVignette: {
        value: 0.5,
      },
      uGrain: {
        value: 0.06,
      },
      uFlashAmt: {
        value: 0,
      },
      uLetterbox: {
        value: 0,
      },
      uLift: {
        value: new Vector3(0, 0, 0),
      },
      uGain: {
        value: new Vector3(1, 1, 1),
      },
      uTint: {
        value: new Vector3(1, 1, 1),
      },
      uFlashColor: {
        value: new Color(1, 1, 1),
      },
      uStreakTint: {
        value: new Color(1, 0.3, 0.2),
      },
      uCursorUv: {
        value: new Vector2(0.5, 0.5),
      },
      uCursorAmt: {
        value: 0,
      },
      ...u,
      ...d,
      tDepth: {
        value: this.rtScene.depthTexture,
      },
      tVapour: {
        value: this.rtVapour.texture,
      },
      tLiquid: {
        value: this.liqA.texture,
      },
      uLiquidTexel: {
        value: new Vector2(),
      },
      uVapour: {
        value: 0,
      },
      uLiquid: {
        value: 0,
      },
      uBreath: {
        value: 0,
      },
      ...p,
    })
    this.compMat.uniforms.uTime = f
    this.width = 4
    this.height = 4
  }
  setSize(e, t) {
    this.width = e
    this.height = t
    this.rtScene.setSize(e, t)
    const n = Math.max(1, Math.ceil(e / 2))
    const r = Math.max(1, Math.ceil(t / 2))
    this.rtAO.setSize(n, r)
    this.rtAOB.setSize(n, r)
    this.aoMat.uniforms.uTexel.value.set(1 / n, 1 / r)
    this.aoMat.uniforms.uPixel.value.set(1 / e, 1 / t)
    this.rtCoc.setSize(n, r)
    this.rtDof.setSize(n, r)
    let i = n
    let a = r
    for (let e of this.bloom) {
      i = Math.max(1, Math.ceil(i / 2))
      a = Math.max(1, Math.ceil(a / 2))
      e.setSize(i, a)
    }
    const o = this.bloom[1] || this.bloom[0]
    this.streakA.setSize(o.width, o.height)
    this.streakB.setSize(o.width, o.height)
    const s = Math.max(1, Math.round(e * this.vapourScale))
    const c = Math.max(1, Math.round(t * this.vapourScale))
    this.rtVapour.setSize(s, c)
    this.rtVapourB.setSize(s, c)
    this.blurMat.uniforms.uTexel.value.set(1 / s, 1 / c)
    const l = e / t
    const u = this.liquidRes
    const d = Math.max(8, Math.round(l >= 1 ? u : u * l))
    const f = Math.max(8, Math.round(l >= 1 ? u / l : u))
    if (d !== this.liqA.width || f !== this.liqA.height) {
      this.liqA.setSize(d, f)
      this.liqB.setSize(d, f)
      this.liq.live = false
      this.liq.still = 1e3
      this.clearLiquid()
    }
    this.liquidMat.uniforms.uTexel.value.set(1 / d, 1 / f)
    this.liquidMat.uniforms.uAspect.value = l
    this.compMat.uniforms.uLiquidTexel.value.set(1 / d, 1 / f)
    this.compMat.uniforms.uRes.value.set(e, t)
  }
  compile() {
    const e = this.renderer
    const t = []
    const n = [
      [this.cocMat, this.rtCoc],
      [this.bokehMat, this.rtDof],
      [this.downMat, this.bloom[0]],
      [this.streakMat, this.streakA],
      [this.upMat, this.bloom[0]],
      [this.vapourMat, this.rtVapour],
      [this.blurMat, this.rtVapourB],
      [this.liquidMat, this.liqA],
      [this.aoMat, this.rtAO],
      [this.aoBlurMat, this.rtAOB],
      [this.compMat, null],
    ]
    for (let [r, i] of n) {
      this.quad.material = r
      e.setRenderTarget(i)
      t.push(e.compileAsync(this.quad, this.camera, this.scene))
    }
    e.setRenderTarget(null)
    return Promise.all(t)
  }
  clearLiquid() {
    const e = this.renderer
    const t = e.getRenderTarget()
    e.setClearColor(0, 0)
    for (let t of [this.liqA, this.liqB]) {
      e.setRenderTarget(t)
      e.clear(true, false, false)
    }
    e.setRenderTarget(t)
  }
  stepLiquid(e) {
    const t = this.liq
    const n = this.liquidMat.uniforms
    const r = n.uAspect.value
    const i = e.pointer.x
    const a = e.pointer.y
    let o = t.x
    let s = t.y
    const c = Math.hypot((i - o) * r, a - s)
    if (!t.has || c > 0.35 || !e.pointerLive) {
      o = i
      s = a
      t.has = e.pointerLive
    }
    const l = Math.hypot((i - o) * r, a - s) > 1e-4
    t.still = l ? 0 : t.still + e.dt
    if (t.still > 6) {
      t.live &&= (this.clearLiquid(), false)
      t.x = i
      t.y = a
      t.acc = 0
      return false
    }
    t.live = true
    t.acc = Math.min(t.acc + e.dt, 4 / 60)
    const u = Math.floor(t.acc * 60 + 1e-6)
    t.acc -= u / 60
    n.uDamp.value = e.liquidDamp
    n.uVisc.value = e.liquidVisc
    n.uRadius.value = e.liquidRadius
    for (let c = 0; c < u; c++) {
      const d = c / u
      const f = (c + 1) / u
      n.uA.value.set(o + (i - o) * d, s + (a - s) * d)
      n.uB.value.set(o + (i - o) * f, s + (a - s) * f)
      const p = Math.hypot((i - o) * r, a - s) / u
      n.uSplat.value = l ? e.liquidSplat * Math.min(1, p * 30) : 0
      n.tPrev.value = t.cur.texture
      this.pass(this.liquidMat, t.other)
      const m = t.cur
      t.cur = t.other
      t.other = m
    }
    t.x = i
    t.y = a
    return true
  }
  pass(e, t) {
    this.quad.material = e
    this.renderer.setRenderTarget(t)
    this.renderer.render(this.scene, this.camera)
  }
  render(e, t, n) {
    const r = this.renderer
    r.autoClear = false
    r.setRenderTarget(this.rtScene)
    r.setClearColor(0, 1)
    r.clear(true, true, false)
    r.render(e, t)
    const i = this.worldU
    const a = this.auraU
    i.uInvProj.value.copy(t.projectionMatrixInverse)
    i.uCamWorld.value.copy(t.matrixWorld)
    i.uCamPos.value.setFromMatrixPosition(t.matrixWorld)
    a.uEgg.value.copy(n.egg)
    a.uWaveR.value.copy(n.waveR)
    a.uWaveA.value.copy(n.waveA)
    a.uAura.value = n.aura
    this.timeU.value = n.time
    const o = n.vapour > 0.001
    if (o) {
      const e = this.vapourMat.uniforms
      e.uAmt.value = n.vapour
      e.uScale.value = n.vapourScale
      e.uRange.value = n.vapourRange
      e.uAmb.value.copy(n.vapourAmb)
      for (let t = 0; t < 7; t++) {
        const r = n.vapourLights[t]
        const i = e.uLPos.value[t]
        const a = e.uLCol.value[t]
        if (!r || r.intensity <= 0) {
          a.set(0, 0, 0, 0)
          continue
        }
        i.copy(r.position)
        const o = r.intensity * n.vapourLight
        a.set(
          r.color.r * o,
          r.color.g * o,
          r.color.b * o,
          r.distance > 0 ? 1 / (r.distance * r.distance) : 0,
        )
      }
      this.pass(this.vapourMat, this.rtVapour)
      const t = this.blurMat.uniforms
      t.tSrc.value = this.rtVapour.texture
      t.uStep.value = 0.75
      this.pass(this.blurMat, this.rtVapourB)
      t.tSrc.value = this.rtVapourB.texture
      t.uStep.value = 1.6
      this.pass(this.blurMat, this.rtVapour)
    }
    const s = n.liquid > 0 && this.stepLiquid(n)
    const c = this.aoOn && n.ao > 0.001
    this.aoU.uAO.value = c ? n.ao : 0
    if (c) {
      const e = this.aoMat.uniforms
      e.uInvProj.value.copy(t.projectionMatrixInverse)
      e.uProjScale.value = this.height * t.projectionMatrix.elements[5] * 0.5
      e.uRadius.value = n.aoRadius
      e.uIntensity.value = n.aoIntensity
      this.pass(this.aoMat, this.rtAO)
      const r = this.aoBlurMat.uniforms
      r.tSrc.value = this.rtAO.texture
      r.uDir.value.set(1 / this.rtAO.width, 0)
      this.pass(this.aoBlurMat, this.rtAOB)
      r.tSrc.value = this.rtAOB.texture
      r.uDir.value.set(0, 1 / this.rtAO.height)
      this.pass(this.aoBlurMat, this.rtAO)
    }
    const l = this.cocMat.uniforms
    l.uTexel.value.set(1 / this.width, 1 / this.height)
    l.uNear.value = t.near
    l.uFar.value = t.far
    l.uFocus.value = n.focus
    l.uAperture.value = n.aperture
    l.uFarMax.value = n.farMax
    l.uNearMax.value = n.nearMax
    this.pass(this.cocMat, this.rtCoc)
    const u = this.bokehMat.uniforms
    u.uTexel.value.set(1 / this.rtCoc.width, 1 / this.rtCoc.height)
    u.uMaxR.value = n.maxRadius
    this.pass(this.bokehMat, this.rtDof)
    const d = this.downMat.uniforms
    let f = this.rtDof
    for (let e = 0; e < this.bloom.length; e++) {
      d.tSrc.value = f.texture
      d.uTexel.value.set(1 / f.width, 1 / f.height)
      d.uPrefilter.value = +(e === 0)
      d.uThreshold.value = n.threshold
      d.uKnee.value = n.knee
      this.pass(this.downMat, this.bloom[e])
      f = this.bloom[e]
    }
    const p = this.streakMat.uniforms
    if (n.streak > 0.001) {
      const e = this.bloom[1] || this.bloom[0]
      p.uTexel.value.set(1 / e.width, 1 / e.height)
      p.tSrc.value = e.texture
      p.uStep.value = 1
      p.uThresh.value = n.streakThreshold
      this.pass(this.streakMat, this.streakA)
      p.tSrc.value = this.streakA.texture
      p.uStep.value = 4
      p.uThresh.value = 0
      this.pass(this.streakMat, this.streakB)
      p.tSrc.value = this.streakB.texture
      p.uStep.value = 14
      this.pass(this.streakMat, this.streakA)
      p.tSrc.value = this.streakA.texture
      p.uStep.value = 40
      this.pass(this.streakMat, this.streakB)
    } else {
      r.setRenderTarget(this.streakB)
      r.clear(true, false, false)
    }
    const m = this.upMat.uniforms
    for (let e = this.bloom.length - 2; e >= 0; e--) {
      const t = this.bloom[e + 1]
      m.tSrc.value = t.texture
      m.uTexel.value.set(1 / t.width, 1 / t.height)
      m.uRadius.value = n.bloomRadius
      m.uWeight.value = 1
      this.pass(this.upMat, this.bloom[e])
    }
    const h = this.compMat.uniforms
    h.uTime.value = n.time
    h.uLens.value = n.lens
    h.uCA.value = n.ca
    h.uFbm.value = n.fbm
    h.uSpeed.value = n.speed
    h.uBloom.value = n.bloom / this.bloom.length
    h.uStreak.value = n.streak
    h.uStreakTint.value.copy(n.streakTint)
    h.uDirt.value = n.dirt / this.bloom.length
    h.uExposure.value = n.exposure / 0.6
    h.uContrast.value = n.contrast
    h.uSaturation.value = n.saturation
    h.uVignette.value = n.vignette
    h.uGrain.value = n.grain
    h.uFlashAmt.value = n.flash
    h.uFlashColor.value.copy(n.flashColor)
    h.uLetterbox.value = n.letterbox
    h.uLift.value.copy(n.lift)
    h.uGain.value.copy(n.gain)
    h.uTint.value.copy(n.tint)
    h.uCursorUv.value.copy(n.cursorUv)
    h.uCursorAmt.value = n.cursorAmt
    h.uVapour.value = +!!o
    h.uLiquid.value = s ? n.liquid : 0
    h.tLiquid.value = this.liq.cur.texture
    h.uBreath.value = n.breath
    this.pass(this.compMat, null)
  }
}
export { PostProcessing }
