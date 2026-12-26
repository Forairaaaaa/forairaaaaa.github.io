import { test, expect } from '@playwright/test'
import catalogue from '../src/projects.json' with {type: 'json'}

test('Hello opens both profiles only from their icons and labels',async ({page, context})=>{
  await page.goto('./')
  const hello = page.locator('#hello')
  await expect(hello.getByRole('heading',{level:1})).toHaveText('Hello')
  await expect(hello.locator('.signature')).toHaveText('Forairaaaaa')
  await expect(hello.locator('.portrait img')).toHaveJSProperty('naturalWidth',886)
  for (const [name,href] of [['GitHub','https://github.com/Forairaaaaa'],['BiliBili','https://space.bilibili.com/35053144']]) {
    const link = hello.getByRole('link',{name})
    await expect(link).toHaveAttribute('href',href)
    await context.route(href, route=>route.fulfill({body:'Profile', contentType:'text/html'}))
    const frame = hello.locator('.social').filter({hasText:name})
    const label = link.locator('span')
    for (const part of ['small','small svg']) {
      const box = (await frame.locator(part).boundingBox())!
      const x = box.x+box.width/2, y = box.y+box.height/2
      await page.mouse.move(x,y)
      await expect(label).toHaveCSS('text-decoration-line','none')
      expect(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('a') == null,[x,y])).toBe(true)
      await page.mouse.click(x,y)
      expect(context.pages()).toHaveLength(1)
    }
    for (const part of ['svg','span']) {
      // Click the live centre of each mark while the group is floating.
      const box = (await link.locator(part).boundingBox())!
      const x = box.x+box.width/2, y = box.y+box.height/2
      await page.mouse.move(x,y)
      await expect(label).toHaveCSS('text-decoration-line','underline')
      const opened = page.waitForEvent('popup')
      await page.mouse.click(x,y)
      const profile = await opened
      await expect(profile).toHaveURL(href)
      await profile.close()
    }
  }
})

test('touch taps on notes, arrows and whitespace do not snap to social links',async ({browser,baseURL})=>{
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  await page.goto(baseURL!)
  await page.waitForSelector('#hello .stream-line')
  await page.evaluate(()=>{
    document.querySelectorAll<HTMLAnchorElement>('.profile a').forEach(link=>{
      link.addEventListener('click',event=>{
        if (!event.defaultPrevented) link.dataset.taps = String(Number(link.dataset.taps ?? 0)+1)
        event.preventDefault()
      })
    })
  })
  for (const frame of await page.locator('.social').all()) {
    const link = frame.locator('a')
    for (const part of ['small','small svg','a']) {
      const box = (await frame.locator(part).boundingBox())!
      await page.touchscreen.tap(part==='a'?box.x-12:box.x+box.width/2,box.y+box.height/2)
    }
    await expect(link).not.toHaveAttribute('data-taps')
    for (const [part,count] of [['svg','1'],['span','2']]) {
      const box = (await link.locator(part).boundingBox())!
      await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
      await expect(link).toHaveAttribute('data-taps',count)
    }
  }
  await page.close()
})

