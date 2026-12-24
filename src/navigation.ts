export function projectMenu() {
  const menu = document.querySelector<HTMLDetailsElement>('header details')!
  function closeOutside(event: Event) {
    if (!menu.contains(event.target as Node)) menu.open = false
  }
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('focusin', closeOutside)
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false
      menu.querySelector('summary')!.focus()
    }
  })
}
