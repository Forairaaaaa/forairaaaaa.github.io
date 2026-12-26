import { reduced } from './motion/preferences'

// The viewer and its counter move together. The original figure keeps its size
// so returning from a full image never moves the paper or loses the current slide.
export function gallery(content: HTMLElement, drawing: HTMLButtonElement) {
  const sheet = content.closest('dialog')!
  const figure = content.querySelector('figure')!
  const view = figure.querySelector<HTMLElement>('.photo-view')!
  const zoom = view.querySelector<HTMLButtonElement>('.photo-zoom')!
  const images = view.querySelectorAll('img')
  const nav = content.querySelector<HTMLElement>('.photo-nav')!
  const caption = nav.parentElement!
  const counter = nav.querySelector('span')!
  const title = content.querySelector('#sheet-title')!.textContent
  const english = document.documentElement.lang === 'en'
  const enlargeLabel = zoom.getAttribute('aria-label')!
  const preview = document.createElement('dialog')
  preview.className = 'photo-preview'
  preview.setAttribute('aria-label',title + (english ? ' image preview' : ' 图片预览'))
  let current = 0
  let returning = false

  function fit() {
    const img = images[current]
    const width = Number(img.getAttribute('width'))
    const height = Number(img.getAttribute('height'))
    view.style.setProperty('--ratio',String(width/height))
  }

  function turn(step: number) {
    if (returning) return
    if (preview.open) finishZoom()
    images[current].hidden = true
    current = (current + step + images.length) % images.length
    images[current].hidden = false
    counter.textContent = (current + 1) + ' / ' + images.length
    if (preview.open) fit()
  }

  for (const img of images) {
    img.addEventListener('error', () => {
      if (!img.isConnected) return
      const fallback = drawing.querySelector('img')!
      img.classList.add('fallback')
      img.dataset.view = 'drawing'
      img.dataset.fit = 'contain'
      img.alt = title + (english ? ' illustration' : ' 插图')
      img.setAttribute('width',fallback.getAttribute('width')!)
      img.setAttribute('height',fallback.getAttribute('height')!)
      img.src = fallback.src
      if (preview.open && img === images[current]) fit()
    }, {once:true})
  }

  function finishZoom() {
    for (const animation of preview.getAnimations({subtree:true})) animation.finish()
  }

  function zoomMotion() {
    const opening = view.getAnimations()[0]
    if (returning && opening) {
      // A second tap during entry must not jump to the full-size image first.
      for (const part of preview.getAnimations({subtree:true})) part.updatePlaybackRate(-1.6)
      return opening
    }
    const from = figure.getBoundingClientRect()
    const to = view.getBoundingClientRect()
    const x = from.left + from.width/2 - to.left - to.width/2
    const y = from.top + from.height/2 - to.top - to.height/2
    // Match the paper crop when zooming. Some stills need the whole frame.
    const cover = images[current].dataset.fit === 'cover'
    const fitScale = cover ? Math.max : Math.min
    const scale = fitScale(figure.clientWidth/to.width,figure.clientHeight/to.height)
    const pose = getComputedStyle(figure.closest('article')!).transform
    const timing: KeyframeAnimationOptions = returning
      ? {duration:155, direction:'reverse', easing:'cubic-bezier(.45,0,.75,.5)'}
      : {duration:245, easing:'cubic-bezier(.18,.78,.24,1)'}
    if (cover) {
      const dy = Math.max(0, (to.height - figure.clientHeight/scale)/2)
      const dx = Math.max(0, (to.width - figure.clientWidth/scale)/2)
      images[current].animate([{clipPath:`inset(${dy}px ${dx}px)`},{clipPath:'inset(0)'}],timing)
    }
    preview.animate([{backgroundColor:'transparent'},{backgroundColor:'var(--paper)'}],timing)
    nav.animate([{opacity:0},{opacity:0,offset:.55},{opacity:1}],timing)
    return view.animate([
      {transform:`translate(${x}px, ${y}px) ${pose} scale(${scale})`},
      {transform:'none'},
    ],timing)
  }

  function enlarge() {
    if (!sheet.hasAttribute('data-raised')) return
    fit()
    zoom.setAttribute('aria-label',english ? 'Back to project' : '返回项目')
    zoom.removeAttribute('aria-haspopup')
    sheet.append(preview)
    preview.append(view)
    view.append(nav)
    preview.showModal()
    if (!reduced.matches) zoomMotion()
  }

  async function shrink() {
    if (returning) return
    returning = true
    if (reduced.matches) finishZoom()
    else await zoomMotion().finished.catch(() => {})
    preview.close()
    caption.prepend(nav)
    figure.append(view)
    preview.remove()
    zoom.setAttribute('aria-label',enlargeLabel)
    zoom.setAttribute('aria-haspopup','dialog')
    returning = false
    // WebKit clears focus as it finishes dismissing the nested dialog.
    requestAnimationFrame(() => {
      if (figure.contains(zoom) && sheet.open) zoom.focus({preventScroll:true})
    })
  }
  preview.onclick = event => { if (event.target === preview) shrink() }
  preview.oncancel = event => {
    event.preventDefault()
    event.stopPropagation()
    shrink()
  }

  for (const button of content.querySelectorAll<HTMLButtonElement>('[data-step]')) {
    button.onclick = () => turn(Number(button.dataset.step))
  }
  bindGesture(zoom, turn, () => preview.open ? shrink() : enlarge())
  return {turn,preview}
}

function bindGesture(surface: HTMLButtonElement, turn: (step:number)=>void, toggle: ()=>void) {
  let start: PointerEvent | null = null
  let dragged = false
  function horizontal(point: PointerEvent | Touch) {
    if (!start) return 0
    const dx = point.clientX - start.clientX
    return Math.abs(dx) > Math.abs(point.clientY - start.clientY) ? dx : 0
  }
  surface.onpointerdown = e => {
    start = e.isPrimary && e.button === 0 ? e : null
    dragged = !start
    if (start) surface.setPointerCapture(e.pointerId)
  }
  // Stop horizontal swipes from eating the next tap. Leave pan and pinch to the browser.
  surface.ontouchmove = e => {
    if (e.cancelable && e.touches.length === 1 && horizontal(e.touches[0])) e.preventDefault()
  }
  surface.onpointercancel = () => { start = null; dragged = true }
  surface.onpointerup = e => {
    if (start?.pointerId !== e.pointerId) return
    const dx = horizontal(e)
    dragged = Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY) > 8
    start = null
    if (Math.abs(dx) > 40) turn(dx < 0 ? 1 : -1)
  }
  surface.onclick = e => {
    if (!dragged || e.detail === 0) toggle()
  }
}
