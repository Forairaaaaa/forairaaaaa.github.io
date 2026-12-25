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
    await expect(index).toBeInViewport({ratio:1})
    const box = (await index.boundingBox())!
    expect(Math.abs(box.x + box.width / 2 - label.x - label.width / 2)).toBeLessThan(1)
    await page.mouse.click(12, 12)
    await expect(index).toBeHidden()
  }
})

test('the dropdown lists the projects without navigating or scrolling the page', async ({page}) => {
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
  await expect(index.locator('a,button,[role=link]')).toHaveCount(0)
  await expect(index.locator('li')).toHaveText(projects.map(({name},i)=>String(i+1).padStart(2,'0')+name))
  await index.locator('li').last().click()
  await expect(index).toBeVisible()
  expect(page.url()).toBe(url)
  expect(await page.evaluate(()=>scrollY)).toBe(y)
  await page.keyboard.press('Escape')
  await expect(index).toBeHidden()
  await expect(summary).toBeFocused()
})

test('touching a project in the index leaves the page in place', async ({browser,baseURL}) => {
  const page = await browser.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true})
  await page.goto(baseURL!)
  await page.waitForSelector('.stream-line')
  await page.locator('summary').tap()
  await page.locator('.project-index li').first().tap()
  expect(await page.evaluate(()=>[location.hash, scrollY])).toEqual(['',0])
  await expect(page.locator('.project-index')).toBeVisible()
  await page.touchscreen.tap(16, 18)
  await expect(page.locator('.project-index')).toBeHidden()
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
