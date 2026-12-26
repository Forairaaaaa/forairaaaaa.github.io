import { boot } from './motion/boot'
import { helloStream } from './motion/hello-stream'
import { idle } from './motion/idle'
import { lampPull } from './motion/lamp'
import { printInk } from './motion/print-ink'
import { thanksFlow } from './motion/thanks'
import { projectMenu } from './navigation'
import { projectSheet } from './sheet'
import { themeSwitch } from './theme'
import { languageSwitch } from './language'

const page = document.querySelector('main')!
const lamp = page.querySelector<HTMLButtonElement>('.table-lamp')!
const clearInk = printInk(document.body)
themeSwitch(lamp,clearInk)
const openSheet = projectSheet(page)
projectMenu(openSheet)

// Touch browsers can redirect a tap on a caption or arrow to the nearby link.
page.querySelector<HTMLElement>('.profile')!.addEventListener('touchend', event => {
  if (!event.cancelable || event.touches.length) return
  const {clientX, clientY} = event.changedTouches[0]
  if (!document.elementFromPoint(clientX, clientY)?.closest('a,button')) event.preventDefault()
})

async function loadDrawings(viewportTop: number) {
  const visible: Promise<void>[] = []
  for (const image of page.querySelectorAll('img')) {
    async function ready() {
      try { await image.decode() } catch { if (!image.naturalWidth) return }
      image.parentElement!.setAttribute('data-ready', '')
    }
    const {top, bottom} = image.parentElement!.getBoundingClientRect()
    if (top < viewportTop + innerHeight && bottom > viewportTop) {
      image.loading = 'eager'
      visible.push(ready())
    } else if (image.complete) void ready()
    else image.addEventListener('load', ready, {once: true})
  }
  await Promise.all(visible)
}

// WebKit can reload at zero or at the URL fragment instead of the reading position.
window.addEventListener('pagehide', () => {
  history.replaceState({...history.state, readingY: window.scrollY}, '')
})
// A position left on a Back entry must not override a later native restore.
window.addEventListener('pageshow', () => {
  const {readingY, ...state} = history.state ?? {}
  if (readingY != null) history.replaceState(state, '')
})

async function start() {
  const savedY = history.state?.readingY
  const redraw = await helloStream(page)
  languageSwitch(() => {
    clearInk()
    redraw()
  })
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const restore = navigation?.type === 'reload' && Number.isFinite(savedY)
  await loadDrawings(restore ? savedY - window.scrollY : 0)
  if (document.hidden) {
    await new Promise(resolve => document.addEventListener('visibilitychange', resolve, {once:true}))
  }
  if (restore) window.scrollTo({top:savedY, behavior:'instant'})
  boot(page)
  document.documentElement.classList.remove('typesetting')
  idle(document.body)
  lampPull(lamp)
  thanksFlow(document.querySelector<HTMLElement>('.thanks')!)
}

void start()
