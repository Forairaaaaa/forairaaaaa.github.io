import { boot } from './motion/boot'
import { helloStream } from './motion/hello-stream'
import { idle } from './motion/idle'
import { printInk } from './motion/print-ink'
import { thanksFlow } from './motion/thanks'
import { projectMenu } from './navigation'
import { projectSheet } from './sheet'

const page = document.querySelector('main')!
const openSheet = projectSheet(page)
projectMenu(openSheet)

// Touch browsers can redirect a tap on a caption or arrow to the nearby link.
page.querySelector<HTMLElement>('.profile')!.addEventListener('touchend', event => {
  if (!event.cancelable || event.touches.length) return
  const {clientX, clientY} = event.changedTouches[0]
  if (!document.elementFromPoint(clientX, clientY)?.closest('a,button')) event.preventDefault()
})

function loadDrawings() {
  for (const image of page.querySelectorAll('img')) {
    async function ready() {
      try { await image.decode() } catch { if (!image.naturalWidth) return }
      image.parentElement!.setAttribute('data-ready', '')
    }
    if (image.complete) void ready()
    else image.addEventListener('load', ready, {once: true})
  }
}

async function start() {
  try {
    await helloStream(page)
    boot(page)
  } finally {
    document.documentElement.classList.remove('typesetting')
  }
  requestAnimationFrame(loadDrawings)
  idle(document.body)
  printInk(document.body)
  thanksFlow(document.querySelector<HTMLElement>('.thanks')!)
}

void start()
