// Ruby's ears and feet leave wide gaps inside the frame. Pick from their
// actual tips in the projection, in fractions of the drawing's extent.
const rubyTips = [
  [.46,.02], [.75,.07], [.94,.2], [.97,.68],
  [.95,.76], [.46,.98], [.18,.78], [.03,.41], [.08,.26],
]

export function hitMarks(frame: HTMLElement) {
  frame.querySelector('.hint-rays')?.remove()
  const template = document.querySelector<HTMLTemplateElement>('#hit-marks')!
  const fan = template.content.firstElementChild!.cloneNode(true) as SVGSVGElement
  if (frame.matches('.table-lamp')) {
    // The top-right rim has room for the strokes even on the narrow spread.
    fan.style.rotate = (122 + Math.random()*24) + 'deg'
  } else placeOnEdge(frame,fan)
  frame.append(fan)
  fan.lastElementChild!.addEventListener('animationend',() => fan.remove(),{once:true})
}

// Keep the fan in place as the drawing drifts away. Try different edges
// until the whole set of strokes fits between neighbouring lines.
function placeOnEdge(frame: HTMLElement, fan: SVGSVGElement) {
  const box = frame.getBoundingClientRect()
  const size = Math.max(25,Math.min(46,Math.sqrt(box.width*box.height)*.24))
  // The portrait fills its frame and lifts beyond it on hover.
  const outset = frame.matches('.portrait') ? size*.35 : 0
  const reach = size + outset
  const neighbours = document.querySelectorAll('header, .stream-line, .portrait-note, .profile > *, .drawing, .display span')
  const obstacles = Array.from(neighbours)
    .filter(el => el !== frame)
    .map(el => el.getBoundingClientRect())
    .filter(r => r.right > box.left-reach && r.left < box.right+reach && r.bottom > box.top-reach && r.top < box.bottom+reach)

  const ruby = frame.parentElement?.dataset.project === 'Ruby'
  const start = Math.floor(Math.random()*(ruby ? rubyTips.length : 4))
  let best = -Infinity
  for (let i = 0; i < 24; i++) {
    const side = (start+i)%4
    const along = .14 + Math.random()*.72
    const [u,v] = ruby ? rubyTips[(start+i)%rubyTips.length] : [[1,along],[along,1],[0,along],[along,0]][side]
    const x = (box.width+2*outset)*u-outset, y = (box.height+2*outset)*v-outset
    const angle = Math.atan2(v-.5,u-.5) + (Math.random()-.5)*.48
    const length = i < 16 ? size : size*.73
    const cx = box.left+x+.53*length*Math.cos(angle)
    const cy = box.top+y+.53*length*Math.sin(angle)
    let room = Math.min(cx,cy,innerWidth-cx,innerHeight-cy)
    for (const r of obstacles) {
      room = Math.min(room,Math.max(cx-r.right,r.left-cx,cy-r.bottom,r.top-cy))
    }
    const gap = room - .43*length
    if (gap <= best) continue
    best = gap
    fan.style.cssText = `top:${y}px;left:${x}px;width:${length}px;rotate:${angle+Math.PI}rad`
    if (gap > 2) break
  }
}
