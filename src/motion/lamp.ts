import { gsap } from 'gsap'
import { Spring } from './float'
import { hitMarks } from './hit-marks'
import { reduced } from './preferences'

// Work in the drawing's millimetres. The button and the lamp can tilt as
// usual while the chain passes through a fixed point on the shade.
export function lampPull(button: HTMLButtonElement) {
  const chain = button.querySelector<SVGPathElement>('.pull path')!
  const bead = button.querySelector<SVGCircleElement>('.pull circle')!
  const original = chain.getAttribute('d')!
  const pivot = chain.getPointAtLength(chain.getTotalLength())
  const length = bead.cy.baseVal.value - pivot.y
  const radius = bead.r.baseVal.value
  const links = 8
  const points = Array.from({length:links+1}, (_,i) => {
    const y = length*i/links
    return {x:0,y,prevX:0,prevY:y}
  })
  const bob = points[links]
  const angle = new Spring(0)
  const dt = 1/180, drag = Math.exp(-4.8*dt)
  let extension = 0, speed = 0, age = 0, carry = 0
  let finger: PointerEvent | null = null
  let aim = 0, travel = 0

  function step(held: boolean) {
    // The switch feeds out a short length of chain, then takes it back.
    speed += ((held ? travel : 0)-extension) * (held ? 2300 : 1270)*dt
    speed *= Math.exp(-(held ? 73 : 42)*dt)
    extension += speed*dt
    const reach = length + extension
    for (let i=1; i<=links; i++) {
      const p = points[i], {x,y} = p
      p.x += (x-p.prevX)*drag
      p.y += (y-p.prevY)*drag + 9810*dt*dt
      p.prevX = x
      p.prevY = y
    }
    if (held) {
      const tilt = angle.advance(dt,aim,32)
      bob.x = reach*Math.sin(tilt)
      bob.y = reach*Math.cos(tilt)
    }
    // Constrain neighbouring links. The upper end is fixed, the lower
    // end is either in the hand or carrying the heavier pull bead.
    for (let pass=0; pass<10; pass++) {
      for (let i=links; i>0; i--) {
        const a = points[i-1], b = points[i]
        const x = b.x-a.x, y = b.y-a.y
        const excess = 1 - reach/links/(Math.hypot(x,y) || 1)
        const share = i===1 ? 0 : i<links ? .5 : held ? 1 : .75
        a.x += x*excess*share
        a.y += y*excess*share
        b.x -= x*excess*(1-share)
        b.y -= y*excess*(1-share)
      }
    }
  }

  function paint() {
    const last = points[links-1]
    const tip = Math.atan2(bob.y-last.y,bob.x-last.x)
    // Start at the bead so the links feed out of the shade.
    let d = `M${pivot.x+bob.x-radius*Math.cos(tip)} ${pivot.y+bob.y-radius*Math.sin(tip)}`
    for (let i=links-1; i>=0; i--) d += ' '+(pivot.x+points[i].x)+' '+(pivot.y+points[i].y)
    chain.setAttribute('d',d)
    bead.setAttribute('transform',`translate(${bob.x} ${bob.y-length})`)
  }

  function stop() {
    gsap.ticker.remove(tick)
    finger = null
    carry = speed = extension = 0
    points.forEach((p,i)=>{
      p.x = p.prevX = 0
      p.y = p.prevY = length*i/links
    })
    chain.setAttribute('d',original)
    bead.removeAttribute('transform')
    button.querySelector('.hint-rays')?.remove()
  }
  function tick(_time: number, delta: number) {
    if (reduced.matches || document.hidden) return stop()
    carry += Math.min(delta,50)/1000
    while (carry>=dt) {
      // A quick tap should still complete the tug before letting go.
      age = finger === null ? age+dt : Math.min(.12,age+dt)
      step(age<=.12)
      carry -= dt
    }
    if (age>1.55) return stop()
    paint()
  }
  function tug(pointer: PointerEvent | null) {
    finger = pointer
    age = 0
    angle.value = Math.atan2(bob.x,bob.y)
    angle.speed = 0
    aim = -.27
    travel = 39
    gsap.ticker.add(tick)
  }
  button.onpointerdown = e => {
    if (!e.isPrimary || e.button || reduced.matches) return
    button.setPointerCapture(e.pointerId)
    tug(e)
  }
  button.onpointermove = e => {
    if (finger?.pointerId !== e.pointerId) return
    aim = Math.max(-.35,Math.min(.1,(e.clientX-finger.clientX)/button.offsetWidth-.27))
    travel = Math.max(15,Math.min(56,39+190*(e.clientY-finger.clientY)/button.offsetHeight))
  }
  button.onpointerup = button.onlostpointercapture = e => {
    if (finger?.pointerId === e.pointerId) finger = null
  }
  button.onclick = e => {
    if (reduced.matches) return
    if (!e.detail) tug(null)
    hitMarks(button)
  }
  window.addEventListener('blur',stop)
}
