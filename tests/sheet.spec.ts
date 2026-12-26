import { expect, test, type Locator, type Page } from '@playwright/test'
import projects from '../src/projects.json' with { type: 'json' }

const drawing = (page: Page, name: string) => page.getByRole('button', {name:'查看 ' + name, exact:true})

async function ready(page: Page) {
  await page.goto('./')
  await page.locator('.spread[data-flow]:not([data-boot])').waitFor()
}

test('brushing the type carries its drawing along without moving the button', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await ready(page)
  const item = page.locator('[data-project="Rachel"]')
  const art = item.locator('img')
  const frame = item.locator('.drawing')
  const bounds = await frame.boundingBox()
  const other = page.locator('[data-project="Monica"]')
  // Locator.hover can scroll the moving lines, shifting the whole viewport.
  const pointAt = async (target: Locator) => {
    const {x,y,width,height} = (await target.boundingBox())!
    await page.mouse.move(x+width/2,y+height/2)
  }
  await pointAt(item.locator('em'))
  const dx = () => art.evaluate(el=>parseFloat(getComputedStyle(el).translate))
  await expect.poll(dx).toBeLessThan(-1)
  await expect(other.locator('img')).toHaveCSS('translate','none')
  await pointAt(item.locator('.stream-line').nth(3))
  await expect(art).not.toHaveCSS('rotate','none')
  expect(await frame.boundingBox()).toEqual(bounds)
  await pointAt(other.locator('em'))
  await expect(other.locator('img')).not.toHaveCSS('translate','none')
  await expect(art).toHaveCSS('translate','none')
  await expect(art).toHaveCSS('rotate','none')
  await expect(page.locator('dialog')).toBeHidden()
  await page.emulateMedia({reducedMotion:'reduce'})
  await pointAt(item.locator('em'))
  await expect(art).toHaveCSS('translate','none')
  await expect(other.locator('img')).toHaveCSS('translate','none')
})

test('clicking a project name or its prose advances just the drawing in its frame', async ({page}) => {
  await page.setViewportSize({width:1440, height:900})
  await ready(page)
  const project = page.locator('[data-project="Monica"]')
  const art = project.locator('.illustration')
  const frame = drawing(page,'Monica')
  const box = await frame.boundingBox()
  const point = () => art.evaluate(el => el.style.translate.split(' ').map(parseFloat))
  const distances = []
  await expect(art).not.toHaveCSS('translate','none')
  await expect(frame).toHaveCSS('cursor','pointer')
  for (const target of [project.locator('em'), project.locator('.stream-line').nth(1)]) {
    await expect(target).toHaveCSS('cursor','default')
    const [x,y] = await point()
    const rect = (await target.boundingBox())!
    await page.mouse.click(rect.x+rect.width/2, rect.y+rect.height/2)
    await page.waitForTimeout(190)
    const [u,v] = await point()
    expect(Math.abs(u)).toBeLessThan(1.3)
    expect(Math.abs(v)).toBeLessThan(2.2)
    distances.push(Math.hypot(x-u,y-v))
    await expect(page.locator('dialog')).not.toBeVisible()
    expect(await frame.boundingBox()).toEqual(box)
  }
  expect(Math.max(...distances)).toBeGreaterThan(.6)
  expect(await page.evaluate(()=>scrollY)).toBe(0)
})

