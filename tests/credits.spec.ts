import { expect, test } from '@playwright/test'
import games from '../src/games.json' with { type: 'json' }

test('the brush lifts the credit and scuffs the ink without shifting the link', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  await page.waitForSelector('.stream-line')
  const footer = page.locator('#special-thanks')
  const link = footer.getByRole('link',{name:'Stardew Valley',exact:true})
  await footer.scrollIntoViewIfNeeded()
  const box = await link.boundingBox()
  await link.hover()
  await expect(link.locator('span')).not.toHaveCSS('transform','none')
  const dust = footer.locator('.ink-dust')
  await expect(dust).toHaveCSS('opacity','0.28')
  await expect.poll(()=>dust.locator('canvas').evaluate((canvas: HTMLCanvasElement)=>{
    const {width,height} = canvas
    const {data} = canvas.getContext('2d')!.getImageData(0,0,width,height)
    return data.some((value,i)=>i%4===3 && value>127)
  })).toBe(true)
  expect(await link.boundingBox()).toEqual(box)
  await page.mouse.move(10,10)
  await expect(dust).toHaveCount(0)
  await expect(link.locator('span')).toHaveCSS('transform','none')
  await page.emulateMedia({reducedMotion:'reduce'})
  await link.hover()
  await expect(link.locator('span')).toHaveCSS('text-decoration-line','underline')
  await expect(link.locator('span')).toHaveCSS('transform','none')
  await expect(dust).toHaveCount(0)
})

test('Special Thanks keeps optional artwork inside its link and Stardew Valley centred', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const footer = page.locator('#special-thanks')
  await footer.scrollIntoViewIfNeeded()
  await page.evaluate(() => document.fonts.ready)
  const title = footer.getByRole('heading',{name:'Special Thanks'})
  await expect(title).toHaveCSS('font-family',/^["']?Cormorant Garamond/)
  await expect(title).toHaveCSS('font-style','italic')
  await expect(footer).toHaveAttribute('lang','en')
  const links = footer.getByRole('link')
  await expect(links).toHaveText(games.map(game=>game.title))
  const heading = page.locator('.stream-line em').first()
  await expect(heading).toHaveCSS('font-family',/^["']?Lora/)
  await expect(links.first()).toHaveCSS('font-family',/^["']?Tiny5/)
  await expect(links.first()).toHaveCSS('font-style','normal')
  expect(await page.evaluate(()=>Array.from(document.fonts).some(face=>
    face.family.replace(/["']/g,'')==='Tiny5' && face.status==='loaded' && face.weight==='100 900'
  ))).toBe(true)
  await expect(footer.locator('a:not([data-level]) img')).toHaveCount(0)
  const icons = footer.locator('a[data-level] img')
  await expect(icons).toHaveCount(games.filter(game=>game.icon).length)
  expect(await links.evaluateAll(elements=>elements.map(a=>!!a.querySelector('img'))))
    .toEqual(games.map(game=>!!game.icon))
  await icons.evaluateAll(images=>Promise.all(images.map(el=>(el as HTMLImageElement).decode())))
  expect(await icons.evaluateAll(images=>images.map(img=>(img as HTMLImageElement).style.top)))
    .toEqual(games.filter(game=>game.icon).map(game=>game.iconY ?? ''))
  const type = await links.locator('span').evaluateAll(names=>names.map(name=>{
    const {fontSize,fontWeight,color} = getComputedStyle(name)
    return {level:Number(name.parentElement!.dataset.level ?? 0),fontSize,fontWeight:Number(fontWeight),color}
  }))
  expect(new Set(type.map(t=>t.fontSize)).size).toBe(1)
  expect(new Set(type.map(t=>t.color)).size).toBe(1)
  for (const level of [1,2,3]) {
    const lighter = type.filter(t=>t.level===level-1).map(t=>t.fontWeight)
    const heavier = type.filter(t=>t.level===level).map(t=>t.fontWeight)
    expect(Math.min(...heavier)).toBeGreaterThan(Math.max(...lighter))
  }
  for (const width of [2304,1920,1600,1440,1439,1392,1391,1280,1216,1024,900,800,390,320]) {
    await page.setViewportSize({width,height:980})
    const placement = await footer.evaluate(el => {
      const links = Array.from(el.querySelectorAll('a'))
      const centre = links.find(a=>a.textContent==='Stardew Valley')!.getBoundingClientRect()
      const boxes = links.map(a=>a.getBoundingClientRect())
      return {
        size:parseFloat(getComputedStyle(links[0]).fontSize),
        lines:new Set(boxes.map(r=>Math.round(r.top))).size,
        offset:Math.abs(centre.left+centre.width/2-innerWidth/2),
        fits:boxes.every(r=>r.left>=0 && r.right<=innerWidth),
        coverage:(Math.max(...boxes.map(r=>r.right))-Math.min(...boxes.map(r=>r.left)))/el.clientWidth,
        leading:links.every(a=>{
          const img = a.querySelector('img')
          return !img || (img.alt==='' && img.naturalWidth>0 && img.nextSibling?.textContent===a.textContent)
        }),
      }
    })
    expect(placement.offset).toBeLessThan(1)
    expect(placement.fits).toBe(true)
    expect(placement.leading).toBe(true)
    expect(placement.size).toBeGreaterThanOrEqual(10)
    if (width>=1392) {
      expect(placement.size).toBeLessThan(width * .008)
      expect(placement.lines).toBe(5)
      expect(placement.coverage).toBeGreaterThan(.85)
    }
  }
})
