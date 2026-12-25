import { paperMotion } from './motion/paper'

export function projectMenu(openSheet: (card: HTMLButtonElement, name: string) => void) {
  const menu = document.querySelector<HTMLDetailsElement>('header details')!
  const summary = menu.querySelector('summary')!
  const panel = menu.querySelector<HTMLElement>('.project-panel')!
  const paper = paperMotion(panel.querySelector<HTMLElement>('.project-index')!, 'top')
  // The native toggle event can arrive after the next Tab. Skip the cards
  // as soon as the menu closes, while the paper is still retracting.
  new MutationObserver(() => {
    panel.inert = !menu.open
    if (menu.open) paper.prepare()
    void paper.move(menu.open)
  }).observe(menu, {attributeFilter:['open']})
  for (const card of menu.querySelectorAll('button')) {
    card.disabled = false
    card.onclick = () => {
      // The dialog returns focus to Projects. Measure the card before folding the menu.
      summary.focus({preventScroll:true})
      openSheet(card,card.value)
      menu.open = false
    }
  }
  function closeOutside(event: Event) {
    if (!menu.contains(event.target as Node)) menu.open = false
  }
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('focusin', closeOutside)
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false
      summary.focus({preventScroll:true})
    }
  })
}
