export function themeSwitch(lamp: HTMLButtonElement, clearInk: () => void) {
  const root = document.documentElement
  const toolbar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!
  const system = matchMedia('(prefers-color-scheme: dark)')

  function sync() {
    // Live brushes hold a sample of the old paper colour.
    clearInk()
    root.classList.toggle('system-dark', !root.dataset.theme && system.matches)
    const style = getComputedStyle(root)
    lamp.setAttribute('aria-pressed',String(style.colorScheme === 'dark'))
    toolbar.content = style.getPropertyValue('--paper').trim()
  }

  sync()
  if (!root.dataset.theme) system.addEventListener('change',sync)
  lamp.addEventListener('click',() => {
    system.removeEventListener('change',sync)
    const theme = lamp.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark'
    root.dataset.theme = theme
    sync()
    // The switch still works when the browser denies storage.
    try { localStorage.setItem('theme',theme) } catch {}
  })
}
