import { test, expect } from '@playwright/test'
import projects from '../src/projects.json' with { type: 'json' }

test('the name, project label and chevron retain the centred masthead geometry', async ({page}) => {
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  const header = page.locator('header')
  const index = page.locator('.project-index')
  await expect(header.locator('.brand')).toHaveText('Forairaaaaa')
  await expect(header.locator('summary')).toHaveText('Projects')
  await expect(page.locator('.count, iframe')).toHaveCount(0)
  for (const [width,height] of [[1440,900],[820,1024],[568,320],[390,844],[320,568]]) {
    await page.setViewportSize({width,height})
    const name = (await header.locator('.brand').boundingBox())!
    const label = (await header.locator('summary').boundingBox())!
    const arrow = (await header.locator('summary svg').boundingBox())!
    expect(Math.abs((name.x + label.x + label.width - width) / 2)).toBeLessThan(1)
    expect(name.y).toBe(3)
    expect(Math.abs(name.width - 83)).toBeLessThan(1)
    expect(Math.abs(label.width - 83)).toBeLessThan(1)
    expect(Math.abs(arrow.y - 21)).toBeLessThan(1)
    await header.locator('summary').click()
    await index.evaluate(el => Promise.all(el.getAnimations().map(a=>a.finished)))
    await expect(index).toBeInViewport({ratio:1})
    const box = (await index.boundingBox())!
    const centre = width >= 1232 ? label.x + label.width / 2 : width / 2
    expect(Math.abs(box.x + box.width / 2 - centre)).toBeLessThan(1)
    const grip = await index.evaluate(el => parseFloat(getComputedStyle(el).transformOrigin))
    expect(Math.abs(box.x + grip - label.x - label.width / 2)).toBeLessThan(1)
    expect(box.width).toBeGreaterThan(Math.min(width-40,1000))
    expect(await index.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    const cards = await index.locator('li').evaluateAll(items => items.map(item => {
      const img = item.querySelector('img')!.getBoundingClientRect()
      const name = item.querySelector('span')!.getBoundingClientRect()
      return {top: item.getBoundingClientRect().top, above: img.bottom < name.top, larger: img.height > name.height}
    }))
    expect(cards.every(card => card.above && card.larger)).toBe(true)
    const columns = cards.filter(card => card.top === cards[0].top).length
    expect(columns).toBeGreaterThanOrEqual(2)
    if (width === 1440) expect(columns).toBe(7)
    await page.mouse.click(12, 12)
    await expect(index).toBeHidden()
  }
})

test('Projects turns and curls as one sheet, then shrinks back faster', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  const menu = page.locator('header details')
  const timing = await menu.evaluate(async el => {
    const summary = el.querySelector('summary')!
    const index = el.querySelector<HTMLElement>('.project-index')!
    const frame = () => new Promise(requestAnimationFrame)
    async function sample(fraction: number) {
      summary.click()
      await Promise.resolve()
      const motion = index.getAnimations()
      const duration = Math.max(...motion.map(a=>Number(a.effect!.getTiming().duration)))
      for (const a of motion) {
        a.pause()
        a.currentTime = duration * fraction
      }
      await frame()
      await frame()
      const {width,bottom} = index.getBoundingClientRect()
      const {transform,filter} = getComputedStyle(index)
      const roll = new DOMMatrixReadOnly(transform).m12
      const separate = index.getAnimations({subtree:true}).length - motion.length
      for (const a of motion) a.finish()
      await Promise.all(motion.map(a=>a.finished))
      return {duration,width,bottom,roll,filter,separate}
    }
    const open = await sample(.2)
    const full = index.getBoundingClientRect()
    const close = await sample(.55)
    return {open,close,width:full.width,bottom:full.bottom}
  })
  for (const state of [timing.open,timing.close]) {
    expect(state.separate).toBe(0)
    expect(state.width).toBeGreaterThan(0)
    expect(state.width).toBeLessThan(timing.width)
    expect(state.bottom).toBeLessThan(timing.bottom)
    expect(state.filter).toContain('index-bend')
  }
  expect(timing.open.roll).toBeCloseTo(0)
  expect(timing.close.roll).toBeCloseTo(0)
  expect(timing.close.duration).toBeLessThan(timing.open.duration)
  await expect(menu.locator('.project-index')).toBeHidden()
  await page.emulateMedia({reducedMotion:'reduce'})
  await menu.locator('summary').press('Enter')
  await expect(menu.locator('.project-index')).toBeVisible()
  await expect(menu.locator('.project-index')).toHaveCSS('filter','none')
  expect(await menu.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0)
})

test('reversing Projects keeps the current position and bend on a narrow screen', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  const changes = await page.locator('header details').evaluate(async menu => {
    const index = menu.querySelector('.project-index')!
    const bend = menu.querySelector('feDisplacementMap')!
    const pose = () => {
      const {left,top,width,height} = index.getBoundingClientRect()
      return [left,top,width,height,Number(bend.getAttribute('scale'))]
    }
    async function toggle() {
      menu.querySelector('summary')!.click()
      await Promise.resolve()
      const motion = index.getAnimations()
      for (const a of motion) {
        a.pause()
        a.currentTime = 0
      }
      return motion
    }
    const shifts = []
    let motion = await toggle()
    for (const fraction of [.25,.5]) {
      for (const a of motion) a.currentTime = Number(a.effect!.getTiming().duration) * fraction
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      const before = pose()
      motion = await toggle()
      await new Promise(requestAnimationFrame)
      shifts.push(pose().map((value,i)=>Math.abs(value-before[i])))
    }
    for (const a of motion) a.finish()
    return shifts
  })
  for (const shift of changes) expect(Math.max(...shift)).toBeLessThan(1)
  await expect(page.locator('.project-index')).toHaveCSS('filter','none')
})

