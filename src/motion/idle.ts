import { gsap } from 'gsap'
import { createMotion, Spring } from './float'
import { hitMarks } from './hit-marks'
import { reduced } from './preferences'

// Tilt the ink inside a stationary hit area, so crossing an edge cannot
// alternate between pointerleave and pointerenter.
function pointerTilt(target: HTMLElement, paper: boolean) {
  const pitch = new Spring(0), yaw = new Spring(0)
  const range = paper ? 6 : 16
  let x = 0, y = 0, hovering = false

  function move(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || e.buttons) return
    // Keep the hit area independent of perspective and the artwork's angle.
    // The sheet is positioned directly in the full-viewport dialog.
    const r = paper ? {
      left:target.offsetLeft, top:target.offsetTop, width:target.offsetWidth, height:target.offsetHeight,
    } : target.getBoundingClientRect()
    hovering = true
    x = ((e.clientX - r.left) / r.width - .5) * range
    y = (.5 - (e.clientY - r.top) / r.height) * range
  }
  function leave() { hovering = false }
  target.addEventListener('pointermove',move)
  target.addEventListener('pointerleave',leave)
  if (!paper) target.addEventListener('pointerdown',leave)
  window.addEventListener('blur',leave)
  return {
    tick(dt: number) {
      if (!hovering && !pitch.value && !yaw.value) return {hovering,rx:0,ry:0}
      const rate = hovering ? 27 : 11
      const rx = pitch.advance(dt,hovering ? y : 0,rate)
      const ry = yaw.advance(dt,hovering ? x : 0,rate)
      return {hovering,rx,ry}
    },
    stop() {
      target.removeEventListener('pointermove',move)
      target.removeEventListener('pointerleave',leave)
      target.removeEventListener('pointerdown',leave)
      window.removeEventListener('blur',leave)
    },
  }
}

// Move ahead on the artwork's own drift. Blending to one sample keeps a
// quick click from replaying every turn of the path at high speed.
function responsiveMotion(frame: HTMLElement, triggers: HTMLElement[]) {
  const drift = createMotion()
  let current: ReturnType<typeof drift> = null
  let from: ReturnType<typeof drift> = null
  let elapsed = 0
  function advance() {
    hitMarks(frame)
    // Hovering the portrait can bring its drift completely to rest.
    from = current ?? {x:0,y:0,roll:0}
    elapsed = 0
    // Skip nearly stationary samples, keeping the same percentage bounds.
    for (let i = 0; i < 60; i++) {
      const next = drift(.1, false)!
      if (Math.hypot(next.x - from.x, next.y - from.y) >= 1.25) break
    }
  }
  for (const trigger of triggers) {
    if (trigger instanceof HTMLButtonElement) trigger.disabled = false
    trigger.onclick = advance
  }
  return (dt: number, steady: boolean) => {
    current = drift(dt, steady)
    if (from && current) {
      elapsed += dt
      const remaining = Math.max(0, 1 - elapsed/.16) ** 3
      current.x += (from.x - current.x) * remaining
      current.y += (from.y - current.y) * remaining
      current.roll += (from.roll - current.roll) * remaining
      if (!remaining) from = null
    }
    return current
  }
}

function floatPose(frame: HTMLElement, strength: number, triggers: HTMLElement[] = []) {
  const tilt = pointerTilt(frame,frame.matches('.leaf'))
  const motion = triggers.length ? responsiveMotion(frame,triggers) : createMotion()
  const scale = new Spring(1)
  return {
    tick(dt: number) {
      const {hovering,rx,ry} = tilt.tick(dt)
      const pose = motion(dt,hovering)
      const zoom = scale.advance(dt,hovering ? 1 + .045 * strength : 1,hovering ? 20 : 13)
      const translate = pose ? `${pose.x * strength}% ${pose.y * strength}%` : ''
      const roll = pose ? pose.roll * strength : 0
      const turn = rx || ry ? `perspective(900px) rotateX(${rx * strength}deg) rotateY(${ry * strength}deg)` : ''
      return {translate,roll,turn,zoom}
    },
    stop() {
      tilt.stop()
      if (triggers.length) frame.querySelector('.hint-rays')?.remove()
      for (const trigger of triggers) {
        trigger.onclick = null
        if (trigger instanceof HTMLButtonElement) trigger.disabled = true
      }
    },
  }
}