test('the portrait credit opens the official character profile',async ({page,context})=>{
  const href = 'https://bocchi.rocks/tv/character/hitori.html'
  await context.route(href,route=>route.fulfill({body:'Hitori Gotoh',contentType:'text/html'}))
  await page.goto('./')
  const link = page.getByRole('link',{name:'波奇',exact:true})
  await expect(link).toHaveAttribute('href',href)
  await expect(link).toHaveCSS('color','rgb(68, 68, 68)')
  await expect(link).toHaveCSS('font-family',/^["']?Zpix/)
  for (const [width,height] of [[1145,545],[390,844]]) {
    await page.setViewportSize({width,height})
    await expect(link).toBeInViewport({ratio:1})
    const box = (await link.boundingBox())!
    const profile = page.waitForEvent('popup')
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
    const tab = await profile
    await expect(tab).toHaveURL(href)
    await tab.close()
    await expect(page).toHaveURL(/\/$/)
  }
})

test('the name and portrait advance the same drift without shifting the layout or animating Hello',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  await page.locator('.spread[data-flow]:not([data-boot])').waitFor()
  const name = page.getByRole('button',{name:/Forairaaaaa/})
  const portrait = page.locator('.portrait-button')
  const art = page.locator('.portrait-mark')
  await expect(name).toBeEnabled()
  await expect(portrait).toHaveAccessibleName('晃动头像')
  await expect(page.locator('.stream-line').first()).toBeVisible()
  const frame = await page.locator('.portrait').boundingBox()
  const start = await name.boundingBox()
  const read = () => art.evaluate(el=>{
    const [x,y] = el.style.translate.split(' ').map(value=>parseFloat(value))
    return [x||0,y||0]
  })
  for (const trigger of [name,portrait]) {
    const distances:number[] = []
    for (const activate of [()=>trigger.click(),()=>trigger.press('Enter'),()=>trigger.press('Space')]) {
      const [x,y] = await read()
      await activate()
      expect(await page.locator('.display [data-letter], .display .hint-rays').count()).toBe(0)
      await page.waitForTimeout(180)
      const [left,top] = await read()
      distances.push(Math.hypot(x-left,y-top))
      expect(Math.abs(left)).toBeLessThan(1.3)
      expect(Math.abs(top)).toBeLessThan(2.2)
      await expect(art).toHaveCSS('transform','none')
      await expect(art).toHaveCSS('scale','none')
    }
    expect(Math.max(...distances)).toBeGreaterThan(.7)
  }
  expect(await name.boundingBox()).toEqual(start)
  expect(await page.locator('.portrait').boundingBox()).toEqual(frame)
  await expect(page).toHaveURL(/\/$/)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(name).toBeDisabled()
  await expect(portrait).toBeDisabled()
  await expect(art).toHaveCSS('translate','none')
})

test('the portrait lifts, tilts and shows the paper grain even at its centre',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  await page.locator('.spread[data-flow]:not([data-boot])').waitFor()
  const frame = page.locator('.portrait')
  const img = frame.locator('.portrait-mark')
  await expect(img).not.toHaveCSS('translate','none')
  const box = (await frame.boundingBox())!
  const yaw = () => img.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m13)
  await frame.hover()
  await expect.poll(()=>img.evaluate(el=>parseFloat(getComputedStyle(el).scale))).toBeGreaterThan(1.03)
  const dust = frame.locator('.ink-dust canvas')
  await expect.poll(()=>dust.evaluate((canvas: HTMLCanvasElement)=>{
    const {width,height} = canvas
    const {data} = canvas.getContext('2d')!.getImageData(0,0,width,height)
    return data.some((value,i)=>i%4 === 3 && value > 127)
  })).toBe(true)
  await frame.hover({position:{x:12,y:12}})
  await expect.poll(yaw).toBeGreaterThan(.05)
  await frame.hover({position:{x:box.width-12,y:12}})
  await expect.poll(yaw).toBeLessThan(-.05)
  expect(await frame.boundingBox()).toEqual(box)
  await page.mouse.move(20,80)
  await expect(img).toHaveCSS('transform','none')
  await expect(img).toHaveCSS('scale','none')
  await expect(dust).toHaveCount(0)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(img).toHaveCSS('translate','none')
  await frame.hover({position:{x:12,y:12}})
  await expect(img).toHaveCSS('transform','none')
  await expect(img).toHaveCSS('scale','none')
  await expect(dust).toHaveCount(0)
})

test('profile icons and letters share the brush and return to rest',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  await page.locator('.spread[data-flow]:not([data-boot])').waitFor()
  for (const frame of await page.locator('#hello .display > span, .byline, .social').all()) {
    const before = await frame.boundingBox()
    await frame.hover()
    await expect(frame.locator('.ink-dust canvas')).toHaveCount(1)
    await expect.poll(()=>frame.locator('[data-letter]').evaluateAll(nodes=>
      Math.max(...nodes.map(el=>-new DOMMatrix(getComputedStyle(el).transform).m42)))).toBeGreaterThan(1)
    expect(await frame.boundingBox()).toEqual(before)
  }
  for (const link of await page.locator('.social').all()) {
    const icon = link.locator('.profile-label svg')
    const lift = () => icon.evaluate(el=>-new DOMMatrix(getComputedStyle(el).transform).m42)
    const clockwise = await link.evaluate(el=>el.matches('.profile-bilibili'))
    const turn = () => icon.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m12)
    const box = await link.boundingBox()
    await link.hover()
    await expect(link.locator('.ink-dust')).toHaveCSS('opacity','0.28')
    await expect.poll(lift).toBeGreaterThan(1.5)
    expect((await turn()) * (clockwise ? 1 : -1)).toBeGreaterThan(.03)
    const mark = (await icon.boundingBox())!
    await page.mouse.move(mark.x+mark.width/2,mark.y+mark.height/2)
    await expect.poll(lift).toBeGreaterThan(3)
    expect((await turn()) * (clockwise ? 1 : -1)).toBeGreaterThan(.06)
    expect(await link.boundingBox()).toEqual(box)
    await page.mouse.move(20,80)
    await expect(icon).toHaveCSS('transform','none')
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.locator('.social').first().hover()
  await expect(page.locator('.profile-label svg').first()).toHaveCSS('transform','none')
  await expect(page.locator('#hello [data-letter], .ink-dust')).toHaveCount(0)
})

