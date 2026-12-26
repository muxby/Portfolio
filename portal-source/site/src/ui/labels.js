import { projects, disciplines } from '../content.js'
import { clamp } from '../scene/math.js'

export const pad = (n) => String(n).padStart(2, '0')

export function createLabels(gallery, sound, scope = document, body = document.body) {
  const root = scope.getElementById('work-labels')
  let active = -1
  let visited = false

  const items = projects.map((project, i) => {
    const button = document.createElement('button')
    button.className = 'wl'
    button.style.setProperty('--pc', project.color)
    button.setAttribute('aria-haspopup', 'dialog')
    button.setAttribute('aria-label', `${project.name}, ${project.tag}. View work`)
    button.innerHTML = `
      <span class="wl-row"><span class="wl-num">${pad(i+1)}</span><span class="wl-rule"></span>${project.tag}</span>
      <span class="wl-name">${project.name}</span>
      <span class="wl-cta">View work <i aria-hidden="true">↗</i></span>`
    button.addEventListener('click', () => gallery.open(i, button))
    button.inert = true
    root.append(button)
    return button
  })

  function show(next, hot = false) {
    if (next !== active) {
      const old = items[active]
      if (old) {
        old.classList.remove('on', 'hot')
        old.inert = true
      }
      active = next
      if (items[next]) {
        items[next].classList.add('on')
        items[next].inert = false
        visited = true
        sound.sfx('card')
      }
      body.classList.toggle('work-card', visited)
    }
    items[active]?.classList.toggle('hot', hot)
  }

  function reset() {
    if (!visited && active === -1) return
    visited = false
    show(-1)
    body.classList.remove('work-card')
  }
  return { show, reset, get active() { return active } }
}

export function createTags(sound, scope = document, body = document.body) {
  const root = scope.getElementById('frame-tags')
  const items = disciplines.map((label, i) => {
    const element = document.createElement('div')
    element.className = 'ft-tag'
    const text = document.createElement('span')
    text.textContent = label
    element.append(text)
    root.append(element)
    return { element, text, left: i === 0 || i === 3, visible: false }
  })

  // Reserve space for the award and the fixed header even when a projected
  // point crosses the side of the viewport or a small phone rotates.
  function place(points) {
    let count = 0
    const small = innerWidth <= 720
    const lead = small ? 26 : 68
    const occupied = []
    items.forEach((item, i) => {
      const pos = points?.[i]
      let visible = Boolean(pos)
      if (pos) {
        const [x, y] = pos
        const width = item.text.offsetWidth
        const leftEdge = 12
        const rightEdge = innerWidth - 12 - (Math.abs(y - innerHeight/2) < 102 ? (small ? 33 : 53) : 0)
        let left = item.left
        if (x - (lead + width) < leftEdge) left = false
        if (x + (lead + width) > rightEdge) left = true
        const start = left ? x - (lead + width) : x + lead
        const fitted = clamp(start, leftEdge, rightEdge - width)
        const top = clamp(y, 56, innerHeight - 72)
        visible = x > -8 && x < innerWidth + 8 && y > 30 && y < innerHeight - 30 &&
          !occupied.some(rect => Math.abs(rect.top-top) < 31 && fitted < rect.right+6 && fitted+width > rect.left-6)
        if (visible) {
          count++
          occupied.push({top,left:fitted,right:fitted+width})
          item.element.classList.toggle('l', left)
          item.element.classList.toggle('r', !left)
          item.element.style.transform = `translate3d(${x.toFixed(1)}px,${top.toFixed(1)}px,0)`
          item.text.style.marginLeft = left ? '' : (fitted-start) + 'px'
          item.text.style.marginRight = left ? (start-fitted) + 'px' : ''
        }
      }
      if (visible !== item.visible) {
        item.visible = visible
        item.element.classList.toggle('on', visible)
        if (visible) sound.sfx('tag', i)
      }
    })
    body.classList.toggle('frame-tags-on', count > 0)
  }
  const hide = () => place(null)
  // WebGL projects the five points every frame. The video route supplies
  // equivalent, precomputed positions in its own viewport.
  function bind(anchors) {
    return {
      hide,
      update(project, amount, scratch) {
        place(anchors.map(({at}, i) => {
          if (amount <= (i+.5)/(anchors.length+.5) || !project(at, scratch)) return null
          return [scratch.x,scratch.y]
        }))
      },
    }
  }
  return { hide, place, bind }
}