function floatMark(frame: HTMLElement, image: HTMLElement | SVGSVGElement, triggers: HTMLElement[]) {
  // Only keep artwork on its own layer while it is in or near the viewport.
  if (frame.matches('.portrait, .drawing, .project-card, .table-lamp')) image.style.willChange = 'transform'
  const pose = floatPose(frame,1,triggers)
  return {
    tick(dt: number) {
      const {translate,roll,turn,zoom} = pose.tick(dt)
      image.style.transform = turn
      image.style.scale = zoom === 1 ? '' : String(zoom)
      image.style.translate = translate
      image.style.rotate = roll ? `${roll}deg` : ''
    },
    stop() {
      pose.stop()
      image.style.transform = image.style.willChange = image.style.translate = image.style.rotate = image.style.scale = ''
    },
  }
}

function floatIllustrations(root: HTMLElement) {
  // Tilt the artwork only. The surrounding type and pointer targets stay put.
  const portraitTriggers = [...root.querySelectorAll<HTMLButtonElement>('.byline, .portrait-button')]
  const visible = new Map<HTMLElement,ReturnType<typeof floatMark>>()
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      const frame = target as HTMLElement
      if (isIntersecting) {
        const mark = frame.firstElementChild as HTMLElement | SVGSVGElement
        const triggers = frame.matches('.portrait') ? portraitTriggers :
          frame.matches('.drawing') ? [frame.parentElement!.querySelector('p')!] : []
        visible.set(frame,floatMark(frame,mark,triggers))
      } else {
        visible.get(frame)?.stop()
        visible.delete(frame)
      }
    }
  },{rootMargin:'60px'})
  for (const frame of root.querySelectorAll('.profile > *, .drawing, .project-card, .table-lamp')) {
    observer.observe(frame)
  }
  return {
    tick(dt: number) { for (const mark of visible.values()) mark.tick(dt) },
    stop() {
      observer.disconnect()
      for (const mark of visible.values()) mark.stop()
      visible.clear()
    },
  }
}

function whileVisible(start: () => {tick(dt: number): void, stop(): void}) {
  let effect: ReturnType<typeof start> | undefined
  function tick(_time: number, delta: number) {
    if (reduced.matches) return sync()
    effect?.tick(Math.min(delta, 40) / 1000)
  }
  function sync() {
    gsap.ticker.remove(tick)
    if (reduced.matches) {
      effect?.stop()
      effect = undefined
    } else if (!document.hidden) {
      effect ??= start()
      gsap.ticker.add(tick)
    }
  }
  reduced.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
  sync()
  return () => {
    reduced.removeEventListener('change',sync)
    document.removeEventListener('visibilitychange',sync)
    gsap.ticker.remove(tick)
    effect?.stop()
  }
}

export function idle(root: HTMLElement) {
  whileVisible(() => floatIllustrations(root))
}

export function floatSheet(leaf: HTMLElement, preview: HTMLDialogElement) {
  return whileVisible(() => {
    // Keep the bottom grip and original lean. A full page needs less
    // movement than the small illustrations, especially along the top.
    const pose = floatPose(leaf,.4)
    leaf.style.transition = 'none'
    // Leave the picture in place for a second tap as the viewer closes.
    let resumeAt = 0
    preview.onclose = () => { resumeAt = performance.now() + 350 }
    return {
      tick(dt: number) {
        if (preview.open || performance.now() < resumeAt || leaf.matches(':active')) return
        const {translate,roll,turn,zoom} = pose.tick(dt)
        leaf.style.translate = translate
        leaf.style.transform = `rotateZ(calc(var(--cant) + ${roll}deg)) ${turn} scale(${zoom})`
      },
      stop() {
        preview.onclose = null
        pose.stop()
        leaf.style.transform = leaf.style.translate = leaf.style.transition = ''
      },
    }
  })
}
