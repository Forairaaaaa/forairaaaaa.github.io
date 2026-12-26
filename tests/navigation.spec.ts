import { test, expect } from '@playwright/test'
import projects from '../src/projects.json' with { type: 'json' }

// macOS WebKit uses Option-Tab to include buttons and links in keyboard traversal.
const tabKey = (engine: string) => engine === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'

test('the left-aligned masthead starts with the contacts and leaves the signature on the spread', async ({page}) => {
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  const header = page.locator('header')
  const index = page.locator('.project-index')
  await expect(header).not.toContainText('Forairaaaaa')
  await expect(page.locator('main .signature')).toHaveText('Forairaaaaa')
  await expect(header.locator('a')).toHaveCount(3)
  const contacts = header.getByRole('navigation',{name:'联系我'})
  await expect(contacts.getByRole('link',{name:'GitHub'})).toHaveAttribute('href','https://github.com/Forairaaaaa')
  await expect(contacts.getByRole('link',{name:'B 站'})).toHaveAttribute('href','https://space.bilibili.com/35053144')
  for (const network of ['github','bilibili']) {
    const original = await page.locator(`.profile-${network} a svg`).innerHTML()
    expect(await contacts.locator('a[href*="' + network + '"] svg').innerHTML()).toBe(original)
  }
  const mail = contacts.getByRole('link',{name:'邮箱'})
  await expect(mail).toHaveAttribute('href','mailto:applesyqd@outlook.com')
  await expect(mail).toHaveAttribute('title','applesyqd@outlook.com')
  await expect(header.locator('summary')).toHaveText('项目目录')
  await expect(page.locator('.count, iframe')).toHaveCount(0)
  for (const [width,height] of [[2560,1440],[1920,1080],[1440,900],[820,1024],[568,320],[390,844],[320,568]]) {
    await page.setViewportSize({width,height})
    const mast = (await header.boundingBox())!
    const label = (await header.locator('summary').boundingBox())!
    const text = (await header.locator('summary span').boundingBox())!
    const arrow = (await header.locator('summary svg').boundingBox())!
    const spread = (await page.locator('.spread').boundingBox())!
    expect(Math.abs(mast.x - spread.x - Math.max(16,spread.width * .045))).toBeLessThan(1)
    const icons = await contacts.locator('a').evaluateAll(links => links.map(a => {
      const {left,right,top,height,width} = a.getBoundingClientRect()
      return {left,right,top,height,width,label:a.getAttribute('aria-label')}
    }))
    expect(icons.map(icon=>icon.label)).toEqual(['B 站','邮箱','GitHub'])
    expect(icons[0].left).toBe(mast.x)
    let right = mast.x
    for (const icon of icons) {
      expect(icon.left).toBeGreaterThanOrEqual(right)
      expect(icon.width).toBeGreaterThanOrEqual(32)
      expect(icon.height).toBeGreaterThanOrEqual(44)
      expect(icon.top).toBe(mast.y)
      right = icon.right
    }
    expect(label.x).toBeGreaterThan(right)
    expect(label.x + label.width).toBeLessThan(width)
    expect(mast.y).toBe(3)
    expect(Math.abs(label.width - 83)).toBeLessThan(1)
    expect(arrow.width).toBeLessThan(10)
    expect(arrow.x - text.x - text.width).toBeGreaterThan(2)
    expect(arrow.x - text.x - text.width).toBeLessThan(6)
    expect(Math.abs(arrow.y + arrow.height/2 - (text.y + text.height/2 + 1))).toBeLessThan(1)
    await header.locator('summary').click()
    await expect(index).toBeInViewport({ratio:1})
    const box = (await index.boundingBox())!
    expect(Math.abs(box.x - mast.x)).toBeLessThan(1)
    expect(Math.abs(box.y - label.y - label.height)).toBeLessThan(1)
    expect(box.width).toBeGreaterThan(Math.min(width * .89,1200))
    expect(await index.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    const cards = await index.locator('li').evaluateAll(items => items.map(item => {
      const img = item.querySelector('img')!.getBoundingClientRect()
      const name = item.querySelector('span')!.getBoundingClientRect()
      return {top: item.getBoundingClientRect().top, above: img.bottom < name.top, larger: img.height > name.height}
    }))
    expect(cards.every(card => card.above && card.larger)).toBe(true)
    const columns = cards.filter(card => card.top === cards[0].top).length
    expect(columns).toBeGreaterThanOrEqual(2)
    if (width === 1440) expect(columns).toBe(8)
    await page.mouse.click(12, 12)
    await expect(index).toBeHidden()
  }
})

test('the masthead scrolls off the page without leaving a fixed fade over the text', async ({page}) => {
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  const header = page.locator('header')
  for (const width of [1440,390]) {
    await page.setViewportSize({width,height:740})
    const start = (await header.boundingBox())!
    await page.evaluate(()=>scrollTo({top:160,behavior:'instant'}))
    await expect(header).not.toBeInViewport()
    expect((await header.boundingBox())!.y).toBe(start.y - 160)
    await expect(page.locator('header details')).not.toHaveAttribute('open')
    expect(await page.locator('#hello').evaluate(el=>getComputedStyle(el,'::before').position)).not.toBe('fixed')
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
    await expect(header).toBeInViewport({ratio:1})
    expect(await header.boundingBox()).toEqual(start)
  }
})

test('masthead contact icons lift on hover without moving their targets', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  const controls = page.locator('header .contacts a')
  const bottoms = await controls.evaluateAll(links=>links.map(link=>{
    // Align the taller GitHub mark with the painted lower edges of the two frames.
    const frame = link.querySelector('rect')
    if (!frame) return link.querySelector('path')!.getBoundingClientRect().bottom
    const stroke = parseFloat(getComputedStyle(frame).strokeWidth) * frame.getScreenCTM()!.d
    return frame.getBoundingClientRect().bottom + stroke / 2
  }))
  expect(Math.max(...bottoms) - Math.min(...bottoms)).toBeLessThan(.5)
  for (const target of await controls.all()) {
    const ink = target.locator('svg')
    const hit = await target.boundingBox()
    const before = (await ink.boundingBox())!
    const colour = await ink.evaluate(el=>getComputedStyle(el).color)
    expect(before.width).toBeGreaterThanOrEqual(13)
    expect(before.width).toBeLessThanOrEqual(14)
    expect(before.height).toBe(before.width)
    await target.hover()
    await expect(ink).not.toHaveCSS('transform','none')
    await ink.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
    await expect(ink).toHaveCSS('color',colour)
    const after = (await ink.boundingBox())!
    const lift = before.y + before.height/2 - after.y - after.height/2
    expect(lift).toBeGreaterThan(.5)
    expect(lift).toBeLessThan(3)
    expect(await target.boundingBox()).toEqual(hit)
    await page.mouse.move(8,8)
    await expect(ink).toHaveCSS('transform','none')
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await controls.first().hover()
  await expect(controls.first().locator('svg')).toHaveCSS('transform','none')
})

for (const width of [1440,390]) {
  test(`the project menu opens and closes immediately at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:900})
    await page.goto('./')
    await page.waitForSelector('.stream-line')
    const states = await page.locator('header details').evaluate(async menu => {
      const summary = menu.querySelector('summary')!
      const index = menu.querySelector('.project-index')!
      const readings = []
      // Sample before the next paint, including repeated clicks.
      for (let i = 0; i < 4; i++) {
        summary.click()
        await Promise.resolve()
        readings.push({
          visible:index.checkVisibility(),
          animations:menu.getAnimations({subtree:true}).length,
          transform:getComputedStyle(index).transform,
          filter:getComputedStyle(index).filter,
        })
      }
      return readings
    })
    expect(states.map(s=>s.visible)).toEqual([true,false,true,false])
    for (const state of states) {
      expect(state.animations).toBe(0)
      expect(state.transform).toBe('none')
      expect(state.filter).toBe('none')
    }
  })
}

test('Escape takes the closed menu cards out of the tab order immediately', async ({page, browserName}) => {
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  const summary = page.locator('summary')
  await summary.press('Enter')
  await page.keyboard.press(tabKey(browserName))
  await expect(page.locator('.project-card').first()).toBeFocused()
  await page.keyboard.press('Escape')
  for (const name of ['中文','English']) {
    await page.keyboard.press(tabKey(browserName))
    await expect(page.getByRole('button',{name,exact:true})).toBeFocused()
  }
  await page.keyboard.press(tabKey(browserName))
  await expect(page.locator('main :focus')).toHaveCount(1)
  await summary.press('Enter')
  await page.keyboard.press(tabKey(browserName))
  await expect(page.locator('.project-card').first()).toBeFocused()
})

test('each menu card lifts its own sheet from its column and preserves the reading position', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:390,height:740})
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  // Move the masthead up to the viewport edge while the menu is still in reach.
  await page.evaluate(()=>scrollTo({top:3,behavior:'instant'}))
  const y = await page.evaluate(()=>scrollY)
  const url = page.url()
  const summary = page.locator('summary')
  await summary.press('Enter')
  const index = page.locator('.project-index')
  await expect(index).toBeVisible()
  const cards = index.getByRole('button')
  const order = projects.map(({name})=>name)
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

test('the keyboard can open a project from the grid and return to Projects', async ({page, browserName}) => {
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  const summary = page.locator('summary')
  await summary.press('Enter')
  await page.keyboard.press(tabKey(browserName))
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
  const row = page.locator('[data-project="M.2 Core"] .stream-line').first()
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
