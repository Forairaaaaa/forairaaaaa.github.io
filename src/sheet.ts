import { reduced } from './motion/preferences'
import { floatSheet } from './motion/idle'
import { paperMotion } from './motion/paper'
import { gallery } from './gallery'
import { translations } from './language'

export function projectSheet(page: HTMLElement) {
  const dialog = document.querySelector<HTMLDialogElement>('#project-sheet')!
  const leaf = dialog.querySelector<HTMLElement>('.leaf')!
  const content = leaf.querySelector<HTMLElement>('.leaf-content')!
  const lift = paperMotion(leaf)
  let photos: ReturnType<typeof gallery> | undefined
  let stopFloating: (() => void) | undefined

  async function open(drawing: HTMLButtonElement, name: string) {
    const rect = drawing.getBoundingClientRect()
    const x = (rect.left + rect.width/2) / innerWidth
    const template = document.getElementById('sheet-' + name.replaceAll(' ', '-')) as HTMLTemplateElement
    content.replaceChildren(template.content.cloneNode(true))
    if (document.documentElement.lang === 'en') {
      translations(content)(true)
      const copy = content.querySelector('p')!
      copy.replaceChildren(copy.querySelector('em')!,copy.dataset.copyEn!)
    }
    photos = gallery(content,drawing)
    leaf.style.setProperty('--centre', 11 + x * 78 + '%')
    lift.prepare(x < .5 ? 1 : -1)
    dialog.showModal()
    leaf.scrollTop = 0
    await lift.move(true)
    if (dialog.hasAttribute('data-raised')) stopFloating = floatSheet(leaf,photos.preview)
  }

  async function close() {
    if (!dialog.hasAttribute('data-raised')) return
    // The outside click belongs to the paper until its last corner leaves.
    // Start the withdrawal from the exact hover pose before releasing it.
    const withdrawal = lift.move(false)
    stopFloating?.()
    stopFloating = undefined
    await withdrawal
    dialog.close()
    photos = undefined
    content.replaceChildren()
  }

  for (const item of page.querySelectorAll<HTMLElement>('[data-project]')) {
    const drawing = item.querySelector<HTMLButtonElement>('.drawing')!
    drawing.disabled = false
    drawing.onclick = () => open(drawing, item.dataset.project!)
    item.querySelector('p')!.addEventListener('click', () => {
      if (reduced.matches) drawing.animate({opacity:[1,.6,1]}, {duration:230, easing:'ease-in-out'})
    })
  }

  dialog.onclick = event => { if (event.target === dialog) void close() }
  dialog.oncancel = event => {
    event.preventDefault()
    void close()
  }
  dialog.onkeydown = event => {
    if (event.key === 'ArrowLeft') photos?.turn(-1)
    if (event.key === 'ArrowRight') photos?.turn(1)
  }
  return open
}
