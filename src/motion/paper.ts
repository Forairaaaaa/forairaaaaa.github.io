import { reduced } from './preferences'

function between(low: number, high: number) {
  return low + Math.random() * (high - low)
}

// Displacement in the sheet's own coordinates, including the filter's
// 10% bleed. Mirror both the loose edge and its displacement for a sheet
// held by the masthead instead of the bottom of the screen.
function curlMap(hand: number, fromTop: boolean) {
  const canvas = document.createElement('canvas')
  const n = canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')!
  const map = context.createImageData(n,n)
  for (let y = 0; y < n; y++) {
    const v = fromTop ? 1 - y/(n-1) : y/(n-1)
    const free = Math.max(0, 1.1 - v * 1.2) ** 2
    for (let x = 0; x < n; x++) {
      const u = (x/(n-1) - .5) * 1.2 * hand + .5
      const i = (y*n+x)*4
      // The index hangs straight. Its two bottom corners trail together.
      const pull = fromTop ? .18 * (u - .5) : hand * (.18*u - .04)
      const bow = fromTop ? 1.38*u*(1-u) - .07 : (.14 - 1.38*u) * (1-u)
      map.data[i] = 128 + 255 * free * pull
      map.data[i+1] = 128 + 255 * free * bow
      map.data[i+3] = 255
    }
  }
  context.putImageData(map,0,0)
  return canvas.toDataURL()
}

export function paperMotion(leaf: HTMLElement, edge: 'top' | 'bottom' = 'bottom') {
  const fromTop = edge === 'top'
  const holder = leaf.parentElement!
  const filter = holder.querySelector('filter')!
  const map = filter.querySelector('feImage')!
  const bend = filter.querySelector('feDisplacementMap')!
  const maps = new Map<number,string>()
  let strength = 0
  let frame = 0

  function prepare(hand = 1) {
    if (fromTop && holder.hasAttribute('data-stowing')) return
    delete holder.dataset.stowing
    strength = 0
    if (reduced.matches) {
      if (!fromTop) leaf.style.setProperty('--side',String(hand))
      return
    }
    const set = (key: string, value: string) => leaf.style.setProperty('--' + key, value)
    if (!fromTop) {
      const grip = between(.14,.34)
      set('side',String(hand * between(.66,1.27)))
      set('grip',(hand === 1 ? grip : 1-grip)*100+'%')
      const slope = -hand * between(.21,.32)
      set('slope',String(slope))
      set('roll',-slope * between(.9,1.1)+'rad')
      set('turn',hand * between(11,21)+'deg')
    }
    strength = between(.15,.25) * (Math.random() < .35 ? -1 : 1)
    set('pitch',between(62,70)+'deg')
    set('duration',between(500,645)+'ms')
    if (!maps.has(hand)) maps.set(hand,curlMap(hand,fromTop))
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
    holder.dataset.stowing = ''
  }

  async function move(up: boolean) {
    const reopening = fromTop && up && holder.hasAttribute('data-stowing')
    const start = Number(bend.getAttribute('scale'))
    const height = leaf.offsetHeight
    if (up && !fromTop) leaf.style.setProperty('--height',height+'px')
    const width = Math.min(leaf.offsetWidth,height * 1.3)
    if (fromTop) holder.toggleAttribute('data-stowing',!up)
    else if (!up) stow()
    holder.toggleAttribute('data-raised',up)
    cancelAnimationFrame(frame)
    const animations = leaf.getAnimations()
    const turn = animations.find(a => fromTop
      ? a instanceof CSSTransition && a.transitionProperty === 'transform'
      : a instanceof CSSAnimation && a.animationName === 'stow')
    // The loose edge bows as it turns. On withdrawal the corners trail
    // the centre, then slip under together.
    function flex() {
      let amount: number
      if (up && !reopening) {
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
        // On a quick second click let the current bend relax in place.
        const t = turn?.effect?.getComputedTiming().progress ?? 1
        const curl = reopening ? 0 : start < -10 ? -.16 : .16
        amount = start * (1-t)**2 + width * curl * Math.sin(Math.max(0,(t-.08)/.92) * Math.PI)
      }
      if (Math.abs(amount) > 1) {
        bend.setAttribute('scale', String(amount))
        leaf.style.filter = 'url(#' + filter.id + ')'
      } else {
        leaf.style.filter = ''
      }
      frame = requestAnimationFrame(flex)
    }
    if (animations.length && !reduced.matches) flex()
    await Promise.allSettled(animations.map(a => a.finished))
    if (up !== holder.hasAttribute('data-raised')) return
    if (fromTop && !up) delete holder.dataset.stowing
    cancelAnimationFrame(frame)
    leaf.style.filter = ''
    bend.setAttribute('scale','0')
  }

  return { prepare, move }
}
