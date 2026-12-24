import { reduced } from './preferences'

// Run once, after the lines have their final positions. A restored scroll
// offset, late module, or reduced-motion preference opens the printed page.
export function boot(page: HTMLElement) {
  const sheet = page.querySelector<HTMLElement>('.spread')!
  if (document.hidden || !document.documentElement.classList.contains('typesetting')) return
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  if (navigation?.type === 'reload') window.scrollTo({top:0, behavior:'instant'})
  if (reduced.matches || window.scrollY) return

  sheet.dataset.boot = ''
  // Follow the rising cuts. Sort visible drawings by when the cut reaches
  // each one, then leave room between neighbouring pieces of artwork.
  const plates = Array.from(sheet.querySelectorAll<HTMLElement>('[data-project]'), project => {
    const drawing = project.querySelector<HTMLElement>('.drawing')!
    const {top, height} = drawing.getBoundingClientRect()
    const rise = Math.max(0, 1 - (top + height / 2) / innerHeight)
    const start = parseFloat(getComputedStyle(project).animationDelay) * 1000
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
  // Returning to zero on reload also queues a scroll event.
  window.addEventListener('scroll', () => { if (window.scrollY) finish() }, {signal, passive:true})
  for (const event of ['resize', 'pointerdown', 'focusin', 'pagehide']) {
    window.addEventListener(event, finish, {signal, passive:true})
  }
  reduced.addEventListener('change', finish, {signal})
  document.addEventListener('visibilitychange', finish, {signal})
}