test('each cue draws one fan on the corresponding frame, then clears the marks', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await ready(page)
  for (const [source, frame] of [
    ['.byline', '.portrait'],
    ['.portrait-button', '.portrait'],
    ['.table-lamp', '.table-lamp'],
    ['[data-project="Rachel"] p','[data-project="Rachel"] .drawing'],
  ]) {
    const trigger = page.locator(source)
    const marks = page.locator(frame+' .hint-rays')
    const cues = await trigger.evaluate((node, parent) => {
      if (!(node instanceof HTMLElement)) throw Error('Missing cue')
      return Array.from({length:3}, () => {
        node.click()
        const fan = document.querySelector<SVGSVGElement>(parent+' .hint-rays')!
        const box = fan.parentElement!.getBoundingClientRect()
        const gap = Math.min(...Array.from(fan.querySelectorAll('path'), path => {
          const {x,y} = path.getPointAtLength(0).matrixTransform(path.getScreenCTM()!)
          return Math.max(box.left-x,x-box.right,box.top-y,y-box.bottom)
        }))
        return {angle:fan.style.rotate, paths:fan.childElementCount, active:fan.getAnimations({subtree:true}).length, gap}
      })
    },frame)
    if (frame === '.portrait') expect(Math.min(...cues.map(cue=>cue.gap))).toBeGreaterThan(8)
    expect(cues.every(cue=>cue.paths===3 && cue.active===3)).toBe(true)
    expect(new Set(cues.map(cue=>cue.angle)).size).toBeGreaterThan(1)
    await expect(marks).toHaveCount(1)
    await expect(marks).toHaveCount(0)
    await expect(page.locator('dialog')).not.toBeVisible()
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.locator('[data-project="Rachel"] em').click()
  await expect(page.locator('.hint-rays')).toHaveCount(0)
  await expect(page.locator('dialog')).toBeHidden()
})

test('each sheet reuses the spread copy and loads only its own photos and sources', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:1280, height:800})
  await ready(page)
  const paper = page.getByRole('dialog')
  const photos = page.locator('.leaf img')
  const loaded = () => page.evaluate(() => {
    const album = new Set(Array.from(document.querySelectorAll<HTMLTemplateElement>('template[id^="sheet-"]'))
      .flatMap(t => Array.from(t.content.querySelectorAll('img[data-view="photo"]'),
        img => new URL(img.getAttribute('src')!,document.baseURI).href)))
    return performance.getEntriesByType('resource').filter(e => album.has(e.name)).length
  })
  expect(await loaded()).toBe(0)
  let count = 0
  for (const {name, url, copy, video, hardware, photos: album, drawing: art, front} of projects) {
    const trigger = drawing(page,name)
    await trigger.evaluate(el => el.scrollIntoView({behavior:'instant',block:'center'}))
    const y = await page.evaluate(()=>scrollY)
    const paragraph = page.locator(`[data-project="${name}"] p`)
    const type = await paragraph.evaluate(el => {
      const style = getComputedStyle(el)
      return {family:style.fontFamily, size:style.fontSize, leading:style.lineHeight}
    })
    await trigger.click()
    await expect(paper).toHaveAccessibleName(name)
    await expect(paper.locator('p')).toHaveText(copy)
    await expect(paper.locator('p')).toHaveCSS('font-family',type.family)
    await expect(paper.locator('p')).toHaveCSS('font-size',type.size)
    await expect(paper.locator('p')).toHaveCSS('line-height',type.leading)
    await expect(paper.locator('p em')).toHaveText(name)
    const opening = await paper.locator('p').evaluate(p => {
      const title = p.querySelector('em')!.getBoundingClientRect()
      const text = document.createRange()
      text.selectNodeContents(p)
      text.setStartAfter(p.querySelector('em')!)
      const [first, ...rest] = text.getClientRects()
      const second = rest.find(r => r.top > first.top + first.height / 2)!
      return {gap:first.left-title.right, inset:first.top-title.top, indent:second.left-title.left}
    })
    expect(opening.gap).toBeGreaterThan(0)
    expect(opening.inset).toBeGreaterThan(4)
    expect(Math.abs(opening.indent)).toBeLessThan(3)
    await expect(paper.locator('figure .cross-frame')).toHaveCount(0)
    await expect(paper.locator('figure')).toHaveCSS('border-style','none')
    await expect(paper.locator('button:not([data-step],.photo-zoom)')).toHaveCount(0)
    const total = album.length + (front ? 2 : 1)
    await expect(photos).toHaveCount(total)
    await expect(paper.locator('img:visible')).toHaveAttribute('alt',album[0].alt)
    await expect(paper.locator('.photo-nav span')).toHaveText('1 / ' + total)
    await expect(paper.locator('.photo-nav button:visible')).toHaveCount(0)
    const flat = photos.last()
    await expect(flat).toHaveAttribute('alt',name + ' 正面图')
    await expect(flat).toHaveAttribute('src',new RegExp((front ?? art).slice(0,-4)))
    await page.keyboard.press('ArrowLeft')
    await expect(flat).toBeVisible()
    await page.keyboard.press('ArrowLeft')
    if (front) {
      const angled = photos.nth(album.length)
      await expect(angled).toHaveAttribute('alt',name + ' 轴侧图')
      await expect(angled).toHaveAttribute('src',new RegExp(art.slice(0,-4)))
      await expect(angled).toBeVisible()
    } else {
      await expect(paper.locator('img:visible')).toHaveAttribute('alt',album.at(-1)!.alt)
    }
    expect(await paper.locator('a').evaluateAll(links=>links.map(a=>a.getAttribute('href')))).toEqual([video,url,hardware].filter(Boolean))
    const repo = name === 'M.2 Core' ? 'Gitee' : 'GitHub'
    const labels = video ? ['BiliBili',repo] : [repo]
    if (hardware) labels.push('OSHWHub')
    await expect(paper.locator('a')).toHaveText(labels)
    await expect(paper.locator('a > svg:first-child')).toHaveCount(labels.length)
    expect(await paper.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0)
    await photos.evaluateAll(elements=>Promise.all(elements.map(img=>(img as HTMLImageElement).decode())))
    count += album.length
    await expect.poll(loaded).toBe(count)
    await page.keyboard.press('Escape')
    await expect(paper).not.toBeVisible()
    expect(await page.evaluate(()=>scrollY)).toBe(y)
  }
})

