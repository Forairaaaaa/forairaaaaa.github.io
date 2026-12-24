import { gsap } from 'gsap'
import { Spring } from './float'
import { paperBrush, type PrintedPiece } from './paper-brush'
import { reduced } from './preferences'

// Measure the resting type once. Only the ink moves, never the link targets.
export function thanksFlow(footer: HTMLElement) {
  const brush = paperBrush()
  let type: PrintedPiece[] = []
  let em = 1, ticking = false, active = false

  function measure(box: DOMRect) {
    em = parseFloat(getComputedStyle(footer).fontSize)
    type = Array.from(footer.querySelectorAll<HTMLElement>('span'), node => {
      const r = node.getBoundingClientRect()
      return {
        node, left:(r.left-box.left)/em, edge:(r.right-box.left)/em,
        y:(r.top+r.height/2-box.top)/em,
        push:new Spring(0), turn:new Spring(0),
      }
    })
  }

  function tick(_time: number, delta: number) {
    const dt = Math.min(delta,40)/1000
    brush.advance(dt)
    let moving = false
    for (const piece of type) {
      const {dx, angle} = brush.bend(piece,dt)
      if (piece.push.speed || piece.turn.speed) moving = true
      const node = piece.node
      if (!dx && !angle) {
        if (node.style.transform) node.style.transform = ''
        continue
      }
      const sweep = em*Math.tanh(dx)
      node.style.transform = `translate(${.45*sweep}px,${.22*sweep}px) rotate(${angle}rad)`
    }
    if (!moving) {
      gsap.ticker.remove(tick)
      ticking = false
    }
  }

  function start() {
    if (!ticking) gsap.ticker.add(tick)
    ticking = true
  }
  function leave() {
    if (!active) return
    active = false
    brush.leave()
    start()
  }
  function reset() {
    brush.leave()
    gsap.ticker.remove(tick)
    active = ticking = false
    for (const {node} of type) node.style.transform = ''
    type = []
  }
  footer.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduced.matches || event.buttons) return
    const box = footer.getBoundingClientRect()
    if (!type.length) measure(box)
    active = true
    brush.point((event.clientX-box.left)/em,(event.clientY-box.top)/em)
    start()
  })
  footer.addEventListener('pointerleave',leave)
  footer.addEventListener('pointerdown',leave)
  window.addEventListener('scroll',leave)
  window.addEventListener('blur',reset)
  reduced.addEventListener('change',reset)
  new ResizeObserver(reset).observe(footer)
}
