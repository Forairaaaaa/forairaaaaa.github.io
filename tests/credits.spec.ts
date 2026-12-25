import { expect, test } from '@playwright/test'
import games from '../src/games.json' with { type: 'json' }

test('Special Thanks keeps each icon inside its bold link and Stardew Valley centred', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const footer = page.locator('#special-thanks')
  await footer.scrollIntoViewIfNeeded()
  await page.evaluate(() => document.fonts.ready)
  const links = footer.getByRole('link')
  await expect(links).toHaveText(games.map(game=>game.title))
  await expect(footer.locator('a:not([data-level]) img')).toHaveCount(0)
  const icons = footer.locator('a[data-level] img')
  await expect(icons).toHaveCount(games.filter(game=>game.level).length)
  await icons.evaluateAll(images=>Promise.all(images.map(el=>(el as HTMLImageElement).decode())))
  for (const width of [1600,1280,900,390,320]) {
    await page.setViewportSize({width,height:980})
    const placement = await footer.evaluate(el => {
      const links = Array.from(el.querySelectorAll('a'))
      const centre = links.find(a=>a.textContent==='Stardew Valley')!.getBoundingClientRect()
      return {
        offset:Math.abs(centre.left+centre.width/2-innerWidth/2),
        fits:links.every(a=>a.getBoundingClientRect().left>=0 && a.getBoundingClientRect().right<=innerWidth),
        leading:links.filter(a=>a.dataset.level).every(a=>{
          const img = a.querySelector('img')
          return img && img.alt==='' && img.naturalWidth>0 && img.nextSibling?.textContent===a.textContent
        }),
      }
    })
    expect(placement.offset).toBeLessThan(1)
    expect(placement.fits).toBe(true)
    expect(placement.leading).toBe(true)
  }
})