test('the paper lifts on the drawing side and consumes outside clicks even during entry', async ({page}) => {
  await page.setViewportSize({width:1440, height:900})
  await ready(page)
  const left = drawing(page,'Chappie-Core')
  const right = drawing(page,'Rachel')
  const leaf = page.locator('.leaf')
  const other = (await right.boundingBox())!
  await left.click()
  const opening = await leaf.evaluate(el => el.getAnimations().map(a => (a as CSSTransition).transitionProperty))
  expect(opening).toContain('transform')
  await page.mouse.click(other.x+other.width/2,other.y+other.height/2)
  await expect(leaf).toBeHidden()
  await expect(page.locator('details')).not.toHaveAttribute('open','')
  await right.click()
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Rachel')
  await expect(leaf).toBeFocused()
  await leaf.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
  const r = (await leaf.boundingBox())!
  expect(r.x+r.width/2).toBeGreaterThan(720)
  await page.mouse.wheel(0,600)
  await page.waitForTimeout(100)
  expect(await page.evaluate(()=>scrollY)).toBe(0)
  await page.mouse.click(720,22)
  await expect(leaf).toBeHidden()
  expect(page.url()).not.toContain('#hello')
  await left.focus()
  await page.keyboard.press('Enter')
  await leaf.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
  const l = (await leaf.boundingBox())!
  expect(l.x+l.width/2).toBeLessThan(720)
  await page.keyboard.press('Escape')
  await expect(leaf).toBeHidden()
  await expect(left).toBeFocused()
})

