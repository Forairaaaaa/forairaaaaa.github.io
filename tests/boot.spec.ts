import { test, expect } from '@playwright/test'
import projects from '../src/projects.json' with { type: 'json' }

test('a quick start skips the loading label in both motion modes', async ({page})=>{
  for (const reducedMotion of ['no-preference','reduce'] as const) {
    await page.emulateMedia({reducedMotion})
    let release!: () => void
    const pending = new Promise<void>(resolve=>{ release = resolve })
    await page.route('**/zpix*.woff2',async route=>{
      await pending
      await route.continue()
    },{times:1})
    await page.goto('./',{waitUntil:'domcontentloaded'})
    const loading = page.locator('.loading')
    // Sample the delay directly so a busy test runner cannot turn a fast load into a slow one.
    const states = await loading.evaluate(label=>{
      const [reveal] = label.getAnimations()
      reveal.pause()
      return [0,350,650,200].map(time=>{
        reveal.currentTime = time
        const style = getComputedStyle(label)
        return style.visibility === 'visible' && Number(style.opacity) > 0
      })
    })
    release()
    expect(states).toEqual([false,false,true,false])
    await expect(page.locator('main')).toBeVisible()
    await expect(loading).toBeHidden()
  }
})

test('a cold visit waits for type and visible art before starting the opening',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  let releaseDrawing!: () => void
  const drawing = new Promise<void>(resolve=>{ releaseDrawing = resolve })
  await page.route('**/Chappie-Core-axonometric*.svg',async route=>{
    await drawing
    await route.continue()
  })
  await page.route('**/zpix*.woff2',async route=>{
    // A cold font request used to reveal the uncomposed page after 1.2 s.
    await new Promise(resolve=>setTimeout(resolve,1400))
    await route.continue()
  })
  await page.goto('./',{waitUntil:'domcontentloaded'})
  const loading = page.locator('.loading')
  await expect(loading).toHaveText('loading…')
  await expect(loading).toBeVisible()
  const box = await loading.boundingBox()
  expect(box!.x + box!.width/2).toBeCloseTo(720,0)
  expect(box!.y + box!.height/2).toBeGreaterThan(360)
  expect(box!.y + box!.height/2).toBeLessThan(450)
  await page.locator('.spread[data-flow]').waitFor({state:'attached'})
  await expect(loading).toBeVisible()
  await expect(page.locator('header')).toBeHidden()
  await expect(page.locator('main')).toBeHidden()
  await expect(page.locator('footer')).toBeHidden()
  await expect(page.locator('.spread')).not.toHaveAttribute('data-boot')
  releaseDrawing()
  await expect(page.locator('.spread[data-boot]')).toBeVisible()
  await expect(loading).toBeHidden()
  await expect(page.locator('.portrait-mark')).toHaveAttribute('data-ready')
  await expect(page.locator('[data-project="Chappie-Core"] .illustration')).toHaveAttribute('data-ready')
})

test('opening frames follow the projected faces and keep flat windows level',async ({page})=>{
  await page.goto('./')
  const slopes = await page.locator('.cross-frame path').evaluateAll(paths=>Object.fromEntries(paths.map(path=>{
    const p = path as SVGPathElement
    const start = p.getPointAtLength(0), along = p.getPointAtLength(10)
    return [p.closest<HTMLElement>('[data-project]')?.dataset.project ?? 'portrait', along.y-start.y]
  })))
  expect(slopes.portrait).toBe(0)
  for (const {name,front} of projects) {
    if (front) expect(Math.abs(slopes[name]),name).toBeGreaterThan(1)
    else expect(slopes[name],name).toBe(0)
  }
  expect(slopes.Regina).toBeLessThan(0)
  expect(slopes.Rachel).toBeGreaterThan(0)
})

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
  const last = page.locator('[data-project="M.2 Core"]')
  await expect(last.locator('p')).toHaveCSS('clip-path','none',{timeout:600})
  await expect(last.locator('.illustration')).toHaveCSS('animation-name','none')
  await expect(last.locator('.stream-line').last()).toBeInViewport()
  await expect(page.locator('.spread')).not.toHaveAttribute('data-boot')
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
  await expect(page.locator('.display span')).toHaveCSS('animation-name','none')
})

test('a refresh keeps the reading position without replaying the opening',async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('./')
  await page.locator('.spread[data-flow]').evaluate(()=>scrollTo({top:960,behavior:'instant'}))
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(960)
  await page.reload()
  await page.locator('.spread[data-flow]').waitFor()
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(960)
  await expect(page.locator('.spread')).not.toHaveAttribute('data-boot')

  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
  await page.reload({waitUntil:'domcontentloaded'})
  await page.locator('.spread[data-boot]').waitFor({timeout:2500})
  expect(await page.evaluate(()=>scrollY)).toBe(0)
})

test('a refresh at the end of the page keeps the credits in view',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  await page.locator('.spread[data-flow]').evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}))
  const last = page.locator('.thanks a').last()
  await expect(last).toBeInViewport()
  const y = await page.evaluate(()=>scrollY)
  expect(y).toBeGreaterThan(0)
  await page.reload()
  await page.locator('.spread[data-flow]').waitFor()
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(y)
  await expect(last).toBeInViewport()
})

test('a refresh after leaving a fragment keeps the new reading position',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#special-thanks')
  await expect(page.locator('.thanks h2')).toBeInViewport()
  await page.evaluate(()=>scrollTo({top:181,behavior:'instant'}))
  await page.reload()
  await page.locator('.spread[data-flow]').waitFor()
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(181)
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

  await page.evaluate(()=>scrollTo({top:2120,behavior:'instant'}))
  await page.reload()
  await page.locator('.spread[data-flow]').waitFor()
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(2120)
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
