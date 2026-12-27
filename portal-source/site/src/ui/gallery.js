import { retryUrl } from '../../../../src/components/meadow/assetRetry'
import { projects } from '../content.js'

export function createGallery(sound, scope = document) {
  const button = (id) => scope.getElementById(id)
  const dialog = button('work-modal')
  const stage = button('wm-stage')
  const thumbs = button('wm-thumbs')
  const closeButton = dialog.querySelector('.wm-close')
  let project
  let slide = 0
  let opener
  let pointerStart

  function show(next) {
    const count = project.media.length
    slide = (next + count) % count
    const item = project.media[slide]
    const video = item.type === 'video'
    const media = document.createElement(video ? 'video' : 'img')
    stage.querySelector('video')?.pause()
    stage.replaceChildren(media)
    if (video) {
      media.setAttribute('aria-label', item.alt)
      media.muted = !item.sound || !sound.on
      media.playsInline = true
      media.loop = !item.sound
      media.controls = Boolean(item.sound)
      media.poster = item.poster
      media.src = item.src
      media.play().catch(() => {
        if (!media.isConnected) return
        media.muted = true
        media.play().catch(() => { media.controls = true })
      })
      if (item.label) {
        const caption = document.createElement('p')
        caption.className = 'wm-cap'
        caption.textContent = item.label
        stage.append(caption)
      }
    } else {
      media.alt = item.alt
      media.decoding = 'async'
      media.src = item.src
    }
    let attempt = 0
    media.addEventListener('error', () => {
      if (!media.isConnected) return
      if (attempt < 2) {
        attempt++
        setTimeout(() => {
          if (!media.isConnected) return
          media.src = retryUrl(item.src, attempt)
          if (video) media.play().catch(() => { media.controls = true })
        }, 350 * attempt)
        return
      }
      const link = document.createElement('a')
      link.textContent = 'Open media ↗'
      link.href = item.src
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      stage.replaceChildren(link)
    })
    ;[...thumbs.children].forEach((thumbnail, i) => {
      thumbnail.setAttribute('aria-pressed', String(i === slide))
    })
    const active = thumbs.children[slide]
    if (thumbs.scrollWidth > thumbs.clientWidth) {
      thumbs.scrollLeft = active.offsetLeft - (thumbs.clientWidth - active.offsetWidth) / 2
    }
  }

  function open(index, trigger) {
    if (dialog.open || !projects[index]) return
    project = projects[index]
    opener = trigger || scope.querySelector('.wl.on') || scope.querySelector('#index a.on')
    dialog.style.setProperty('--pc', project.color)
    button('wm-title').textContent = project.name
    button('wm-desc').textContent = project.desc
    thumbs.replaceChildren(...project.media.map((item, i) => {
      const thumbnail = document.createElement('button')
      thumbnail.className = 'wm-thumb'
      thumbnail.setAttribute('aria-label', item.label || `${project.name} — ${i + 1}`)
      thumbnail.style.backgroundImage = `url("${item.poster || item.src}")`
      thumbnail.addEventListener('click', () => show(i))
      return thumbnail
    }))
    document.documentElement.classList.add('modal-open')
    dialog.showModal()
    closeButton.focus({ preventScroll: true })
    show(0)
    sound.sfx('open')
  }

  const close = () => dialog.close()
  dialog.addEventListener('close', () => {
    stage.querySelector('video')?.pause()
    stage.replaceChildren()
    thumbs.replaceChildren()
    document.documentElement.classList.remove('modal-open')
    if (opener?.isConnected) opener.focus({ preventScroll: true })
    sound.sfx('close')
  })
  closeButton.addEventListener('click', close)
  button('wm-prev').addEventListener('click', () => show(slide - 1))
  button('wm-next').addEventListener('click', () => show(slide + 1))
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close() })
  dialog.addEventListener('keydown', (event) => {
    if (event.target.matches('video[controls]')) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      show(slide + (event.key === 'ArrowLeft' ? -1 : 1))
    }
  })
  stage.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.target.matches('video[controls]')) return
    pointerStart = { x: event.clientX, y: event.clientY }
  })
  stage.addEventListener('pointercancel', () => { pointerStart = null })
  stage.addEventListener('pointerup', (event) => {
    if (!pointerStart || !event.isPrimary) return
    const dx = event.clientX - pointerStart.x
    const dy = event.clientY - pointerStart.y
    pointerStart = null
    if (Math.abs(dx) > Math.max(34, Math.abs(dy) * 1.3)) show(slide + (dx > 0 ? -1 : 1))
  })

  return { open, close, get isOpen() { return dialog.open } }
}