test('a fast sweep lets the previous letters and icons settle across different surfaces',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  const start = Date.now()
  await page.clock.install({time:new Date(start)})
  await page.goto('./')
  await page.locator('.spread[data-flow]:not([data-boot])').waitFor()
  await page.clock.pauseAt(new Date(start+60000))
  const hello = page.locator('#hello')
  const point = async (selector:string)=>{
    const box = (await hello.locator(selector).first().boundingBox())!
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
  }
  const lift = (selector:string)=>hello.locator(selector).evaluateAll(nodes=>
    Math.max(0,...nodes.map(el=>-new DOMMatrix(getComputedStyle(el).transform).m42)))
  // Start on a tilted signature and sweep away before the next frame.
  await hello.locator('.byline .profile-mark').evaluate(el=>{ el.style.rotate = '1.5deg' })
  await point('.signature')
  const baseline = await hello.locator('.signature [data-letter]').evaluateAll(nodes=>
    nodes.map(el=>parseFloat(el.style.top)))
  expect(baseline.length).toBeGreaterThan(1)
  expect(Math.max(...baseline) - Math.min(...baseline)).toBeLessThan(.1)
  await point('.display span')
  await page.clock.runFor(32)
  await expect(hello.locator('.byline .ink-dust')).toHaveCount(0)
  for (const [from,to,mark] of [
    ['.display span','.project-stream .stream-line','.display [data-letter]'],
    ['.profile-github a','.profile-bilibili a','.profile-github a svg'],
  ]) {
    await point(from)
    await page.clock.runFor(550)
    const raised = await lift(mark)
    expect(raised).toBeGreaterThan(1)
    await point(to)
    await page.clock.runFor(32)
    expect(await lift(mark)).toBeGreaterThan(raised*.7)
    await page.clock.runFor(260)
    expect(await lift(mark)).toBeLessThan(raised*.2)
  }
  await point('.profile-github a')
  await page.clock.runFor(48)
  await expect(hello.locator('.profile-github .ink-dust')).toHaveCount(1)
  await page.mouse.move(12,12)
  await page.clock.runFor(1500)
  await expect(hello.locator('.ink-dust, [data-letter], [data-ink]')).toHaveCount(0)
})

test('the lamp drifts and lifts like the drawings without moving its hit area or Hello',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const lamp = page.getByRole('button',{name:/台灯/})
  const title = page.locator('.display > span')
  const drawing = lamp.locator('.lamp-art')
  const bead = lamp.locator('.pull circle')
  await page.locator('.spread[data-flow]:not([data-boot])').waitFor()
  const word = (await title.boundingBox())!
  const frame = (await lamp.boundingBox())!
  const art = (await drawing.boundingBox())!
  expect(art.x).toBeGreaterThan(word.x+word.width)
  expect((art.y+art.height-word.y)/word.height).toBeCloseTo(.82,1)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await expect(drawing).not.toHaveCSS('translate','none')
  await lamp.hover({position:{x:5,y:14}})
  await expect.poll(()=>drawing.evaluate(el=>parseFloat(getComputedStyle(el).scale))).toBeGreaterThan(1.03)
  await expect(drawing).not.toHaveCSS('transform','none')
  await expect(lamp.locator('.ink-dust canvas')).toHaveCount(1)
  const start = (await bead.boundingBox())!
  await page.mouse.down()
  await expect.poll(async ()=>(await bead.boundingBox())!.y).toBeGreaterThan(start.y+2)
  expect((await bead.boundingBox())!.x).toBeLessThan(start.x-1)
  await page.mouse.up()
  await expect(bead).not.toHaveAttribute('transform')
  expect(await lamp.boundingBox()).toEqual(frame)
  expect(await title.boundingBox()).toEqual(word)
  await page.mouse.move(20,80)
  await expect(lamp.locator('.ink-dust')).toHaveCount(0)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(drawing).toHaveCSS('translate','none')
  expect(await drawing.boundingBox()).toEqual(art)
})

