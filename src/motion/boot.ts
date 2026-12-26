import { reduced } from './preferences'

// Run at the top once the type and visible drawings are ready.
export function boot(page: HTMLElement) {
  if (reduced.matches || window.scrollY) return

  const sheet = page.querySelector<HTMLElement>('.spread')!
  sheet.dataset.boot = ''
  // Let the ink follow the rising copy inside the already opening frames.
  const plates = Array.from(sheet.querySelectorAll<HTMLElement>('[data-project]'), project => {
    const drawing = project.querySelector<HTMLElement>('.drawing')!
    const {top, height} = drawing.getBoundingClientRect()
    const rise = Math.max(0, 1 - (top + height / 2) / innerHeight)
    const start = parseFloat(getComputedStyle(project.querySelector('p')!).animationDelay) * 1000
    return {drawing, top, cue:start + 120 + rise * 680}
  }).filter(p => p.top < innerHeight).sort((a,b) => a.cue - b.cue)
  const first = plates[0]?.cue ?? 0
  const step = Math.min(190, (1000 - first) / Math.max(1, plates.length - 1))
  plates.forEach(({drawing}, i) => drawing.style.setProperty('--ink-time', Math.round(first + i * step) + 'ms'))

  const events = new AbortController()
  const {signal} = events
  function finish() {
    if (signal.aborted) return
    events.abort()
    delete sheet.dataset.boot
    for (const {drawing} of plates) drawing.style.removeProperty('--ink-time')
  }

  const entrances = sheet.getAnimations({subtree:true}).filter(a => a instanceof CSSAnimation)
  void Promise.allSettled(entrances.map(a => a.finished)).then(finish)
  // Some browsers restore the reading position after the first layout.
  window.addEventListener('scroll', () => { if (window.scrollY) finish() }, {signal, passive:true})
  for (const event of ['resize', 'pointerdown', 'focusin', 'pagehide']) {
    window.addEventListener(event, finish, {signal, passive:true})
  }
  reduced.addEventListener('change', finish, {signal})
  document.addEventListener('visibilitychange', finish, {signal})
}