test('photo navigation wraps in both directions, stays on the paper and resets on reopen', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await ready(page)
  const open = drawing(page,'Monica')
  const photo = page.locator('.leaf img:visible')
  const counter = page.locator('.photo-nav span')
  const album = projects.find(x=>x.name==='Monica')!.photos
  await open.click()
  const frame = await photo.boundingBox()
  await page.getByRole('button',{name:'上一张图片',exact:true}).click()
  await expect(photo).toHaveAttribute('alt','Monica 正面图')
  await expect(photo).toHaveCSS('object-fit','contain')
  await expect(counter).toHaveText('6 / 6')
  await page.keyboard.press('ArrowLeft')
  await expect(photo).toHaveAttribute('alt','Monica 轴侧图')
  await expect(counter).toHaveText('5 / 6')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(photo).toHaveAttribute('alt',album[0].alt)
  await expect(counter).toHaveText('1 / 6')
  await page.getByRole('button',{name:'下一张图片',exact:true}).click()
  await expect(photo).toHaveAttribute('alt',album[1].alt)
  await expect(counter).toHaveText('2 / 6')
  expect(await photo.boundingBox()).toEqual(frame)
  await expect(photo).toHaveCSS('user-select','none')
  await expect(photo).toHaveCSS('border-style','none')
  await expect(photo).toHaveCSS('outline-style','none')
  await expect(photo).toHaveJSProperty('draggable',false)
  const {x,y,width,height} = frame!
  await page.mouse.move(x+width*.7,y+height*.5)
  await page.mouse.down()
  await page.mouse.move(x+width*.3,y+height*.5,{steps:6})
  await page.mouse.up()
  await expect(photo).toHaveAttribute('alt',album[2].alt)
  await expect(counter).toHaveText('3 / 6')
  await expect(page.locator('.photo-preview')).toBeHidden()
  expect(await page.evaluate(()=>getSelection()?.toString())).toBe('')
  const label = (await page.locator('#sheet-title').boundingBox())!
  await page.mouse.move(label.x+2,label.y+label.height/2)
  await page.mouse.down()
  await page.mouse.move(label.x+label.width-1,label.y+label.height/2,{steps:6})
  await page.mouse.up()
  expect(await page.evaluate(()=>getSelection()?.toString())).toContain('onic')
  for (const selector of ['.leaf p','#sheet-title']) {
    expect(await page.locator(selector).evaluate(el => {
      const style = getComputedStyle(el,'::selection')
      return [style.backgroundColor,style.color]
    })).toEqual(['rgb(245, 110, 110)','rgb(22, 22, 27)'])
  }
  await page.mouse.click(16,16)
  await open.click()
  await expect(photo).toHaveAttribute('alt',album[0].alt)
  await expect(counter).toHaveText('1 / 6')
})

test('the hovered edge turns a slide and the centre enlarges it without losing the place', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:1440,height:900})
  await ready(page)
  await drawing(page,'Monica').click()
  const sheet = page.locator('#project-sheet')
  const preview = page.locator('.photo-preview')
  const zoom = page.locator('.photo-zoom')
  const counter = page.locator('.photo-nav span')
  const left = page.locator('.photo-edge[data-step="-1"]')
  const right = page.locator('.photo-edge[data-step="1"]')
  const box = (await zoom.boundingBox())!
  await zoom.hover()
  await expect(left).toHaveCSS('opacity','0')
  await expect(right).toHaveCSS('opacity','0')
  await right.hover()
  await expect(right).toHaveCSS('opacity','1')
  await expect(left).toHaveCSS('opacity','0')
  await right.click()
  await expect(counter).toHaveText('2 / 6')
  await expect(preview).toBeHidden()
  await zoom.click()
  await expect(preview).toHaveAccessibleName('Monica 图片预览')
  expect((await zoom.boundingBox())!.width).toBeGreaterThan(box.width)
  await expect(preview.locator('[aria-live]')).toHaveText('2 / 6')
  await left.hover()
  await expect(left).toHaveCSS('opacity','1')
  await expect(right).toHaveCSS('opacity','0')
  await left.click()
  await expect(counter).toHaveText('1 / 6')
  await page.keyboard.press('ArrowLeft')
  await expect(preview.locator('img:visible')).toHaveAttribute('alt','Monica 正面图')
  await page.keyboard.press('Escape')
  await expect(preview).toBeHidden()
  await expect(zoom).toBeFocused()
  await expect(counter).toHaveText('6 / 6')
  expect(await zoom.boundingBox()).toEqual(box)
  await page.keyboard.press('ArrowLeft')
  await expect(counter).toHaveText('5 / 6')
  await page.keyboard.press('Enter')
  await expect(preview).toBeVisible()
  await zoom.click()
  await expect(preview).toBeHidden()
  await zoom.click()
  await expect(preview).toBeVisible()
  await page.mouse.click(12,12)
  await expect(preview).toBeHidden()
  await expect(sheet).toBeVisible()
  await expect(counter).toHaveText('5 / 6')
  await page.mouse.click(12,12)
  await expect(sheet).toBeHidden()
})