test('the lamp swings back after a quick tap and can be pulled again mid-swing',async ({browser,baseURL})=>{
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const start = Date.now()
  await page.clock.install({time:new Date(start)})
  await page.goto(baseURL!)
  const lamp = page.locator('.table-lamp')
  await page.locator('.spread[data-flow]:not([data-boot])').waitFor()
  await page.clock.pauseAt(new Date(start+60000))
  const chain = lamp.locator('.pull path')
  const rest = await chain.getAttribute('d')
  const swivel = () => lamp.locator('.pull circle').evaluate((el: SVGCircleElement)=>
    el.transform.baseVal.getItem(0).matrix.e)
  const box = (await lamp.boundingBox())!
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
  await page.clock.runFor(120)
  expect(await swivel()).toBeLessThan(0)
  await page.clock.runFor(260)
  expect(await swivel()).toBeGreaterThan(0)
  await lamp.press('Enter')
  await page.clock.runFor(120)
  expect(await swivel()).toBeLessThan(0)
  await page.clock.runFor(1600)
  await expect(chain).toHaveAttribute('d',rest!)
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await page.close()
})

test('Hello keeps the lamp, portrait, name and links clear of each other in both orientations',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  await page.waitForSelector('.spread[data-flow] .profile')
  for (const [width,height] of [[1920,1080],[1440,900],[820,1024],[390,844],[320,568],[568,320]]) {
    await page.setViewportSize({width,height})
    const fits = await page.locator('#hello .display > span, .table-lamp, .profile > *').evaluateAll(items=>{
      const rects = items.map(el=>el.getBoundingClientRect())
      return rects.every((r,i)=> r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
        rects.slice(i+1).every(s=>r.left>=s.right || r.right<=s.left || r.top>=s.bottom || r.bottom<=s.top))
    })
    expect(fits,width+' × '+height).toBe(true)
  }
})

