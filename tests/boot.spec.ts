import { test, expect } from '@playwright/test'

test('the frames, portrait, name and social links enter with Hello before the copy and ink',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./',{waitUntil:'domcontentloaded'})
  const spread = page.locator('.spread[data-boot]')
  const opening = await spread.evaluate(sheet=>{
    // Sample the same instant on slow and fast machines.
    const entrances = sheet.getAnimations({subtree:true}).filter(a=>a instanceof CSSAnimation)
    for (const animation of entrances) {
      animation.pause()
      animation.currentTime = 460
    }
    const lead = (el:Element)=>{
      const {animationName,animationDuration,animationDelay,animationTimingFunction} = getComputedStyle(el)
      return [animationName,animationDuration,animationDelay,animationTimingFunction]
    }
    const cuts = Array.from(sheet.querySelectorAll('[data-project]')).slice(0,4)
    const snapshot = {
      title:lead(sheet.querySelector('.display span')!),
      marks:Array.from(sheet.querySelectorAll('.portrait-mark img, .signature, .profile-label, .illustration'),lead),
      captions:Array.from(sheet.querySelectorAll('.profile small'), el=>getComputedStyle(el).animationDelay),
      edges:cuts.map(el=>getComputedStyle(el.querySelector('p')!).clipPath),
      ink:Array.from(sheet.querySelectorAll('.drawing img'))
        .filter(el=>el.getBoundingClientRect().top<innerHeight)
        .map(el=>parseFloat(getComputedStyle(el).animationDelay)).sort((a,b)=>a-b),
      framesFirst:cuts.every(el=>getComputedStyle(el).clipPath === 'none' &&
        getComputedStyle(el.querySelector('.drawing')!).opacity === '1' &&
        getComputedStyle(el.querySelector('.cross-frame')!).opacity !== '0' &&
        getComputedStyle(el.querySelector('img')!).opacity === '0'),
    }
    for (const animation of entrances) animation.play()
    return snapshot
  })
  expect(opening.title[0]).not.toBe('none')
  expect(opening.title[2]).toBe('0s')
  for (const mark of opening.marks) expect(mark).toEqual(opening.title)
  expect(opening.captions).toHaveLength(4)
  for (const delay of opening.captions) expect(parseFloat(delay)).toBeGreaterThan(0)
  expect(new Set(opening.edges).size).toBeGreaterThan(2)
  expect(opening.framesFirst).toBe(true)
  expect(opening.ink[0]).toBeLessThan(.5)
  expect(opening.ink.at(-1)! - opening.ink[0]).toBeGreaterThan(.5)
  expect(new Set(opening.ink).size).toBe(opening.ink.length)
  await expect(spread).toHaveCount(0)
  const plate = page.locator('[data-project="Monica"]')
  await expect(plate.locator('p')).toHaveCSS('clip-path','none')
  await expect(plate.locator('.illustration')).toHaveCSS('clip-path','none')
  await expect(plate.locator('img')).toHaveCSS('opacity','1')
  await expect(plate.locator('.cross-frame')).toHaveCSS('opacity','0')
})

test('scrolling during the opening releases the entire page immediately',async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('./',{waitUntil:'domcontentloaded'})
  await page.locator('.spread[data-boot]').evaluate(()=>{
    scrollTo({top:document.body.scrollHeight,behavior:'instant'})
  })
  const last = page.locator('[data-project="RidgeDash"]')
  await expect(last.locator('p')).toHaveCSS('clip-path','none',{timeout:600})
  await expect(last.locator('.illustration')).toHaveCSS('animation-name','none')
  await expect(last.locator('.stream-line').last()).toBeInViewport()
  await expect(page.locator('.spread')).not.toHaveAttribute('data-boot')
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
  await expect(page.locator('.display span')).toHaveCSS('animation-name','none')
})

test('a refresh starts at the top and replays the opening',async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('./')
  await page.locator('.spread[data-flow]').evaluate(()=>scrollTo({top:960,behavior:'instant'}))
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(960)
  await page.reload({waitUntil:'domcontentloaded'})
  await page.locator('.spread[data-boot]').waitFor({timeout:2500})
  expect(await page.evaluate(()=>scrollY)).toBe(0)
  await page.locator('.spread[data-flow]:not([data-boot])').waitFor()
  expect(await page.evaluate(()=>[scrollY,history.scrollRestoration])).toEqual([0,'auto'])
})

test('returning with Back keeps the reading position through typesetting',async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('./')
  await page.locator('.spread[data-flow]').evaluate(()=>scrollTo({top:1850,behavior:'instant'}))
  await page.locator('.spread:not([data-boot])').waitFor()
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(1850)
  await page.goto('./?next')
  await page.goBack()
  await page.locator('.spread[data-flow]').waitFor()
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(1850)
  await expect(page.locator('.spread')).not.toHaveAttribute('data-boot')
})

test('the printed sheet opens directly when reduced motion is requested',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  await page.locator('.spread[data-flow]').waitFor()
  await expect(page.locator('.spread')).not.toHaveAttribute('data-boot')
  await expect(page.locator('.portrait img')).toHaveCSS('opacity','1')
  await expect(page.locator('.display span')).toHaveCSS('translate','none')
  await expect(page.locator('[data-project] p').first()).toHaveCSS('clip-path','none')
  await expect(page.locator('.illustration').first()).toHaveCSS('animation-name','none')
  await page.locator('summary').press('Enter')
  await expect(page.locator('.project-index')).toBeVisible()
})
