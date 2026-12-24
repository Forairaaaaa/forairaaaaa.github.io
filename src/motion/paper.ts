import { reduced } from './preferences'

function between(low: number, high: number) {
  return low + Math.random() * (high - low)
}

// Displacement in the sheet's own coordinates, including the filter's
// 10% bleed. The loose edge bows between the corners. The lower edge stays
// pinned, so the photograph and the ink follow a single continuous surface.
function curlMap(hand: number) {
  const canvas = document.createElement('canvas')
  const n = canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')!
  const map = context.createImageData(n,n)
  for (let y = 0; y < n; y++) {
    const free = Math.max(0, 1.1 - y/(n-1) * 1.2) ** 2
    for (let x = 0; x < n; x++) {
      const u = (x/(n-1) - .5) * 1.2 * hand + .5
      const i = (y*n+x)*4
      map.data[i] = 128 + 255 * free * hand * (.18*u - .04)
      map.data[i+1] = 128 - 255 * free * (1.38*u - .14) * (1-u)
      map.data[i+3] = 255
    }
  }
  context.putImageData(map,0,0)
  return canvas.toDataURL()
}

export function paperMotion(leaf: HTMLElement) {
  const dialog = leaf.closest('dialog')!
  const map = dialog.querySelector('feImage')!
  const bend = dialog.querySelector('feDisplacementMap')!
  const maps = new Map<number,string>()
  let strength = 0
  let frame = 0

  function prepare(hand: number) {
    delete dialog.dataset.stowing
    strength = 0
    if (reduced.matches) {
      leaf.style.setProperty('--side',String(hand))
      return
    }
    const grip = between(.14,.34)
    const pitch = between(62,70)
    strength = between(.15,.25) * (Math.random() < .35 ? -1 : 1)
    const set = (key: string, value: string) => leaf.style.setProperty('--' + key, value)
    set('side',String(hand * between(.66,1.27)))
    set('grip',(hand === 1 ? grip : 1-grip)*100+'%')
    // A positive roll pushes the top to the right. Start the bottom grip
    // to the left by the same amount so the entire sheet sweeps right.
    const slope = -hand * between(.21,.32)
    set('slope',String(slope))
    set('roll',-slope * between(.9,1.1)+'rad')
    set('turn',hand * between(11,21)+'deg')
    set('pitch',pitch+'deg')
    set('duration',between(500,645)+'ms')
    if (!maps.has(hand)) maps.set(hand,curlMap(hand))
    map.setAttribute('href',maps.get(hand)!)
  }

  // Take hold of the bottom edge at the current pose, even if the paper is
  // still coming up. Only the part above the table edge needs to travel.
  function stow() {
    const {translate, transform} = getComputedStyle(leaf)
    const {top, width, height} = leaf.getBoundingClientRect()
    const visible = Math.max(0, innerHeight - top)
    const distance = visible + .11*width + .02*height
    leaf.style.setProperty('--offset',translate)
    leaf.style.setProperty('--pose',transform)
    leaf.style.setProperty('--travel',distance+'px')
    leaf.style.setProperty('--withdraw',Math.round(105 + 130*Math.min(1,visible/height))+'ms')
    dialog.dataset.stowing = ''
  }

  async function move(up: boolean) {
    const start = Number(bend.getAttribute('scale'))
    const height = leaf.offsetHeight
    if (up) leaf.style.setProperty('--height',height+'px')
    const width = Math.min(leaf.offsetWidth,height * 1.3)
    if (!up) stow()
    dialog.toggleAttribute('data-raised',up)
    cancelAnimationFrame(frame)
    const animations = leaf.getAnimations()
    const withdrawal = animations.find(a => a instanceof CSSAnimation && a.animationName === 'stow')
    // On the way up the paper bows as the loose edge turns. When pulled
    // down the corners trail the centre, then slip under together.
    function flex() {
      let amount: number
      if (up) {
        const tilt = Math.abs(new DOMMatrixReadOnly(getComputedStyle(leaf).transform).m23)
        // Let the crease flatten before the last few degrees of rotation.
        // The browser can then composite the remaining motion as a flat page.
        if (tilt <= .1) {
          leaf.style.filter = ''
          bend.setAttribute('scale','0')
          return
        }
        amount = width * strength * Math.sin((tilt-.1) / .9 * Math.PI)
      } else {
        const t = withdrawal?.effect?.getComputedTiming().progress ?? 1
        const curl = start < -10 ? -.16 : .16
        amount = start * (1-t)**2 + width * curl * Math.sin(Math.max(0,(t-.08)/.92) * Math.PI)
      }
      if (Math.abs(amount) > 1) {
        bend.setAttribute('scale', String(amount))
        leaf.style.filter = 'url(#paper-bend)'
      } else {
        leaf.style.filter = ''
      }
      frame = requestAnimationFrame(flex)
    }
    if (animations.length && !reduced.matches) flex()
    await Promise.allSettled(animations.map(a => a.finished))
    if (up !== dialog.hasAttribute('data-raised')) return
    cancelAnimationFrame(frame)
    leaf.style.filter = ''
    bend.setAttribute('scale','0')
  }

  return { prepare, move }
}
