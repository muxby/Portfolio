// Mount the credited study inside the portfolio. The shadow root keeps
// its layout local. The host owns the only scroll track and animation clock.
import markup from '../index.html?raw'
import css from './style.css?inline'
import { Input, sampleTimeline, lastShot, destinations } from './timeline.js'
import { createInterface } from './ui/interface.js'
import { createGallery } from './ui/gallery.js'
import { createLabels, createTags } from './ui/labels.js'
import { createFallback } from './fallback.js'

export function mountStudy(host, sound, seek) {
  const controller = new AbortController()
  const { signal } = controller
  const scope = host.shadowRoot || host.attachShadow({ mode: 'open' })
  const body = document.createElement('div')
  body.className = 'thread'
  const style = document.createElement('style')
  style.textContent =
    css.replaceAll(':root', '.thread').replace(/\bbody\b/g, '.thread') +
    `
    .thread { letter-spacing:normal; background:none; }
    #scroll,#cursor {display:none}
    #footer{position:fixed;bottom:0;left:0;right:0;transform:translateY(var(--bottom,100%))}
    #ui,#awwwards{opacity:var(--reveal,0);transition:none}
    #stage{transform:scale(var(--push,1))}
    .thread.hovering{cursor:pointer}
    .mark svg{width:clamp(40px,3.75vw,68px)}
    #intro h2{
      font:510 min(8.5vw,14svh)/.95 var(--font-display,Georgia,serif);
      margin:.2em 0 0 -.04em;letter-spacing:-.055em;color:#fbf7e9;
    }
    #intro p{
      display:flex;align-items:center;gap:1em;
      font:550 clamp(10px,.8vw,14px)/1.3 Inter,sans-serif;
      letter-spacing:.19em;text-transform:uppercase;color:#ffb697;
    }
    #intro p:before{content:"";width:36px;height:1px;background:currentColor}
    @media(max-width:720px){#intro h2{font-size:14vw}}
    @media(max-height:500px) and (orientation:landscape){#intro h2{font-size:min(7vw,12svh)}}
    .ft-mail{border:0}
    .ft-mail .address{position:relative;font-style:normal}
    .ft-mail .address:after{content:"";position:absolute;inset:auto 0 -4px;height:1px;background:currentColor;transform-origin:left;transition:transform .6s var(--ease)}
    .ft-mail:is(:hover,:focus-visible) .address:after{transform:scaleX(0);transform-origin:right}
    .ft-mail b{display:inline-block;font-weight:inherit;transition:transform .35s,color .35s;transition-delay:var(--delay)}
    .ft-mail:is(:hover,:focus-visible) b{transform:translateY(-.12em);color:#ff553a}
    @media(prefers-reduced-motion:reduce){.ft-mail b{transition:none}}
  `
  const source = markup.split('<body>')[1].split('</body>')[0]
  body.innerHTML = source.replaceAll('="/scene/', '="/portal/scene/')
  const byId = (id) => body.querySelector('#' + id)
  // Continue the typography and numbering already in view along the path.
  const title = document.createElement('h2')
  title.textContent = 'One Thread'
  const caption = document.createElement('p')
  caption.textContent = '05   Beyond the tree'
  byId('intro').replaceChildren(caption, title)
  const mark = host.parentElement.querySelector('.wordmark svg')
  if (mark) body.querySelector('.mark').replaceChildren(mark.cloneNode(true))
  body.querySelector('.mark').setAttribute('aria-label', 'Return to the start of One Thread')
  const back = body.querySelector('.basic-go')
  back.firstChild.textContent = 'Back to meadow'
  back.setAttribute('aria-label', 'Scroll back to the meadow')
  body.querySelector('.ft-links a').textContent = 'Back to meadow ↑'
  body.querySelector('.ft-again').textContent = 'Replay One Thread ↑'
  const mail = body.querySelector('.ft-mail')
  const address = mail.firstChild.textContent
  const letters = document.createElement('i')
  letters.className = 'address'
  letters.setAttribute('aria-hidden', 'true')
  mail.setAttribute('aria-label', address)
  mail.firstChild.replaceWith(letters)
  letters.append(
    ...Array.from(address, (letter, i) => {
      const span = document.createElement('b')
      span.textContent = letter
      span.style.setProperty('--delay', i * 18 + 'ms')
      return span
    }),
  )
  for (const link of body.querySelectorAll('a[href="/"]')) {
    link.href = '#top'
    link.removeAttribute('target')
    link.onclick = (event) => {
      event.preventDefault()
      seek(-1)
    }
  }
  scope.replaceChildren(style, body)
  const stage = byId('stage'),
    canvas = byId('gl'),
    button = byId('sound-btn')
  const footer = byId('footer')
  const input = new Input({ embedded: true, signal })
  input.jump = (hash) => {
    const shot = destinations.get(hash)
    if (shot != null) seek(hash === '#footer' ? 2 : shot / lastShot)
  }
  const gallery = createGallery(sound, scope)
  const labels = createLabels(gallery, sound, scope, body)
  const tags = createTags(sound, scope, body)
  const ui = createInterface({ input, gallery, sound, scope, body, signal })
  const params = new URLSearchParams(location.search)
  const mode = params.get('renderer')
  const shared = { input, gallery, labels, tags, sound, stage, mode, body }
  const fallback = createFallback(shared)
  let live,
    pending = false,
    failed = false,
    running = false,
    lastTime = 0
  function syncSound() {
    button.setAttribute('aria-pressed', String(sound.on))
    button.querySelector('span').textContent = sound.on ? 'on' : 'off'
    button.classList.toggle('on', sound.on)
  }
  syncSound()
  button.onclick = () => {
    sound.toggle()
    syncSound()
  }
  byId('work-modal').setAttribute('data-lenis-prevent', '')
  function stop() {
    live?.dispose()
    live = null
    labels.reset()
    tags.hide()
    document.body.classList.remove('hovering')
    body.classList.remove('hovering')
  }
  async function prepare() {
    if (
      signal.aborted ||
      live ||
      pending ||
      failed ||
      input.reduced.matches ||
      navigator.connection?.saveData ||
      mode === 'video' ||
      mode === 'still'
    )
      return
    pending = true
    try {
      const context = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        powerPreference: 'high-performance',
      })
      if (!context?.getExtension('EXT_color_buffer_float')) {
        failed = true
        return
      }
      const ext = context.getExtension('WEBGL_debug_renderer_info')
      const software =
        ext &&
        /swiftshader|software|llvmpipe|softpipe|basic render/i.test(
          context.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        )
      if (software && mode !== 'webgl') {
        failed = true
        return
      }
      const { createRenderer } = await import('./scene/renderer.js')
      if (signal.aborted) return
      const renderer = await createRenderer({
        ...shared,
        canvas,
        context,
        quality: params.get('q') || (software ? 'low' : undefined),
      })
      if (signal.aborted || input.reduced.matches || context.isContextLost()) {
        renderer.dispose()
        return
      }
      live = renderer
      live.resize()
      fallback.pause()
    } catch (e) {
      failed = true
      console.warn('Using the recorded One Thread track', e)
    } finally {
      pending = false
    }
  }
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault()
      stop()
    },
    { signal },
  )
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      failed = false
      prepare()
    },
    { signal },
  )
  input.reduced.addEventListener(
    'change',
    () => {
      if (input.reduced.matches) stop()
      else prepare()
    },
    { signal },
  )
  addEventListener('resize', () => live?.resize(), { signal })
  scope.addEventListener(
    'click',
    (event) => {
      if (!input.active || gallery.isOpen || event.target.closest('a,button,dialog,#footer,#index'))
        return
      const index = (live || fallback).pick(event.clientX, event.clientY)
      if (index >= 0) gallery.open(index)
    },
    { signal },
  )
  function pause() {
    if (!running) return
    running = input.active = false
    lastTime = 0
    live?.pause()
    fallback.pause()
    if (gallery.isOpen) gallery.close()
    document.body.classList.remove('hovering')
    body.classList.remove('hovering')
  }
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause()
    },
    { signal },
  )
  prepare()
  function draw(progress, bottom, reveal, push, now) {
    running = true
    input.active = reveal > 0.5
    const interval = lastTime ? Math.max(0.001, (now - lastTime) / 1000) : 0.016
    const dt = Math.min(0.08, interval)
    lastTime = now
    const old = input.scroll
    input.scrollTarget = progress
    input.footer = bottom
    input.update(dt, now)
    // The document already has inertial scrolling. Applying a second
    // interpolation here would leave the image behind when backing out.
    input.scroll = progress
    input.scrollVel = (progress - old) / dt
    input.footerS = bottom
    const state = sampleTimeline(progress * lastShot)
    body.style.setProperty('--bottom', (1 - bottom) * 100 + '%')
    body.style.setProperty('--reveal', String(reveal))
    body.style.setProperty('--push', String(push))
    footer.inert = bottom < 0.05
    if (button.getAttribute('aria-pressed') !== String(sound.on)) syncSound()
    if (gallery.isOpen) {
      fallback.pause()
      live?.pause()
    } else {
      if (live) {
        try {
          if (!live.draw(state, dt, interval) || (mode !== 'webgl' && live.overloaded)) stop()
          else if (stage.dataset.view !== 'webgl') stage.dataset.view = 'webgl'
        } catch (e) {
          stop()
          console.warn('Recorded camera track active', e)
        }
      }
      if (!live) fallback.draw(state)
      ui.update(state)
    }
    sound.update({
      ...state,
      scrollV: Math.abs(input.scrollVel),
      speed: live?.speed || 0,
      footer: bottom,
      modal: gallery.isOpen,
    })
  }
  function dispose() {
    controller.abort()
    pause()
    stop()
    document.documentElement.classList.remove('modal-open')
    for (const video of body.querySelectorAll('video')) {
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
    scope.replaceChildren()
  }
  return { draw, pause, dispose }
}