test('interrupting enlargement returns from the current size and keeps the sheet active', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await ready(page)
  await drawing(page,'Monica').click()
  const leaf = page.locator('.leaf')
  await leaf.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
  const zoom = page.locator('.photo-zoom')
  const [before,after] = await zoom.evaluate(button => {
    const open = button as HTMLButtonElement
    open.click()
    const preview = open.closest('dialog')!
    for (const a of preview.getAnimations({subtree:true})) a.currentTime = 40
    const width = open.getBoundingClientRect().width
    open.click()
    return [width,open.getBoundingClientRect().width]
  })
  expect(Math.abs(before-after)).toBeLessThan(1)
  await expect(page.locator('.photo-preview')).toBeHidden()
  await expect(zoom).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(leaf.locator('img:visible')).toHaveAttribute('alt','Monica 正面图')
  await zoom.click()
  const preview = page.locator('.photo-preview')
  await preview.evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)))
  await page.keyboard.press('Escape')
  await expect(preview).toBeHidden()
  await expect(zoom).toBeFocused()
  await expect(leaf.locator('.photo-nav span')).toHaveText('6 / 6')
})

test('a missing photo falls back to the drawing without hiding the links or remaining photos', async ({page}) => {
  await page.route('**/monica-watch*.jpg', route => route.abort())
  await page.emulateMedia({reducedMotion:'reduce'})
  await ready(page)
  await drawing(page,'Monica').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('img:visible')).toHaveAttribute('alt','Monica 插图')
  await expect(dialog.locator('img:visible')).toHaveAttribute('src',/Monica-axonometric/)
  await expect(dialog.getByRole('link')).toHaveCount(3)
  await dialog.getByRole('button',{name:'下一张图片',exact:true}).click()
  await expect(dialog.locator('img:visible')).not.toHaveClass('fallback')
})

