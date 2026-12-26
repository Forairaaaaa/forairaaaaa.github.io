import { test, expect } from '@playwright/test'
import catalogue from '../src/projects.json' with {type: 'json'}

test.use({reducedMotion:'reduce'})

test('English fits the same illustrated spread and switching back restores every line',async ({page})=>{
  await page.goto('./')
  await page.locator('.stream-line').first().waitFor()
  const chinese = page.getByRole('button',{name:'中文'})
  const english = page.getByRole('button',{name:'English'})
  await expect(chinese).toHaveAttribute('aria-pressed','true')
  const layout = () => page.evaluate(()=>Array.from(document.querySelectorAll(
    '.display, .table-lamp, .profile > *, .profile small svg, .drawing, .spread, .thanks',
  ),el=>{
    const {x,y,width,height} = el.getBoundingClientRect()
    return [x,y,width,height].map(Math.round)
  }))
  const lines = page.locator('.stream-line')
  for (const width of [1440,1024,576,320]) {
    await page.setViewportSize({width,height:900})
    await page.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
    const before = await layout()
    const printed = await lines.allTextContents()
    await english.click()
    await expect(english).toHaveAttribute('aria-pressed','true')
    await expect(lines.first()).toHaveCSS('font-family',/Departure Mono/)
    await expect(lines.first().locator('em')).toHaveCSS('font-family',/Lora/)
    expect(await layout()).toEqual(before)
    const excerpts = await page.locator('[data-project] p').allTextContents()
    expect(excerpts).toHaveLength(catalogue.length)
    expect(excerpts.some(t=>t.endsWith('…'))).toBe(true)
    excerpts.forEach((text,i)=>{
      const {name,copyEn} = catalogue[i]
      expect(text.startsWith(name)).toBe(true)
      expect(text).not.toMatch(/[.,:;!?\s-]…$/)
      if (text !== copyEn) expect(text).toBe(copyEn.slice(0,text.length-1)+'…')
    })
    await chinese.click()
    expect(await lines.allTextContents()).toEqual(printed)
    await expect(lines.first()).toHaveCSS('font-family',/Zpix/)
  }
})

test('saved English shows full copy, photo descriptions and controls on the project sheet',async ({page})=>{
  await page.emulateMedia({colorScheme:'dark'})
  await page.goto('./')
  await page.getByRole('button',{name:'English'}).press('Enter')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang','en')
  await expect(page.locator('html')).toHaveCSS('color-scheme','dark')
  await expect(page.getByRole('link',{name:'Bocchi'})).toBeVisible()
  await page.locator('summary').filter({hasText:'Projects'}).click()
  await page.locator('.project-card[value="Regina"]').click()
  const project = catalogue.find(p=>p.name==='Regina')!
  const sheet = page.getByRole('dialog',{name:'Regina',exact:true})
  await expect(sheet.locator('p')).toHaveText(project.copyEn)
  await expect(sheet.locator('p')).toHaveCSS('font-family',/Departure Mono/)
  await expect(sheet.locator('img').first()).toHaveAttribute('alt',project.photos[0].altEn)
  await sheet.getByRole('button',{name:'Enlarge image'}).click()
  await expect(page.getByRole('dialog',{name:'Regina image preview'})).toBeVisible()
  await page.getByRole('button',{name:'Back to project'}).click()
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await page.getByRole('button',{name:'中文'}).click()
  await page.getByRole('button',{name:'查看 Regina'}).click()
  await expect(sheet.locator('p')).toHaveText(project.copy)
  await expect(sheet.locator('img').first()).toHaveAttribute('alt',project.photos[0].alt)
})
