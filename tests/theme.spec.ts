import { expect, test } from '@playwright/test'

test('the paper follows the system until the reader pulls the lamp', async ({page}) => {
  await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'})
  await page.goto('./')
  const lamp = page.getByRole('button',{name:/台灯/})
  const paper = page.locator('html')
  const art = page.locator('.illustration img').first()
  await expect(lamp).toHaveAttribute('aria-pressed','true')
  await expect(paper).toHaveCSS('color-scheme','dark')
  await expect(art).toHaveCSS('filter',/night-ink/)

  await page.emulateMedia({colorScheme:'light'})
  await expect(lamp).toHaveAttribute('aria-pressed','false')
  await expect(art).toHaveCSS('filter','none')
  await page.emulateMedia({colorScheme:'dark'})
  await expect(lamp).toHaveAttribute('aria-pressed','true')
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBeNull()

  await lamp.click()
  await expect(paper).toHaveCSS('color-scheme','light')
  await page.reload()
  await expect(lamp).toHaveAttribute('aria-pressed','false')
  await expect(paper).toHaveCSS('color-scheme','light')
  await page.emulateMedia({colorScheme:'light'})
  await page.emulateMedia({colorScheme:'dark'})
  await expect(art).toHaveCSS('filter','none')
})

test('the lamp changes the paper without reflow and restores it before the app starts', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  await page.locator('.spread[data-flow]:not([data-boot])').waitFor()
  const lamp = page.getByRole('button',{name:/台灯/})
  const paper = page.locator('html')
  const layout = () => page.evaluate(() => Array.from(
    document.querySelectorAll<HTMLElement>('.display, .table-lamp, .stream-line, .drawing, .thanks'),
    el => [el.offsetLeft,el.offsetTop,el.offsetWidth,el.offsetHeight],
  ))
  const before = await layout()
  await expect(lamp).toHaveAttribute('aria-pressed','false')
  await lamp.hover()
  await expect(lamp.locator('.ink-dust')).toHaveCount(1)
  await lamp.click()
  await expect(lamp.locator('.ink-dust')).toHaveCount(0)
  await expect(lamp).toHaveAttribute('aria-pressed','true')
  await expect(paper).toHaveCSS('color-scheme','dark')
  expect(await layout()).toEqual(before)
  const dark = await paper.evaluate(el => getComputedStyle(el).backgroundColor)
  await expect(page.locator('.illustration img').first()).not.toHaveCSS('filter','none')
  await expect(page.locator('.portrait-mark img')).toHaveCSS('filter','none')
  await expect(page.locator('.credits img').first()).toHaveCSS('filter','none')

  // Hold the module so a late theme change cannot mask a light first paint.
  let release!: () => void
  const pending = new Promise<void>(resolve => { release = resolve })
  await page.route('**/*.js',async route => {
    await pending
    await route.continue()
  },{times:1})
  await page.reload({waitUntil:'commit'})
  await expect(paper).toHaveCSS('background-color',dark)
  release()
  await expect(lamp).toHaveAttribute('aria-pressed','true')
  await lamp.press('Space')
  await expect(paper).toHaveCSS('color-scheme','light')
  await expect(paper).not.toHaveCSS('background-color',dark)
  await page.reload()
  await expect(lamp).toHaveAttribute('aria-pressed','false')
})

test.describe('touch with reduced motion and storage disabled', () => {
  test.use({hasTouch:true, reducedMotion:'reduce', viewport:{width:390,height:844}})
  test('the lamp still works and only drawings change in the menu and gallery', async ({page}) => {
    await page.addInitScript(() => {
      Object.defineProperty(window,'localStorage',{get(){ throw new DOMException('Blocked','SecurityError') }})
    })
    await page.goto('./')
    const lamp = page.getByRole('button',{name:/台灯/})
    await lamp.tap()
    await expect(lamp).toHaveAttribute('aria-pressed','true')
    await expect(lamp.locator('.hint-rays')).toHaveCount(0)
    await page.locator('summary').tap()
    const card = page.locator('.project-card[value="Regina"]')
    await expect(card.locator('img')).toHaveCSS('filter',/night-ink/)
    await card.tap()
    await expect(page.locator('.leaf')).toHaveCSS('color-scheme','dark')
    await expect(page.locator('.photo-view img:visible')).toHaveCSS('filter','none')
    await page.keyboard.press('ArrowLeft')
    await expect(page.locator('.photo-view img:visible')).toHaveCSS('filter',/night-ink/)
    await page.locator('.photo-zoom').tap()
    await expect(page.locator('.photo-preview img:visible')).toHaveCSS('filter',/night-ink/)
  })
})
