import { chapters, projects } from '../content.js'
import { destinations, lastShot } from '../timeline.js'
import { pad } from './labels.js'

const byId = id => document.getElementById(id)

export function createInterface({input, gallery, sound, scope = document, body = document.body, signal}) {
  const embedded = scope !== document
  const byId = id => scope.getElementById(id)
  const intro = byId('intro')
  const finale = byId('finale')
  const chapter = byId('chapter')
  const title = byId('ch-title')
  const copy = byId('ch-line')
  const stats = byId('ch-stats')
  const count = byId('count-now')
  const cue = byId('cue')
  const rail = byId('rail')
  const fill = rail.querySelector('i')
  const index = byId('index')
  const list = byId('index-list')
  const indexButton = byId('index-btn')
  const contact = byId('footer')
  const basic = scope.querySelector('.basic')
  const compact = matchMedia('(max-height:580px),(max-width:720px) and (max-height:680px)')
  let current = -1
  let atFooter = false
  let transition
  let visibleCount = 0

  const links = chapters.map((item, i) => {
    const line = document.createElement('li')
    const jump = document.createElement('a')
    jump.href = '#' + item.id
    jump.innerHTML = `<small>${pad(i+1)}</small>${item.title}`
    line.append(jump)
    list.append(line)

    const tick = document.createElement('a')
    tick.href = jump.href
    tick.innerHTML = `<span>${pad(i+1)} ${item.title}</span>`
    tick.setAttribute('aria-label', `Chapter ${i+1}: ${item.title}`)
    tick.style.top = (100 * item.range[0] / lastShot) + '%'
    rail.append(tick)
    return [jump, tick]
  })

  const setIndex = (open) => {
    index.classList.toggle('open', open && compact.matches)
    indexButton.setAttribute('aria-expanded', String(open && compact.matches))
  }
  indexButton.addEventListener('click', () => setIndex(!index.classList.contains('open')))
  compact.addEventListener('change', () => setIndex(false), {signal})

  function navigate(hash, immediate = false) {
    input.jump(hash, immediate)
    if (hash === '#footer') contact.focus({preventScroll:true})
    if (hash === '#start') scope.querySelector('.mark').focus({preventScroll:true})
  }
  function go(hash) {
    if (!embedded && hash !== location.hash) history.pushState(null, '', hash)
    navigate(hash)
  }
  if (!embedded) {
    history.scrollRestoration = 'manual'
    addEventListener('popstate', () => {
      if (gallery.isOpen) gallery.close()
      navigate(location.hash || '#start', true)
    })
  }
  scope.addEventListener('click', (event) => {
    if (event.target.closest('#index-btn')) return
    setIndex(false)
    const target = event.target.closest('a[href*="#"]')
    if (!target || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    if (destinations.has(target.hash)) {
      event.preventDefault()
      go(target.hash)
    }
  }, {signal})
  addEventListener('keydown', (event) => {
    if (embedded && !input.active) return
    if (gallery.isOpen || document.documentElement.classList.contains('gate')) return
    if (event.key === 'Escape' && index.classList.contains('open')) {
      setIndex(false)
      indexButton.focus()
      return
    }
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    // The arrow keys can visit each gallery without landing on a narrow scroll interval.
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    const stops = [...destinations.entries()].sort((a,b) => a[1]-b[1])
    const position = input.scrollTarget * lastShot
    const next = event.key === 'ArrowRight'
      ? stops.find(([, at]) => at > position + .05)
      : stops.reverse().find(([, at]) => at < position - .05)
    if (next) go(next[0])
  }, {signal})
  for (const type of ['wheel','touchstart','scrollend']) {
    addEventListener(type, () => { input.jumping = false }, {passive:true,signal})
  }
  scope.querySelector('.mark img')?.addEventListener('error', e => e.target.remove())
  if (!embedded && destinations.has(location.hash)) navigate(location.hash, true)

  function setContent(item, i) {
    byId('ch-num').textContent = pad(i+1)
    title.setAttribute('aria-label', item.title)
    let char = 0
    title.replaceChildren()
    item.title.split(' ').forEach((word, index) => {
      if (index) title.append(' ')
      const wrap = document.createElement('span')
      wrap.className = 'ch-word'
      wrap.setAttribute('aria-hidden','true')
      for (const letter of word) {
        const span = document.createElement('span')
        span.className = 'ch-char'
        span.style.setProperty('--i',char++)
        span.textContent = letter
        wrap.append(span)
      }
      title.append(wrap)
    })
    copy.hidden = !item.line
    copy.textContent = item.line || ''
    if (item.link) {
      const link = document.createElement('a')
      link.className = 'project-link'
      link.textContent = item.link[0] + ' ↗'
      link.href = item.link[1]
      if (link.origin !== location.origin) {
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
      }
      copy.append(document.createElement('br'), link)
    }
    if (item.id === 'work') {
      projects.forEach((project, n) => {
        const button = document.createElement('button')
        button.className = 'project-link'
        button.setAttribute('aria-haspopup','dialog')
        button.setAttribute('aria-label', 'View ' + project.name)
        button.textContent = project.name
        button.addEventListener('click', () => gallery.open(n, button))
        copy.append(n ? ', ' : ' ',button)
      })
      copy.append('.')
    }
    stats.hidden = !item.stats
    stats.replaceChildren(...(item.stats || []).map(([number, note], n) => {
      const row = document.createElement('div')
      row.style.setProperty('--i', n)
      row.innerHTML = `<dt>${number}</dt><dd>${note}</dd>`
      return row
    }))
  }
  function changeChapter(i) {
    if (current === i) return
    const previous = current
    current = i
    links.forEach((pair,n) => {
      for (const link of pair) {
        link.classList.toggle('on', i === n)
        if (i === n) link.setAttribute('aria-current','location')
        else link.removeAttribute('aria-current')
      }
    })
    clearTimeout(transition)
    chapter.classList.remove('on')
    chapter.inert = true
    chapter.setAttribute('aria-hidden','true')
    if (i < 0) return
    const reveal = () => {
      if (current !== i) return
      setContent(chapters[i], i)
      chapter.inert = false
      chapter.setAttribute('aria-hidden','false')
      const animate = () => {
        if (current !== i) return
        chapter.classList.add('on')
        sound.sfx('title')
      }
      if (input.reduced.matches) animate()
      else requestAnimationFrame(() => requestAnimationFrame(animate))
    }
    if (input.reduced.matches) reveal()
    else transition = setTimeout(reveal, previous === -1 ? 110 : 320)
  }

  function update({count: n, intro: amount, active, local, finale: end, shot}) {
    if (visibleCount !== n) {
      visibleCount = n
      count.textContent = pad(n)
    }
    changeChapter(active)
    chapter.style.setProperty('--progress',local.toFixed(3))
    intro.style.opacity = amount
    intro.style.filter = amount === 1 ? 'none' : `blur(${((1-amount)*10).toFixed(1)}px)`
    cue.style.opacity = Math.max(0, amount * 1.4 - .4)
    cue.inert = amount < .5
    cue.setAttribute('aria-hidden', String(amount < .5))
    finale.classList.toggle('on',end > .5)
    finale.setAttribute('aria-hidden',String(end <= .5))
    fill.style.transform = `scaleY(${(shot / lastShot).toFixed(5)})`
    const foot = input.footer > .12
    if (foot !== atFooter) {
      atFooter = foot
      body.classList.toggle('footer-on', foot)
      basic.inert = rail.inert = foot
    }
  }
  signal?.addEventListener("abort", () => { current = -1; clearTimeout(transition) })
  return { update }
}

export function createCursor(input) {
  const cursor = byId('cursor')
  const dot = cursor.querySelector('.c-dot')
  const ring = cursor.querySelector('.c-ring')
  let x = input.px.x, y = input.px.y, visible = false
  function hide() {
    cursor.classList.add('away')
    document.documentElement.classList.remove('custom-cursor')
    visible = false
  }
  addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || input.reduced.matches) return hide()
    if (visible) return
    visible = true
    x = event.clientX
    y = event.clientY
    document.documentElement.classList.add('custom-cursor')
    cursor.classList.remove('away')
  }, { passive:true })
  document.addEventListener('pointerleave', hide)
  addEventListener('blur', hide)
  input.reduced.addEventListener('change', hide)
  return dt => {
    if (!visible) return
    const {px} = input
    x += (px.x-x) * Math.min(1,dt*16)
    y += (px.y-y) * Math.min(1,dt*16)
    dot.style.transform = `translate3d(${px.x}px,${px.y}px,0)`
    ring.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`
  }
}

export function setupEntry(input, sound) {
  const root = document.documentElement
  const loader = byId('loader')
  const ui = byId('ui')
  const contact = byId('footer')
  const classic = root.classList.contains('gate')
  if (!classic) return
  ui.inert = contact.inert = true
  loader.hidden = false
  const fill = byId('loader-fill')
  const percentage = byId('loader-p')
  function progress(amount) {
    fill.style.transform = `scaleX(${amount})`
    percentage.textContent = String(Math.round(100*amount)).padStart(3,'0')
  }
  function enter(withSound) {
    if (!root.classList.contains('gate')) return
    sound.enter(withSound)
    root.classList.remove('gate')
    loader.classList.add('done')
    loader.inert = true
    ui.inert = contact.inert = false
    input.resize()
    if (location.hash) input.jump(location.hash, true)
    setTimeout(() => { loader.hidden = true }, 1200)
  }
  progress(.1)
  document.fonts.ready.then(() => progress(.55))
  const poster = byId('poster').decode().catch(() => {})
  const assets = Promise.all([poster,document.fonts.ready])
  Promise.race([assets, new Promise(done => setTimeout(done,1800))]).then(() => {
    progress(1)
    setTimeout(() => {
      loader.classList.add('ready')
      loader.querySelector('.loader-k').textContent = 'Best with headphones'
    },input.reduced.matches ? 0 : 300)
  })
  loader.addEventListener('click', event => {
    const target = event.target.closest('[data-enter]')
    if (target) enter(target.dataset.enter === 'sound')
  })
  addEventListener('keydown', event => {
    if (event.key === 'Escape') enter(false)
  })
}