test('Escape takes the retracting cards out of the tab order immediately', async ({page}) => {
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  const summary = page.locator('summary')
  await summary.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.locator('.project-card').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Tab')
  await expect(page.locator('main :focus')).toHaveCount(1)
  await summary.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.locator('.project-card').first()).toBeFocused()
})

test('each menu card lifts its own sheet from its column and preserves the reading position', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:390,height:740})
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  await page.evaluate(()=>scrollTo({top:540,behavior:'instant'}))
  const y = await page.evaluate(()=>scrollY)
  const url = page.url()
  const summary = page.locator('summary')
  await summary.press('Enter')
  const index = page.locator('.project-index')
  await expect(index).toBeVisible()
  const cards = index.getByRole('button')
  const order = projects.map(({name})=>name)
  order.splice(6,2,'Chappie-II','E-pico')
  await expect(cards).toHaveText(order)
  const sheet = page.locator('#project-sheet')
  for (const name of order) {
    const card = index.getByRole('button',{name,exact:true})
    const drawing = page.locator('[data-project="'+name+'"] .drawing img')
    await expect(card.locator('img')).toHaveAttribute('src',(await drawing.getAttribute('src'))!)
    await card.scrollIntoViewIfNeeded()
    const box = (await card.boundingBox())!
    await card.click()
    await expect(index).toBeHidden()
    await expect(sheet).toBeVisible()
    await expect(sheet).toHaveAccessibleName(name)
    const side = await sheet.locator('.leaf').evaluate(el=>Number(getComputedStyle(el).getPropertyValue('--side')))
    expect(side).toBe(box.x + box.width/2 < 195 ? 1 : -1)
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    await expect(summary).toBeFocused()
    await summary.press('Enter')
  }
  expect(page.url()).toBe(url)
  expect(await page.evaluate(()=>scrollY)).toBe(y)
  await page.keyboard.press('Escape')
  await expect(index).toBeHidden()
  await expect(summary).toBeFocused()
})

test('cards keep their hit area still while the drawing tilts and the print wears away', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  await page.locator('summary').click()
  await page.locator('.project-index').evaluate(el => Promise.all(el.getAnimations().map(a=>a.finished)))
  const card = page.locator('.project-card[value="Monica"]')
  const img = card.locator('img')
  const box = await card.boundingBox()
  await expect(img).not.toHaveCSS('translate','none')
  await card.hover({position:{x:12,y:15}})
  await expect.poll(()=>img.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m13)).toBeGreaterThan(.05)
  await expect.poll(()=>img.evaluate(el=>Number(getComputedStyle(el).scale))).toBeGreaterThan(1.03)
  await expect(card.locator('.ink-dust canvas')).toHaveCount(1)
  await expect(card.locator('span')).toHaveCSS('text-decoration-line','underline')
  expect(await card.boundingBox()).toEqual(box)
  await card.locator('span').click()
  await expect(page.locator('#project-sheet')).toHaveAccessibleName('Monica')
  await expect(page.locator('header .ink-dust')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('summary')).toBeFocused()
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.locator('summary').press('Enter')
  await card.hover({position:{x:15,y:18}})
  await expect(img).toHaveCSS('transform','none')
  await expect(img).toHaveCSS('translate','none')
  await expect(card.locator('.ink-dust')).toHaveCount(0)
  await expect(card.locator('span')).toHaveCSS('text-decoration-line','underline')
})

test('the keyboard can open a project from the grid and return to Projects', async ({page}) => {
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  const summary = page.locator('summary')
  await summary.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.locator('.project-card').first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#project-sheet')).toHaveAccessibleName(projects[0].name)
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.photo-nav span')).toHaveText(/^2 \/ /)
  await page.keyboard.press('Escape')
  await expect(summary).toBeFocused()
  await expect(page.locator('.project-index')).toBeHidden()
})

test('tapping a project in the grid opens the sheet without scrolling the page', async ({browser,baseURL}) => {
  const page = await browser.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true})
  await page.goto(baseURL!)
  await page.waitForSelector('.stream-line')
  await page.locator('summary').tap()
  await page.locator('.project-card').last().tap()
  await expect(page.locator('#project-sheet')).toHaveAccessibleName(projects.at(-1)!.name)
  await expect(page.locator('.project-index')).toBeHidden()
  expect(await page.evaluate(()=>[location.hash, scrollY])).toEqual(['',0])
  await page.touchscreen.tap(16, 18)
  await expect(page.locator('#project-sheet')).toBeHidden()
  expect(await page.evaluate(()=>scrollY)).toBe(0)
  await page.close()
})

test('the text brush follows the pointer after scrolling to the last drawing', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  await page.goto('./')
  const row = page.locator('[data-project="RidgeDash"] .stream-line').first()
  await page.waitForSelector('.stream-line')
  // Special Thanks follows the last drawing and can fill a phone viewport.
  await row.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  await expect(row).toBeInViewport()
  expect(await page.evaluate(()=>scrollY)).toBeGreaterThan(1500)
  await row.hover()
  await expect(row).not.toHaveCSS('transform','none')
  await expect(page.locator('.spread > .ink-dust')).toHaveCSS('opacity','0.28')
  await page.mouse.move(12,12)
  await expect(row).toHaveCSS('transform','none')
  await expect(page.locator('.ink-dust')).toHaveCount(0)
})