test('phone taps keep the spread in place and the paper readable across rotation', async ({browser,baseURL}) => {
  const page = await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  await page.goto(baseURL!)
  await page.waitForSelector('.stream-line')
  const trigger = drawing(page,'Ruby')
  await trigger.evaluate(el => el.scrollIntoView({behavior:'instant',block:'center'}))
  const y = await page.evaluate(()=>scrollY)
  await trigger.tap()
  const paper = page.getByRole('dialog')
  await expect(paper).toHaveAccessibleName('Ruby')
  const photos = projects.find(project=>project.name === 'Ruby')!.photos
  const total = photos.length + 2
  const shown = paper.locator('img:visible')
  await expect(paper.locator('.photo-nav button:visible')).toHaveCount(0)
  const swipeNext = async () => {
    const {x,y,width,height} = (await paper.locator('figure').boundingBox())!
    await page.mouse.move(x+width*.8,y+height/2)
    await page.mouse.down()
    await page.mouse.move(x+width*.2,y+height/2,{steps:6})
    await page.mouse.up()
  }
  await swipeNext()
  await expect(shown).toHaveAttribute('alt',photos[1].alt)
  await expect(paper.locator('[aria-live]')).toHaveText('2 / ' + total)
  const preview = page.locator('.photo-preview')
  const zoom = page.locator('.photo-zoom')
  await expect(page.locator('.photo-edge').first()).not.toBeVisible()
  // Chromium can reserve a tap for stopping the previous fling. Use a real
  // touch sequence here because a scripted pointerup skips that behaviour.
  if (browser.browserType().name() === 'chromium') {
    const client = await page.context().newCDPSession(page)
    const box = (await paper.locator('figure').boundingBox())!
    for (let i = 0; i <= 6; i++) {
      await client.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{x:box.x+box.width*(.8-i*.1), y:box.y+box.height/2}],
      })
    }
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await expect(shown).toHaveAttribute('alt',photos[2].alt)
    await expect(paper.locator('[aria-live]')).toHaveText('3 / ' + total)
    await expect(preview).toBeHidden()
    await swipeNext()
    await expect(shown).toHaveAttribute('alt',photos[3].alt)
    await expect(paper.locator('[aria-live]')).toHaveText('4 / ' + total)
    await client.detach()
  }
  const position = await paper.locator('[aria-live]').textContent()
  await zoom.tap()
  await expect(preview).toBeVisible()
  await expect(preview.locator('[aria-live]')).toHaveText(position!)
  await preview.getByRole('button',{name:'下一张',exact:true}).tap()
  const next = await preview.locator('[aria-live]').textContent()
  expect(next).not.toBe(position)
  await zoom.tap()
  await expect(preview).toBeHidden()
  await expect(paper.locator('.photo-nav button:visible')).toHaveCount(0)
  await expect(paper.locator('[aria-live]')).toHaveText(next!)
  await page.touchscreen.tap(18,24)
  await expect(paper).not.toBeVisible()
  expect(await page.evaluate(()=>scrollY)).toBe(y)
  await trigger.tap()
  for (const [width,height] of [[320,568],[568,320],[390,844]]) {
    await page.setViewportSize({width,height})
    const links = (await paper.locator('footer').boundingBox())!
    expect(links.y+links.height).toBeLessThan(height)
    const rect = (await paper.locator('article').boundingBox())!
    expect(rect.x).toBeGreaterThan(0)
    expect(rect.x+rect.width).toBeLessThan(width)
    expect(rect.y).toBeGreaterThan(20)
  }
  await page.close()
})

test('closing partway through a lift keeps the current pose and pulls the sheet down', async ({page}) => {
  await page.setViewportSize({width:1280,height:768})
  await ready(page)
  const motion = await page.evaluate(async () => {
    const opener = document.querySelector<HTMLButtonElement>('[data-project="Monica"] button')!
    const leaf = document.querySelector<HTMLElement>('.leaf')!
    const dialog = leaf.closest('dialog')!
    const frame = () => new Promise(requestAnimationFrame)
    const bounds = () => {
      const {left,top,width,height} = leaf.getBoundingClientRect()
      return [left,top,width,height]
    }
    opener.click()
    for (const a of leaf.getAnimations()) {
      a.pause()
      a.currentTime = 145
    }
    await frame()
    await frame()
    const before = bounds()
    const filter = getComputedStyle(leaf).filter
    const entering = getComputedStyle(dialog).filter
    dialog.click()
    const exit = leaf.getAnimations().find(a => a instanceof CSSAnimation)!
    exit.pause()
    exit.currentTime = 0
    const start = bounds()
    const duration = Number(exit.effect!.getTiming().duration)
    exit.currentTime = duration / 2
    await frame()
    const middle = bounds()
    const leaving = getComputedStyle(dialog).filter
    const fold = getComputedStyle(leaf).filter
    exit.finish()
    return {before, start, middle, duration, filter, entering, leaving, fold}
  })
  expect(motion.duration).toBeLessThan(250)
  expect(motion.filter).toContain('paper-bend')
  expect(motion.filter).not.toContain('blur')
  expect(motion.fold).not.toContain('blur')
  expect(motion.entering).toBe('none')
  expect(motion.leaving).toBe('none')
  for (const [i, value] of motion.before.entries()) {
    expect(Math.abs(value - motion.start[i])).toBeLessThan(1)
  }
  expect(motion.middle[1]).toBeGreaterThan(motion.start[1])
  await expect(page.locator('dialog')).toBeHidden()
  expect(await page.locator('.leaf').evaluate(el => el.style.filter)).toBe('')
})

