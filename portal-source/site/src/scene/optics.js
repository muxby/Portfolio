import { Color, Vector2, Vector3, Vector4 } from 'three'
import { clamp, smoothstep } from './math.js'

// All positions for the expanding wave are in world units. The vapour and
// composition passes share the same wave fronts and the same animated light.
export class Optics {
  constructor(rig, quality) {
    this.light = {
      position:new Vector3(),
      color:new Color('#ff6a24'),
      intensity:0,
      distance:16,
    }
    this.params = {
      maxRadius:quality.dofR,
      vapourAmb:new Color(),
      vapourLight:.011,
      vapourLights:[...rig.points, this.light],
      liquidSplat:.12, liquidRadius:.032, liquidDamp:.991, liquidVisc:.12,
      pointer:new Vector2(.5,.5),
      breath:.024,
      ao:.85, aoRadius:.7, aoIntensity:.9,
      flashColor:new Color(), cursorUv:new Vector2(.5,.5),
      egg:new Vector3(),
      waveR:new Vector4(), waveA:new Vector4(),
    }
    this.waveTimes = []
    this.beats = [null,null]
    this.radii = new Float32Array(4)
    this.strengths = new Float32Array(4)
    this.lastBeat = -1
  }

  updatePulse(hero, state, time, sound) {
    const params = this.params
    const visible = hero.group.visible && hero.egg.group.visible
    const focus = visible ? clamp(1 - Math.abs(state.sceneF - 3)*1.8,0,1) * (1-smoothstep(.15,.7,state.shatter)) : 0
    const intensity = smoothstep(27,29.5,state.shot)
    const lifetime = 3.4
    for (let i=0; i<2; i++) {
      const pulse = Math.floor((hero.state.beatPhase - (i ? .55 : 0) - Math.PI/2) / (Math.PI*2))
      if (this.beats[i] !== null && pulse !== this.beats[i] && focus > .01) {
        this.waveTimes.push({at:time, amplitude:i ? .55 : 1})
        if (this.waveTimes.length>4) this.waveTimes.shift()
        const level = focus*intensity*(1-.75*state.crack)
        if (i === 0 && level > .03 && time-this.lastBeat > .5) {
          this.lastBeat = time
          sound.sfx('aura', level)
        }
      }
      this.beats[i] = pulse
    }
    while (this.waveTimes.length && time-this.waveTimes[0].at > lifetime) this.waveTimes.shift()
    for (let i=0; i<4; i++) {
      const wave = this.waveTimes[i]
      const age = wave ? time-wave.at : 0
      this.radii[i] = wave ? hero.eggFit.r*1.04 + 7.5*age**.85 : 0
      this.strengths[i] = wave ? wave.amplitude*Math.min(1,age*8)*(1-age/lifetime)**1.6 : 0
    }
    params.waveR.fromArray(this.radii)
    params.waveA.fromArray(this.strengths)
    params.aura = focus*(.6+.3*intensity+.5*state.crack)
    if (visible) hero.egg.group.getWorldPosition(params.egg)
    this.light.position.copy(params.egg)
    this.light.intensity = focus*60*(.7+.6*hero.state.beat)
  }

  update({state, cameraState, input, focus, time, dt, speed, look}) {
    const { seam, flash, fly } = state
    const p = this.params
    // Keep the lens in focus during the fast flight at the end of the story.
    p.aperture = look.aperture * (1-smoothstep(0,.6,fly))
    p.focus = focus
    p.farMax = look.farMax
    p.nearMax = look.nearMax
    p.threshold = look.threshold
    p.knee = look.knee
    // Hold highlight detail as the camera approaches the glowing shell.
    const shell = smoothstep(29.5,30.4,state.shot) * (1-smoothstep(31.25,31.75,state.shot))
    p.bloom = look.bloom * (1-.65*shell)
    p.bloomRadius = look.bloomRadius
    p.streak = look.streak
    p.streakThreshold = look.streakThreshold
    p.streakTint = look.streakTint
    p.dirt = look.dirt
    p.lens = -.45*seam
    p.fbm = look.fbm + .075*seam
    p.ca = .0042 + flash*.004 + seam*.018
    p.speed = smoothstep(8,70,speed)*.012
    p.exposure = look.exposure * (1-.35*shell)
    p.contrast = look.contrast
    p.saturation = look.saturation
    p.vignette = look.vignette
    p.grain = look.grain
    p.flash = flash + smoothstep(0,1,input.footerS)*.08
    p.flashColor.copy(cameraState.flashColor).multiplyScalar(2.2)
    p.letterbox = cameraState.letterbox
    p.lift = look.lift
    p.gain = look.gain
    p.tint = look.tint
    p.cursorUv.set(input.fast.x*.5+.5,input.fast.y*.5+.5)
    p.cursorAmt = .35+input.energy*1.2
    p.time = time
    p.dt = dt
    p.vapour = look.vapour
    p.vapourScale = look.vapourScale
    p.vapourRange = look.vapourRange
    p.vapourAmb.copy(look.hemiSky).multiplyScalar(look.vapourAmb)
    p.pointer.set(input.px.x/innerWidth,1-input.px.y/innerHeight)
    p.pointerLive = input.moved
    p.liquid = input.coarse ? .22 : .42
  }
}
