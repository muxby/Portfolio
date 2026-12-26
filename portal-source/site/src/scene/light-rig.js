import { PointLight, DirectionalLight, HemisphereLight, Color } from 'three'
import { sharedUniforms, fogUniforms } from './uniforms.js'
const LightRig = class {
  constructor(e, { shadowSize: t = 2048 } = {}) {
    this.points = []
    for (let t = 0; t < 6; t++) {
      const t = new PointLight(16777215, 0, 40, 2)
      e.add(t)
      this.points.push(t)
    }
    this.key = new DirectionalLight(16777215, 0)
    this.key.castShadow = true
    this.key.shadow.mapSize.set(t, t)
    this.key.shadow.bias = -4e-4
    this.key.shadow.normalBias = 0.03
    this.key.shadow.radius = 3
    e.add(this.key, this.key.target)
    this.hemi = new HemisphereLight(16777215, 0, 0.3)
    e.add(this.hemi)
    this.keyOwner = -1
    this._c = new Color()
  }
  assign(e, t, n) {
    for (let r = 0; r < 3; r++) {
      const i = this.points[t + r]
      const a = e && e[r]
      if (!a || n <= 1e-4) {
        i.intensity = 0
        continue
      }
      i.position.copy(a.pos)
      i.color.copy(a.color)
      i.intensity = a.intensity * n * (a.flicker ? a.flicker() : 1)
      i.distance = a.distance ?? 50
      i.decay = a.decay ?? 2
    }
  }
  update(e, t, n) {
    const r = t.length
    const i = Math.max(0, Math.min(r - 1, Math.floor(e)))
    const a = Math.min(r - 1, i + 1)
    const o = Math.min(1, Math.max(0, e - i))
    const s = i === a ? 1 : 1 - o
    const c = i === a ? 0 : o
    const l = t[i]
    const u = t[a]
    this.assign(l.lights, 0, s)
    this.assign(u.lights, 3, c)
    const d = o < 0.5 ? l : u
    const f = i === a ? 1 : o < 0.5 ? 1 - 2 * o : 2 * o - 1
    const p = d.key
    if (p) {
      this.key.position.copy(p.pos)
      this.key.target.position.copy(p.target)
      this.key.color.copy(p.color)
      this.key.intensity = p.intensity * f ** 0.6
      sharedUniforms.uKeyShade.value = (p.shade ?? 0.7) * f ** 0.6
      if (this.keyOwner !== d.index) {
        const e = this.key.shadow.camera
        e.left = -p.box
        e.right = p.box
        e.top = p.box
        e.bottom = -p.box
        e.near = 0.5
        e.far = p.far ?? 200
        e.updateProjectionMatrix()
        this.keyOwner = d.index
      }
    } else {
      this.key.intensity = 0
      sharedUniforms.uKeyShade.value = 0
    }
    this.key.target.updateMatrixWorld()
    const m = l.glow
    const h = u.glow
    if (m) {
      fogUniforms.uGlowPos.value.copy(m.pos)
      fogUniforms.uGlowColor.value
        .copy(m.color)
        .multiplyScalar(s * n.glowMul * (m.pulse ? m.pulse() : 1))
    } else {
      fogUniforms.uGlowColor.value.setRGB(0, 0, 0)
    }
    if (h && c > 0) {
      fogUniforms.uGlowPos2.value.copy(h.pos)
      fogUniforms.uGlowColor2.value
        .copy(h.color)
        .multiplyScalar(c * n.glowMul * (h.pulse ? h.pulse() : 1))
    } else {
      fogUniforms.uGlowColor2.value.setRGB(0, 0, 0)
    }
    this.hemi.color.copy(n.hemiSky)
    this.hemi.groundColor.copy(n.hemiGround)
    this.hemi.intensity = n.hemi
  }
}
export { LightRig }