test('the opening corner sets the lean for the faster, separate withdrawal', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await ready(page)
  for (const name of ['Rachel', 'Chappie-Core']) {
    const {lift, rest, stow, ms} = await drawing(page,name).evaluate(async button => {
      const dialog = document.querySelector('dialog')!
      const leaf = dialog.querySelector('article')!
      const angle = () => new DOMMatrixReadOnly(getComputedStyle(leaf).transform).m12
      if (!(button instanceof HTMLButtonElement)) throw Error('Expected a drawing button')
      button.click()
      const entry = leaf.getAnimations()
      for (const a of entry) {
        a.pause()
        a.currentTime = 60
      }
      const lift = angle()
      for (const a of entry) a.finish()
      await Promise.all(entry.map(a=>a.finished))
      const rest = angle()
      dialog.click()
      const exit = leaf.getAnimations()[0]
      const ms = Number(exit.effect!.getTiming().duration)
      exit.pause()
      exit.currentTime = ms*.55
      const stow = angle()
      exit.finish()
      return {lift,rest,stow,ms}
    })
    expect(lift * rest).toBeGreaterThan(0)
    expect(lift * stow).toBeGreaterThan(0)
    expect(ms).toBeLessThan(250)
    await expect(page.locator('dialog')).toBeHidden()
  }
})

test('the top edge and photograph return towards the corner they came from', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await ready(page)
  for (const name of ['Rachel', 'Chappie-Core']) {
    for (const interrupt of [false,true]) {
      const track = await drawing(page,name).evaluate((button, interrupt) => {
        const dialog = document.querySelector('dialog')!
        const leaf = dialog.querySelector('article')!
        if (!(button instanceof HTMLButtonElement)) throw Error('Expected a drawing button')
        button.click()
        // Measure projected points. The angle alone misses horizontal drift
        // from perspective, and a bounding box changes as the paper turns.
        function marker(parent: HTMLElement, top: string) {
          const point = document.createElement('span')
          point.style.cssText = 'position:absolute;left:50%;width:0;height:0;top:' + top
          parent.append(point)
          return point
        }
        const points = [marker(leaf,'0'), marker(leaf.querySelector('figure')!,'50%')]
        const xs = () => points.map(point=>point.getBoundingClientRect().x)
        const entry = leaf.getAnimations()
        for (const a of entry) {
          a.pause()
          a.currentTime = 75
        }
        const source = xs()
        for (const a of entry) {
          if (interrupt) a.currentTime = 155
          else a.finish()
        }
        const from = xs()
        dialog.click()
        const exit = leaf.getAnimations()[0]
        exit.pause()
        const samples = [.15,.35,.55].map(t => {
          exit.currentTime = Number(exit.effect!.getTiming().duration) * t
          return xs()
        })
        points.forEach(point=>point.remove())
        exit.finish()
        return {source,from,samples}
      },interrupt)
      for (const [i, x] of track.from.entries()) {
        const direction = Math.sign(track.source[i] - x)
        expect(direction).toBe(name === 'Rachel' ? 1 : -1)
        let previous = x
        for (const sample of track.samples) {
          expect((sample[i] - previous) * direction).toBeGreaterThan(1)
          previous = sample[i]
        }
      }
      await expect(page.locator('dialog')).toBeHidden()
    }
  }
})
