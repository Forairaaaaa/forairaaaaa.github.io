// Keep the original nodes (especially the portrait link and the four arrows)
// alive when switching. Only replace the translated text or attribute.
export function translations(scope: ParentNode) {
  const apply: ((english: boolean) => void)[] = []
  for (const key of ['text', 'label', 'alt', 'title', 'content']) {
    const field = 'data-en-' + key
    const attr = key === 'label' ? 'aria-label' : key
    for (const node of scope.querySelectorAll('[' + field + ']')) {
      const en = node.getAttribute(field)!
      if (key === 'text') {
        const zh = node.textContent
        apply.push(english => { node.textContent = english ? en : zh })
      } else {
        const zh = node.getAttribute(attr)!
        apply.push(english => node.setAttribute(attr,english ? en : zh))
      }
    }
  }
  return (english: boolean) => { for (const update of apply) update(english) }
}

export function languageSwitch(onChange: () => void) {
  const root = document.documentElement
  const buttons = document.querySelectorAll<HTMLButtonElement>('.languages button')
  const translate = translations(document)
  for (const note of document.querySelectorAll<HTMLElement>('.profile small')) {
    note.dataset.measure = note.querySelector('.note-copy')!.textContent
  }

  function select(lang: string) {
    if (lang === root.lang) return
    root.lang = lang
    translate(lang === 'en')
    for (const button of buttons) button.setAttribute('aria-pressed',String(button.lang === lang))
    onChange()
  }
  for (const button of buttons) {
    button.onclick = () => {
      select(button.lang)
      try { localStorage.setItem('language',button.lang) } catch {}
    }
  }
  let saved
  try { saved = localStorage.getItem('language') } catch {}
  if (saved === 'en') select(saved)
}
