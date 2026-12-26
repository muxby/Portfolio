import { chapters, projects } from './content.js'
import { clamp, lerp, smoothstep, damp } from './scene/math.js'

// Chapter numbers assigned to the camera keys. Fractional stops let light,
// sound and text dissolve at different speeds between the six environments.
const sceneKeys = [
  0,0,0,0, .2,.4,.7,.95, 1,1,1, 1.25,1.55,1.85, 2,2,2,2, 2.2,2.55,2.8,
  3,3,3,3,3,3,3,3,3,3,3,3,3,3, 3.2,3.28,3.36,3.46,3.62,
  4,4.1,4.2,4.3,4.4,4.6,4.85, 5,5.1,5.25,5.45,5.75, 6,6,6,
]
export const lastShot = sceneKeys.length - 1
const flash = { 21: .08, 31: .06, 44: .25, 45: .5, 46: .2 }
const seams = []
for (let i = 1; i <= lastShot; i++) {
  const a = sceneKeys[i - 1], b = sceneKeys[i]
  if (Math.round(a) !== Math.round(b)) seams.push(i - 1 + (Math.floor(b) + .5 - a) / (b - a))
}

export const destinations = new Map([
  ['#start', 0],
  ...[...chapters, ...projects].map(({id, at}) => ['#' + id, at]),
  ['#finale', 52.7],
  ['#footer', lastShot],
])

export function sampleTimeline(shot) {
  const index = Math.min(lastShot - 1, Math.floor(shot))
  const fraction = shot - index
  const sceneF = lerp(sceneKeys[index], sceneKeys[index + 1], fraction)
  const rounded = Math.round(sceneF)
  const chapter = chapters[rounded]
  const intro = 1 - smoothstep(.05, .7, shot)
  const finale = smoothstep(51.9,52.5,shot) * (1 - smoothstep(53.4,53.85,shot))
  const active = chapter && Math.abs(sceneF - rounded) < .34 && intro < .5 && finale < .3 ? rounded : -1
  const local = chapter ? clamp((shot - chapter.range[0]) / (chapter.range[1] - chapter.range[0]), 0, 1) : 0
  const phase = (start, end) => clamp((shot - start) / (end - start), 0, 1)
  return {
    shot, sceneF, intro, finale, active, local,
    count: intro > .5 ? 0 : Math.min(rounded + 1, chapters.length),
    flash: lerp(flash[index] || 0, flash[index + 1] || 0, fraction),
    seam: Math.exp(-((Math.min(...seams.map(point => Math.abs(shot - point))) / .3) ** 2)),
    crack: phase(29.5,30.8),
    shatter: phase(30.7,31.6),
    awake: phase(31.1,32.5),
    lead: phase(31.8,32.95),
    fly: phase(34,35)
  }
}

// The document scroll is authoritative. No wheel/touch interception is
// required, including during a jump or after the height of the viewport changes.
export class Input {
  target = { x: 0, y: 0 }
  ndc = { x: 0, y: 0 }
  fast = { x: 0, y: 0 }
  px = { x: innerWidth / 2, y: innerHeight / 2 }
  coarse = matchMedia('(pointer: coarse)').matches
  reduced = matchMedia('(prefers-reduced-motion: reduce)')
  moved = false
  energy = 0
  energyS = 0
  clickPulse = 0
  down = false
  lastMove = 0
  scroll = 0
  scrollTarget = 0
  scrollVel = 0
  footer = 0
  footerS = 0
  jumping = false

  constructor({ embedded = false, signal } = {}) {
    this.track = document.getElementById('scroll')
    this.contact = document.getElementById('footer')
    const passive = { passive: true, signal }
    const pointer = ({ clientX, clientY, isPrimary }) => {
      if (!isPrimary) return
      const x = (clientX / innerWidth) * 2 - 1
      const y = -(clientY / innerHeight) * 2 + 1
      const motion = Math.hypot(x - this.target.x, y - this.target.y)
      this.energy = Math.min(1, this.energy + motion * 2.2)
      this.target.x = x
      this.target.y = y
      this.px.x = clientX
      this.px.y = clientY
      this.moved = true
      this.lastMove = performance.now()
    }
    addEventListener('pointermove', pointer, passive)
    addEventListener('pointerdown', event => {
      this.down = true
      this.clickPulse = 1
      pointer(event)
    }, passive)
    for (const type of ['blur','pointercancel','pointerup']) {
      addEventListener(type, () => { this.down = false }, passive)
    }
    if (embedded) return
    addEventListener('scroll', () => this.read(), passive)
    addEventListener('resize', () => this.resize(), passive)
    this.resize()
    this.snap()
  }

  resize() {
    this.max = Math.max(1, this.track.offsetHeight - innerHeight)
    this.footerHeight = Math.max(1, this.contact.offsetHeight)
    this.read()
  }

  read() {
    this.scrollTarget = clamp(scrollY / this.max, 0, 1)
    this.footer = clamp((scrollY - this.max) / this.footerHeight, 0, 1)
  }

  snap() {
    this.scroll = this.scrollTarget
    this.footerS = this.footer
    this.scrollVel = 0
    this.jumping = false
  }

  jump(hash, immediate = false) {
    const position = destinations.get(hash)
    if (position == null) return
    const top = hash === '#footer' ? this.max + this.footerHeight : position / lastShot * this.max
    this.jumping = !immediate && !this.reduced.matches
    scrollTo({ top, behavior: this.jumping ? 'smooth' : 'instant' })
    this.read()
    if (!this.jumping) this.snap()
  }

  update(dt, now) {
    if (this.coarse && now - this.lastMove > 2500) {
      const decay = Math.max(0, 1 - dt * 1.5)
      this.target.x *= decay
      this.target.y *= decay
    }
    for (const axis of ['x', 'y']) {
      this.ndc[axis] = damp(this.ndc[axis], this.target[axis], 3.2, dt)
      this.fast[axis] = damp(this.fast[axis], this.target[axis], 14, dt)
    }
    this.energy = damp(this.energy, 0, 1.6, dt)
    this.energyS = damp(this.energyS, this.energy, 5, dt)
    this.clickPulse = damp(this.clickPulse, 0, 3.5, dt)
    if (this.reduced.matches) {
      this.snap()
      return
    }
    const before = this.scroll
    this.scroll = damp(before, this.scrollTarget, this.jumping ? 7 : 3.45, dt)
    if (Math.abs(this.scroll - this.scrollTarget) < .00001) this.scroll = this.scrollTarget
    this.scrollVel = (this.scroll - before) / Math.max(dt, .0001)
    this.footerS = damp(this.footerS, this.footer, 2.6, dt)
  }
}