test('the spread and project sheet share Zpix and load each font once',async ({page})=>{
  const requests: string[] = []
  page.on('request',request=>{
    if (request.resourceType()==='font') requests.push(request.url())
  })
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const row = page.locator('.stream-line').first()
  await expect(row).toBeVisible()
  await expect(row).toHaveCSS('font-family',/^["']?Zpix/)
  await page.locator('[data-project="Regina"] .drawing').click()
  await expect(page.locator('.leaf-caption p')).toHaveCSS('font-family',await row.evaluate(el=>getComputedStyle(el).fontFamily))
  const unused = await page.evaluate(async () => {
    await document.fonts.ready
    return Array.from(document.fonts).filter(face=>face.status!=='loaded')
      .map(face=>[face.family,face.style,face.weight,face.status])
  })
  expect(unused).toEqual([])
  expect(requests).toEqual([...new Set(requests)])
})

test('the illustrated stream preserves the printed copy and wraps around every drawing',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  const response = await page.goto('./')
  const hello = page.locator('#hello')
  const printed = await page.evaluate(html=>{
    const doc = new DOMParser().parseFromString(html,'text/html')
    return Array.from(doc.querySelectorAll('[data-project] p'),el=>el.textContent)
  },await response!.text())
  const projects = hello.locator('[data-project]')
  expect(printed).toEqual(catalogue.map(item=>item.copy))
  await expect(hello.locator('.stream-line').first()).toBeVisible()
  await expect(hello.locator('.profile small svg[aria-hidden=true]')).toHaveCount(4)
  await expect(hello.locator('.profile small')).toHaveText([
    '这是我画的波奇。','这是我的名字。','这是我的 GitHub。','这是我的 B 站。',
  ])
  const typeMatches = await hello.evaluate(section=>{
    const type = (el:Element)=>{
      const {fontFamily,fontSize,fontStyle,fontWeight,color} = getComputedStyle(el)
      return [fontFamily,fontSize,fontStyle,fontWeight,color].join('/')
    }
    const copy = type(section.querySelector('.stream-line')!)
    return Array.from(section.querySelectorAll('.profile small')).every(el=>type(el)===copy)
  })
  expect(typeMatches).toBe(true)
  await expect(hello.locator('.stream-line').first()).toHaveCSS('font-family',/^["']?Zpix/)
  await expect(hello.locator('.stream-line em').first()).toHaveCSS('font-family',/^["']?Lora/)
  const readingFaces = await page.evaluate(async () => {
    const font = '450 16px "Zpix"'
    const samples = ['这是我画的波奇。','AMOLED','ESP32-C6','1080 × 1240','1.69']
    return Promise.all(samples.map(async text => (await document.fonts.load(font,text)).length))
  })
  expect(readingFaces).toEqual([1,1,1,1,1])
  await expect(hello.locator('a')).toHaveCount(3)
  await expect(projects.locator('em')).toHaveText([
    'Chappie-Core','Monica','Rachel','Phoebe','Rebecca','Regina','E-pico',
    'Chappie-II','A-Pocket','Peak-T2','E-LCD2','Lucy','Ruby','RidgeDash','Hollow Knight Movement','M.2 Core',
  ])
  expect(printed.join(' ')).not.toMatch(/\b(she|he|her|him|his|hers)\b/i)
  await expect(hello.locator('[data-project="Monica"] p')).toContainText('AMOLED')
  await expect(hello.locator('[data-project="Lucy"] p')).toContainText('WinUI 3')
  for (const name of ['Rachel','Phoebe','Chappie-II','Peak-T2','E-pico']) {
    await expect(hello.locator('[data-project="'+name+'"] img')).toHaveAttribute('src',/axonometric/)
  }

  await projects.locator('img').evaluateAll(images=>Promise.all(images.map(image=>{
    const img = image as HTMLImageElement
    img.loading = 'eager'
    return img.decode()
  })))
  for (const [width,height] of [[1024,680],[1037,680],[1092,600],[1145,545],[1180,780],[1200,780],[1280,720],[1440,900],[1920,1080],
    [960,600],[820,1024],[690,600],
    [390,844],[320,568],[480,320],[520,320],[568,320]]) {
    await page.setViewportSize({width,height})
    await expect.poll(()=>hello.evaluate(section=>{
      const art = Array.from(section.querySelectorAll('.drawing'),el=>el.getBoundingClientRect())
      const bounds = section.querySelector('.spread')!.getBoundingClientRect()
      const blocked = Array.from(section.querySelectorAll('.portrait,.signature,.profile-mark,.profile small,.profile small svg'),
        el=>el.getBoundingClientRect())
      const rows = Array.from(section.querySelectorAll('.stream-line'),el=>({
        rect:el.getBoundingClientRect(),text:el.textContent,
      }))
      const errors = rows.filter(({rect:r})=>{
        return r.left < bounds.left || r.right > bounds.right+1 || r.bottom > bounds.bottom+1 ||
          blocked.some(b=>b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top)
      }).map(row=>row.text)
      if (blocked.some(r=>r.left < bounds.left || r.right > bounds.right+1)) errors.push('clipped profile')
      // Transparent corners are part of the measure. Check the actual SVG
      // strokes independently of the silhouette used by the typesetter.
      const images = section.querySelectorAll<HTMLImageElement>('.drawing img')
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d',{willReadFrequently:true})!
      let wrapped = 0
      art.forEach((box,i)=>{
        const inside = rows.filter(({rect:r})=>
          box.left < r.right && box.right > r.left && box.top < r.bottom && box.bottom > r.top)
        if (!inside.length) return
        wrapped++
        canvas.width = Math.ceil(box.width)
        canvas.height = Math.ceil(box.height)
        ctx.drawImage(images[i],0,0,box.width,box.height)
        for (const {rect:r,text} of inside) {
          const pixels = ctx.getImageData(Math.floor(r.x-box.x)-1,Math.floor(r.y-box.y)-1,
            Math.ceil(r.width)+3,Math.ceil(r.height)+3).data
          if (pixels.some((alpha,j)=>j%4===3 && alpha>0)) errors.push(text+' on '+images[i].src)
        }
      })
      if (section.clientWidth >= 1024) {
        if (wrapped < 3) errors.push('unused drawing corners')
        const last = section.querySelector('[data-project="Monica"] .stream-line:last-child')!.getBoundingClientRect()
        const next = section.querySelector('[data-project="Regina"] .stream-line')!.getBoundingClientRect()
        if (next.top-last.bottom > last.height*1.5) errors.push('gap between Monica and Regina')
        const lead = section.querySelector('[data-project="Rebecca"] .stream-line')!.getBoundingClientRect()
        const signature = section.querySelector('.signature')!.getBoundingClientRect()
        if (lead.left >= signature.left || lead.top < signature.bottom) errors.push('Rebecca below signature')
        // Leave room for the ink, without excluding the entire profile rectangle.
        const portrait = section.querySelector('.portrait')!.getBoundingClientRect()
        const caption = section.querySelector('.portrait-note')!
        if (caption.clientHeight < 1.8*parseFloat(getComputedStyle(caption).lineHeight))
          errors.push('portrait caption lost its line break')
        for (const note of [caption,section.querySelector('.name-note')!]) {
          const text = note.getBoundingClientRect()
          const arrow = note.querySelector('svg')!.getBoundingClientRect()
          const em = parseFloat(getComputedStyle(note).fontSize)
          if (Math.abs(arrow.left-text.right) > .35*em || arrow.top < text.top-.2*em ||
            arrow.top > text.top+.7*em) errors.push(note.className+' arrow detached')
        }
        if (!rows.some(({rect:r})=>r.left < signature.left && r.right > signature.left &&
          r.bottom > portrait.bottom && r.bottom <= signature.top)) errors.push('gap above signature')
        if (!rows.some(({rect:r})=>r.top < signature.bottom && r.bottom > signature.top &&
          r.left >= signature.right && r.left < signature.right+1.5*r.height)) errors.push('gap beside signature')
      }
      const drawing = (name:string)=>section.querySelector('[data-project="'+name+'"] .drawing')!.getBoundingClientRect()
      const ruby = drawing('Ruby'), ridge = drawing('RidgeDash')
      if (section.clientWidth >= 1024) {
        if (drawing('Regina').width <= drawing('Rachel').width ||
          drawing('A-Pocket').width <= drawing('Lucy').width) errors.push('drawing proportions')
        if (section.clientWidth >= 1392) {
          const end = section.querySelector('[data-project="Regina"] .stream-line:last-child')!.getBoundingClientRect()
          const peak = section.querySelector('[data-project="Peak-T2"] .stream-line')!.getBoundingClientRect()
          const link = section.querySelector('.profile-github .profile-mark')!.getBoundingClientRect()
          if (peak.top < link.bottom || peak.top >= end.bottom || peak.right >= end.left)
            errors.push('Peak-T2 should start below GitHub beside the end of Regina')
        }
        const copy = Array.from(section.querySelectorAll('[data-project="Ruby"] .stream-line'))
        const lines = copy.map(el=>el.getBoundingClientRect())
        if (lines[0].bottom >= ruby.top || lines.at(-1)!.top <= ruby.bottom ||
          lines.some(r=>r.bottom > ruby.top+ruby.height*.25 && r.top < ruby.bottom-ruby.height*.25))
          errors.push('Ruby should interrupt the paragraph')
        // The two sides of a broken line share a baseline. Leave the spaces
        // between the legs clear, even if there is room for a few characters.
        const split = lines.filter((line,i)=>i && Math.abs(line.y-lines[i-1].y)<1 &&
          line.left > lines[i-1].right && line.bottom > ruby.top && line.top < ruby.bottom)
        if (!split.length || split.length > 2) errors.push('Ruby wrap')
        const pause = lines.findIndex(r=>r.top > ruby.top+ruby.height*.5)
        if (pause <= 0 || !/[。！？，、]$/.test(copy[pause-1].textContent!)) errors.push('word split across Ruby')
      }
      if (section.clientWidth >= 576) {
        const board = drawing('E-pico')
        const first = section.querySelector('[data-project="E-pico"] .stream-line')!.getBoundingClientRect()
        if (first.top < ruby.bottom || board.top < ruby.bottom || board.left >= ruby.right ||
          board.right <= ruby.left) errors.push('E-pico below Ruby')
      }
      if (ruby.height <= drawing('Rebecca').height) errors.push('Ruby')
      if (section.clientWidth >= 1024 && (ridge.right >= ruby.left || ridge.top >= ruby.bottom ||
          ridge.top <= drawing('Peak-T2').bottom)) errors.push('RidgeDash beside Ruby')
      if (art.some((a,i)=>art.slice(i+1).some(b=>a.left < b.right && a.right > b.left &&
          a.top < b.bottom && a.bottom > b.top))) errors.push('overlapping drawings')
      if (section.scrollWidth > section.clientWidth) errors.push('overflow')
      return errors
    }),{message:width+' × '+height}).toEqual([])
    expect(await hello.locator('[data-project] p').allTextContents()).toEqual(printed)
  }
})

test('Lucy and RidgeDash keep the window when the screen is hidden',async ({page})=>{
  await page.goto('./')
  const windows = await page.locator('[data-project="Lucy"] img, [data-project="RidgeDash"] img')
    .evaluateAll(images=>images.map(image=>(image as HTMLImageElement).src))
  expect(windows).toHaveLength(2)
  for (const url of windows) {
    await page.goto(url)
    const screen = page.locator('[data-part="screen"]')
    await expect(screen).toBeVisible()
    await page.evaluate(()=>{ location.hash = 'hardware' })
    await expect(screen).toBeHidden()
    await expect(page.locator('[data-part="window-controls"]')).toBeVisible()
  }
})

test('artwork floats and tilts while type rests until brushed',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  await page.locator('.spread[data-flow]:not([data-boot])').waitFor()
  const hello = page.locator('#hello')
  const row = hello.locator('[data-project="Rachel"] .stream-line').first()
  await expect(row).toBeVisible()
  const text = await row.textContent()
  const initial = await row.boundingBox()
  const drawing = hello.locator('[data-project="Monica"] .drawing .illustration')
  await expect(drawing).not.toHaveCSS('translate','none')
  const pose = await drawing.boundingBox()
  await expect.poll(()=>drawing.boundingBox()).not.toEqual(pose)
  expect(await row.boundingBox()).toEqual(initial)
  await expect(row).toHaveCSS('transform','none')
  await row.hover()
  await expect(hello.locator('.spread > .ink-dust canvas')).toHaveCount(1)
  const grain = hello.locator('.spread > .ink-dust')
  await expect(grain).toHaveCSS('opacity','0.28')
  await expect(grain).toHaveCSS('pointer-events','none')
  const level = (el: Element) => Number(getComputedStyle(el).zIndex)
  expect(await grain.evaluate(level)).toBeGreaterThan(await row.evaluate(level))
  await expect(row).not.toHaveCSS('transform','none')
  await page.mouse.down()
  await page.mouse.move(initial!.x+initial!.width,initial!.y+28,{steps:6})
  await page.mouse.up()
  expect(await page.evaluate(()=>getSelection()?.toString())).toBe('')
  const rebecca = hello.locator('[data-project="Rebecca"] .stream-line').first()
  await rebecca.hover()
  await expect(grain).toHaveCSS('opacity','0.28')
  await expect(rebecca).not.toHaveCSS('transform','none')
  for (const frame of await hello.locator('.byline,.social,[data-project="Monica"] .drawing').all()) {
    const mark = frame.locator(':scope > :first-child')
    const box = (await frame.boundingBox())!
    await expect(mark).not.toHaveCSS('translate','none')
    if (await mark.locator('small').count()) {
      const note = (await mark.locator('small').boundingBox())!
      await page.mouse.move(note.x+note.width/2,note.y+note.height/2)
      await expect.poll(()=>mark.evaluate(el=>parseFloat(getComputedStyle(el).scale))).toBeGreaterThan(1.02)
    }
    await frame.hover({position:{x:box.width*.16,y:box.height*.5}})
    await expect.poll(()=>mark.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m13)).toBeGreaterThan(.04)
    expect(await frame.boundingBox()).toEqual(box)
    await page.mouse.move(8,30)
  }
  await expect(row).toHaveCSS('transform','none')
  await expect(row).toHaveText(text!)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(drawing).toHaveCSS('translate','none')
  await row.hover()
  await expect(row).toHaveCSS('transform','none')
  await expect(hello.locator('.ink-dust')).toHaveCount(0)
})

test('Hello remains readable without JavaScript',async ({browser,baseURL})=>{
  const page = await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}})
  await page.goto(baseURL!)
  const hello = page.locator('#hello')
  await expect(hello.locator('[data-project] p').first()).toHaveText(catalogue[0].copy)
  await expect(hello.locator('[data-project]')).toHaveCount(16)
  await expect(hello.locator('[data-project] p').last()).toContainText('M.2 Core')
  await expect(hello.locator('.drawing .cross-frame').first()).toBeHidden()
  await expect(hello.locator('.drawing img').first()).toHaveCSS('opacity','1')
  await expect(hello.getByRole('link',{name:'GitHub'})).toBeVisible()
  await page.close()
})
