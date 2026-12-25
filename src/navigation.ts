export function projectMenu(openSheet: (card: HTMLButtonElement, name: string) => void) {
  const menu = document.querySelector<HTMLDetailsElement>('header details')!
  const summary = menu.querySelector('summary')!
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
