import { gsap } from 'gsap'
import { createMotion, Spring } from './float'
import { hitMarks } from './hit-marks'
import { reduced } from './preferences'

// Tilt the ink inside a stationary hit area, so crossing an edge cannot
// alternate between pointerleave and pointerenter.
function pointerTilt(target: HTMLElement, surface: HTMLElement) {
  const pitch = new Spring(0), yaw = new Spring(0)
  let x = 0, y = 0, hovering = false

  function move(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || e.buttons) return
    // Keep the hit area independent of perspective and the artwork's angle.
    const r = target.getBoundingClientRect()
    hovering = true
    x = ((e.clientX - r.left) / r.width - .5) * 16
    y = (.5 - (e.clientY - r.top) / r.height) * 16
  }
  function leave() { hovering = false }
  target.addEventListener('pointermove',move)
  target.addEventListener('pointerleave',leave)
  target.addEventListener('pointerdown',leave)
  window.addEventListener('blur',leave)
  return {
    tick(dt: number) {
      if (!hovering && !pitch.value && !yaw.value) return false
      const rate = hovering ? 27 : 11
      const rx = pitch.advance(dt,hovering ? y : 0,rate)
      const ry = yaw.advance(dt,hovering ? x : 0,rate)
      surface.style.transform = rx || ry ? `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)` : ''
      return hovering
    },
    stop() {
      target.removeEventListener('pointermove',move)
      target.removeEventListener('pointerleave',leave)
      target.removeEventListener('pointerdown',leave)
      window.removeEventListener('blur',leave)
      surface.style.transform = ''
    },
  }
}

// Move ahead on the artwork's own drift. Blending to one sample keeps a
// quick click from replaying every turn of the path at high speed.
function responsiveMotion(trigger: HTMLElement, frame: HTMLElement) {
  const drift = createMotion()
  let current: ReturnType<typeof drift> = null
  let from: ReturnType<typeof drift> = null
  let elapsed = 0
  if (trigger instanceof HTMLButtonElement) trigger.disabled = false
  trigger.onclick = () => {
    hitMarks(frame)
    from = current
    elapsed = 0
    // Skip nearly stationary samples, keeping the same percentage bounds.
    for (let i = 0; i < 60; i++) {
      const next = drift(.1, false)!
      if (Math.hypot(next.x - (from?.x ?? 0), next.y - (from?.y ?? 0)) >= 1.25) break
    }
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

function floatMark(frame: HTMLElement, image: HTMLElement, trigger?: HTMLElement) {
  // Only keep artwork on its own layer while it is in or near the viewport.
  if (frame.matches('.portrait, .drawing')) image.style.willChange = 'transform'
  const tilt = pointerTilt(frame,image)
  const motion = trigger ? responsiveMotion(trigger,frame) : createMotion()
  const scale = new Spring(1)
  return {
    tick(dt: number) {
      const hovering = tilt.tick(dt)
      const pose = motion(dt,hovering)
      const zoom = scale.advance(dt,hovering ? 1.045 : 1,hovering ? 20 : 13)
      image.style.scale = zoom === 1 ? '' : String(zoom)
      image.style.translate = pose ? `${pose.x}% ${pose.y}%` : ''
      image.style.rotate = pose ? `${pose.roll}deg` : ''
    },
    stop() {
      tilt.stop()
      if (trigger) {
        frame.querySelector('.hint-rays')?.remove()
        trigger.onclick = null
        if (trigger instanceof HTMLButtonElement) trigger.disabled = true
      }
      image.style.willChange = image.style.translate = image.style.rotate = image.style.scale = ''
    },
  }
}

function floatIllustrations(root: HTMLElement) {
  // Tilt the artwork only. The surrounding type and pointer targets stay put.
  const name = root.querySelector<HTMLButtonElement>('.byline')!
  const visible = new Map<HTMLElement,ReturnType<typeof floatMark>>()
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      const frame = target as HTMLElement
      if (isIntersecting) {
        const mark = frame.firstElementChild as HTMLElement
        const trigger = frame.matches('.portrait') ? name :
          frame.matches('.drawing') ? frame.parentElement!.querySelector('p')! : undefined
        visible.set(frame,floatMark(frame,mark,trigger))
      } else {
        visible.get(frame)?.stop()
        visible.delete(frame)
      }
    }
  },{rootMargin:'60px'})
  for (const frame of root.querySelectorAll('.profile > *, .drawing')) {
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

export function idle(root: HTMLElement) {
  let effect: ReturnType<typeof floatIllustrations> | undefined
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
      effect ??= floatIllustrations(root)
      gsap.ticker.add(tick)
    }
  }
  reduced.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
  sync()
}
