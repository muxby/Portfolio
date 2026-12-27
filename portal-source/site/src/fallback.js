import { retryAsset, retryUrl } from '../../../src/components/meadow/assetRetry'
import { projects } from './content.js'
import { lastShot } from './timeline.js'

const ending = lastShot * 32

// Project the 3D panel corners from the recording through CSS object-fit:cover.
function inside(points, x, y) {
  let hit = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i],
      [c, d] = points[j]
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit
  }
  return hit
}

export function createFallback({ input, labels, tags, stage, mode, body = document.body }) {
  const idle = stage.querySelector('#idle')
  const video = stage.querySelector('#sequence')
  const still = new Image()
  still.alt = ''
  idle.before(still)
  const card = new Image()
  card.className = 'project-preview'
  card.hidden = true
  idle.before(card)
  let base,
    map,
    polygons = [],
    lastKey,
    lastFrame = -1,
    playing = false
  // Ignore failures from superseded frames when the visitor scrolls fast.
  for (const element of [still, card, idle, video]) {
    element.addEventListener('error', () => {
      const src = element.getAttribute('src')
      if (!src) return
      const attempt = Number(new URL(src, location.href).searchParams.get('retry')) + 1
      if (attempt > 2) return
      setTimeout(() => {
        if (!element.isConnected || element.getAttribute('src') !== src) return
        element.src = retryUrl(src.split('?')[0], attempt)
        if (element === video) lastFrame = -1
        if (element === idle && playing) idle.play().catch(() => {})
      }, 350 * attempt)
    })
  }
  const phone = matchMedia('(max-aspect-ratio: 899/1000)')
  function pick(x, y) {
    if (stage.dataset.view === 'project') {
      const rect = card.getBoundingClientRect()
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
        ? Number(card.dataset.project) : -1
    }
    return polygons.findIndex((p) => p && inside(p, x, y))
  }
  function pause() {
    idle.pause()
    playing = false
  }
  function change(path) {
    base = path
    map = null
    lastKey = undefined
    lastFrame = -1
    pause()
    for (const el of [idle, video]) {
      el.removeAttribute('src')
      el.load()
    }
    still.hidden = true
    retryAsset(async attempt => {
      const response = await fetch(retryUrl(path + '-map.json', attempt))
      if (!response.ok) throw new Error('Frame map status ' + response.status)
      return response.json()
    }).then(data => {
      if (base === path) map = data
    }).catch(error => console.warn('Using the nearest still frame', error))
  }
  function draw({ shot }) {
    const path = phone.matches ? '/portal/scene/phone' : '/portal/scene/wide'
    if (path !== base) change(path)
    // The old recording contains unrelated projects. Use the live gallery's
    // poster art even when WebGL is unavailable or motion is disabled.
    if (shot >= 21.8 && shot < 30.35) {
      if (playing) pause()
      const index = projects.findIndex((project, i) =>
        i === projects.length - 1 || shot < (project.at + projects[i+1].at) / 2)
      const { cover } = projects[index]
      if (card.dataset.project !== String(index)) {
        card.src = cover.poster || cover.src
        card.alt = cover.alt
        card.dataset.project = String(index)
      }
      card.hidden = false
      still.hidden = true
      stage.dataset.view = 'project'
      tags.place([])
      labels.show(index)
      return
    }
    card.hidden = true
    const animate = mode === 'video' && !input.reduced.matches && !navigator.connection?.saveData
    const frame = Math.round(shot * 32)
    let current = frame,
      view = 'still'
    if (frame === 0 && animate) {
      if (!playing) {
        playing = true
        if (!idle.src) idle.src = base + '-idle.mp4'
        idle.play().catch(() => {})
      }
      if (idle.readyState >= 2) view = 'loop'
    } else {
      if (playing) pause()
      // The recorded track predates the Blender portrait. Use the new
      // camera render for the last frame in both fallback modes.
      if (animate && frame < ending) {
        if (!video.src) {
          video.preload = 'auto'
          video.src = base + '-story.mp4'
        }
        if (video.readyState >= 1 && !video.seeking && lastFrame !== frame) {
          video.currentTime = (frame + 0.1) / 32
          lastFrame = frame
        }
        if (lastFrame >= 0 && !video.error && (video.readyState >= 2 || stage.dataset.view === 'story'))
          view = 'story'
      }
    }
    if (view === 'still' && frame) {
      const key =
        map?.keys.reduce((a, b) => (Math.abs(a - frame) < Math.abs(b - frame) ? a : b)) ??
        Math.round(shot) * 32
      if (key !== lastKey) {
        lastKey = key
        still.src = key === ending ? base + '-finale.webp' : base + '/' + key + '.webp'
      }
      still.hidden = false
      current = key
    } else {
      still.hidden = true
      if (view === 'story' && frame > ending - 32 && lastKey !== ending) {
        lastKey = ending
        still.src = base + '-finale.webp'
      }
    }
    if (stage.dataset.view !== view) stage.dataset.view = view
    const [points, zones] = map?.data[current] || []
    const ratio = phone.matches ? 720 / 1400 : 1440 / 900
    const w = Math.max(innerWidth, innerHeight * ratio),
      h = w / ratio
    const project = (p) => p && [(p[0] - 0.5) * w + innerWidth / 2, (p[1] - 0.5) * h + innerHeight / 2]
    tags.place(points?.map(project))
    polygons = zones?.map((p) => p?.map(project)) || []
    const hover = input.moved && !input.coarse ? pick(input.px.x, input.px.y) : -1
    body.classList.toggle('hovering', hover >= 0)
    if (shot < 21.8 || shot > 30.35) labels.reset()
    else labels.show(hover >= 0 ? hover : projects.findIndex((p) => Math.abs(p.at - shot) < 0.68), hover >= 0)
  }
  return { draw, pick, pause }
}

