import { Input, sampleTimeline, lastShot } from './timeline.js'
import { createSound } from './sound.js'
import { createGallery } from './ui/gallery.js'
import { createLabels, createTags } from './ui/labels.js'
import { createCursor, createInterface, setupEntry } from './ui/interface.js'
import { createFallback } from './fallback.js'

const options = new URLSearchParams(location.search)
const mode = options.get('renderer')
const stage = document.querySelector('#stage')
const canvas = document.querySelector('#gl')
const input = new Input()
const sound = createSound({ button: document.querySelector('#sound-btn') })
const gallery = createGallery(sound)
const labels = createLabels(gallery, sound)
const tags = createTags(sound)
const ui = createInterface({ input, gallery, sound })
const cursor = createCursor(input)
setupEntry(input, sound)
const shared = { input, gallery, labels, tags, sound, stage, mode }
const fallback = createFallback(shared)
let live,
  previous = performance.now(),
  pending = false

async function start() {
  if (
    pending ||
    live ||
    input.reduced.matches ||
    navigator.connection?.saveData ||
    ['video', 'still'].includes(mode)
  )
    return
  pending = true
  try {
    const context = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    })
    if (!context?.getExtension('EXT_color_buffer_float')) return
    const ext = context.getExtension('WEBGL_debug_renderer_info')
    const software = ext && /swiftshader|software|llvmpipe|softpipe|basic render/i.test(
      context.getParameter(ext.UNMASKED_RENDERER_WEBGL),
    )
    const { createRenderer } = await import('./scene/renderer.js')
    live = await createRenderer({ ...shared, canvas, context, quality: options.get('q') || (software ? 'low' : undefined) })
    fallback.pause()
    live.resize()
  } catch (error) {
    console.warn('Using recorded scenes', error)
  } finally {
    pending = false
  }
}
function stop() {
  const old = live
  live = null
  labels.reset()
  tags.hide()
  document.body.classList.remove('hovering')
  old?.dispose()
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  stop()
})
canvas.addEventListener('webglcontextrestored', start)
input.reduced.addEventListener('change', () => (input.reduced.matches ? stop() : start()))
addEventListener('resize', () => live?.resize())
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    fallback.pause()
    live?.pause()
  }
  previous = performance.now()
})
document.addEventListener('click', (e) => {
  if (gallery.isOpen || e.target.closest('a,button,dialog,#footer,#loader,#index')) return
  const index = (live || fallback).pick(e.clientX, e.clientY)
  if (index >= 0) gallery.open(index)
})
function tick(now) {
  const interval = Math.max(0.001, (now - previous) / 1000)
  previous = now
  const dt = Math.min(0.08, interval)
  input.update(dt, now)
  const state = sampleTimeline(input.scroll * lastShot)
  if (gallery.isOpen) {
    fallback.pause()
    live?.pause()
  } else {
    if (live) {
      try {
        if (input.reduced.matches || !live.draw(state, dt, interval) || (mode !== 'webgl' && live.overloaded))
          stop()
        else if (stage.dataset.view !== 'webgl') stage.dataset.view = 'webgl'
      } catch (error) {
        console.warn('Switching to recorded scenes', error)
        stop()
      }
    }
    if (!live) fallback.draw(state)
    ui.update(state)
  }
  cursor(dt)
  sound.update({
    ...state,
    scrollV: input.scrollVel,
    speed: live?.speed || 0,
    footer: input.footerS,
    modal: gallery.isOpen,
  })
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
start()
