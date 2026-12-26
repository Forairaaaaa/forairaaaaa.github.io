import {
  layoutNextRichInlineLineRange, materializeRichInlineLineRange, prepareRichInline,
  type RichInlineLineRange,
} from '@chenglou/pretext/rich-inline'
import { gsap } from 'gsap'
import { Spring } from './float'
import { paperBrush, type PrintedPiece } from './paper-brush'
import { reduced } from './preferences'

// Desktop art direction, in hundredths of the sheet width. The first drawings
// sit around the profile. Further down, each drawing travels with its paragraph
// as the length of the preceding copy changes.
const drawings: Record<string, {column:number, x:number, width:number, top?:number, lead?:number}> = {
  'Chappie-Core': {column:0, x:1.8, width:11.25, top:9.85},
  Monica: {column:1, x:46.4, width:11.7, top:13.3},
  Rachel: {column:2, x:65.9, width:12.8, top:26.25},
  Phoebe: {column:3, x:87.9, width:8.5, top:23.5},
  Rebecca: {column:0, x:1.65, width:11.7, lead:4},
  Regina: {column:1, x:43.62, width:14.67, lead:3, top:27.48},
  'E-pico': {column:2, x:47.15, width:10.15, lead:1},
  'Chappie-II': {column:3, x:76.4, width:8.9},
  'A-Pocket': {column:0, x:11.4, width:14.65},
  'Peak-T2': {column:1, x:26.82, width:8.3},
  'E-LCD2': {column:3, x:87.45, width:10.55},
  Lucy: {column:0, x:2.9, width:11.45, lead:2},
  Ruby: {column:2, x:46.2, width:29.3, lead:2.86},
  RidgeDash: {column:1, x:27.55, width:16.7},
  'Hollow Knight Movement': {column:1, x:22.5, width:10.75, lead:1},
  'M.2 Core': {column:3, x:74.45, width:11.15, lead:3},
}

// Horizontal sections of the projected artwork, in % of its SVG viewBox.
// Keeping these few silhouette points with the layout lets the first pass
// wrap around the ink even when a drawing is still loading below the fold.
type Section = [height: number, left: number, right: number]
const contours: Record<string, Section[]> = {
  'Chappie-Core': [[2,65,73],[13,13,96],[22,2,98],[77,2,98],[88,6,85],[98,27,34]],
  Monica: [[2,46,55],[29,19,96],[44,5,98],[54,2,96],[72,3,80],[78,18,74],[98,46,54]],
  Rachel: [[2,30,38],[10,9,75],[25,2,96],[72,2,98],[81,10,98],[98,78,85]],
  Phoebe: [[1,22,34],[12,14,97],[26,3,97],[79,3,97],[87,23,96],[98,83,94]],
  Rebecca: [[1,52,56],[16,2,96],[20,2,98],[81,2,98],[98,39,46]],
  Regina: [[2,80,87],[10,56,96],[27,3,96],[56,2,98],[77,2,88],[98,11,18]],
  'E-pico': [[3,15,19],[48,2,95],[54,9,98],[66,13,96],[96,60,85]],
  'Chappie-II': [[1,27,34],[10,12,81],[28,2,98],[78,2,98],[87,15,97],[98,77,85]],
  'A-Pocket': [[3,64,72],[33,19,97],[47,2,98],[57,2,94],[66,3,80],[97,28,35]],
  'Peak-T2': [[1,66,74],[7,29,97],[12,3,97],[88,3,97],[99,24,31]],
  'E-LCD2': [[2,73,77],[40,2,95],[53,4,98],[61,8,96],[89,21,31],[97,23,26]],
  Ruby: [[2,43,46],[7.8,36,46],[8,36,77],[17,29,80],[19,27,95],[23,22,95],[24,7,95],[40,2,95],[67,16,98],[78,15,98],[80,37,51],[93,42,48],[98,43,46]],
  'M.2 Core': [[2,70,76],[31,3,88],[39,2,90],[62,11,98],[71,15,89],[97,26,31]],
}

interface Obstacle {
  x: number
  y: number
  w: number
  h: number
  contour?: Section[]
  caption?: boolean
  gap?: number
}

// Intersect the whole line band with both sides of the silhouette. A corner
// between two baselines must still displace the type on either side of it.
function inkEdges(box: Obstacle, top: number, bottom: number) {
  const {x,y,w,h,contour} = box
  if (!contour) return [x,x+w]
  const from = (top-y)*100/h, to = (bottom-y)*100/h
  let left = 100, right = 0
  for (let i=1; i<contour.length; i++) {
    const [y0,l0,r0] = contour[i-1], [y1,l1,r1] = contour[i]
    if (y0>to || y1<from) continue
    for (const cut of [Math.max(y0,from),Math.min(y1,to)]) {
      const t = (cut-y0)/(y1-y0)
      left = Math.min(left,l0+(l1-l0)*t)
      right = Math.max(right,r0+(r1-r0)*t)
    }
  }
  if (left<right) return [x+w*left/100,x+w*right/100]
}

export async function helloStream(page: HTMLElement) {
  await document.fonts.ready
  const sheet = page.querySelector<HTMLElement>('.spread')!
  const stream = sheet.querySelector<HTMLElement>('.project-stream')!
  const style = getComputedStyle(stream)
  const scale = Number(style.getPropertyValue('--copy-scale'))
  const tracking = Number(style.getPropertyValue('--copy-tracking'))
  const font = style.getPropertyValue('--copy-weight') + ' ' + 100*scale + 'px ' + style.fontFamily
  const titleFont = 'italic 700 100px ' + getComputedStyle(stream.querySelector('em')!).fontFamily
  const englishScale = Number(style.getPropertyValue('--english-scale'))
  const englishFont = '400 ' + 100*englishScale + 'px ' + style.getPropertyValue('--english')
  // In Departure Mono the ellipsis, hyphen and letters share one advance.
  const cell = layoutNextRichInlineLineRange(prepareRichInline([{text:'…',font:englishFont}]),1000)!.width
  const segmenter = new Intl.Segmenter('zh-CN',{granularity:'word'})
  function prepare(node: HTMLElement) {
    const runs = Array.from(node.childNodes, part => ({
      text:part.textContent!, font:part.nodeName === 'EM' ? titleFont : font,
      letterSpacing: part.nodeName === 'EM' ? 0 : 100*scale*tracking,
      break:part instanceof HTMLElement ? 'never' as const : 'normal' as const,
    }))
    // Prefer whole words where the drawings leave only a few characters per line.
    const words = runs.map(run=>new Set(Array.from(segmenter.segment(run.text),p=>p.index+p.segment.length)))
    const body = node.dataset.copyEn!
    const english = {
      text:prepareRichInline([runs[0],{text:body,font:englishFont}]),
      source:runs[0].text+body,
    }
    return {node, runs, words, text:prepareRichInline(runs), source:node.textContent!, english}
  }
  const projects = Array.from(stream.querySelectorAll<HTMLElement>('[data-project]'), (item,index) => ({
    index, name:item.dataset.project!, image:item.querySelector('img')!, copy:prepare(item.querySelector('p')!),
    sway:new Spring(0), lift:new Spring(0),
  }))
  // In the spread E-pico follows Ruby down the same column. Keep the
  // catalogue order for the menu and the original single-column view.
  const board = projects.find(p=>p.name === 'E-pico')!
  const core = projects.find(p=>p.name === 'Chappie-Core')!
  const pager = projects.find(p=>p.name === 'Regina')!
  const robot = projects.find(p=>p.name === 'Ruby')!
  const spreadOrder = projects.flatMap(p=>p === board ? [] : p === robot ? [p,board] : [p])
  // Place Hollow's window before composing Lucy around its left edge.
  const terminal = projects.find(p=>p.name === 'Lucy')!
  const desktopOrder = projects.filter(p=>p !== terminal).map(p=>p === board ? robot : p === robot ? board : p)
  desktopOrder.push(terminal)
  const brush = paperBrush()
  let lines: PrintedPiece[] = []
  let em = 1, origin = 0
  let redraw: (() => void) | undefined

  function typeset() {
    const passages: Array<(english:boolean) => void> = []
    const css = getComputedStyle(stream)
    const unit = sheet.clientWidth / 100
    em = parseFloat(css.fontSize)
    origin = sheet.offsetTop
    const size = em / unit
    const leading = size*1.34
    const columns = Number(css.getPropertyValue('--columns'))
    // Keep the portrait, links, captions and plates in sheet coordinates.
    const spread = sheet.getBoundingClientRect()
    const portrait = sheet.querySelector<HTMLElement>('.portrait')!
    // The portrait's optical offset leaves the measure of both columns intact.
    const portraitLeft = parseFloat(getComputedStyle(portrait).left)/unit
    const github = sheet.querySelector<HTMLElement>('.profile-github')!
    const obstacles: Obstacle[] = Array.from(sheet.querySelectorAll<HTMLElement>('.display span, .profile > *'), el => {
      const r = el.getBoundingClientRect()
      // Reserve the printed word or icon, independent of the larger hit area.
      const h = el.querySelector<HTMLElement>('.profile-mark')?.offsetHeight ?? r.height
      const pad = el.closest('.display') ? h*.1 : 0
      const x = el === portrait ? portraitLeft : (r.x-spread.x)/unit
      return {x, y:(r.y+pad-spread.y)/unit, w:r.width/unit, h:(h-2*pad)/unit,
        gap:el===github && columns===4 ? 1 : undefined}
    })
    // A caption can sit outside its subject. Reserve the two separately
    // at rest, independent of the mark's animated tilt and translation.
    for (const note of sheet.querySelectorAll<HTMLElement>('.portrait-note, .name-note')) {
      let x = 0, y = 0
      for (let el: HTMLElement | null = note; el && el !== sheet; el = el.offsetParent as HTMLElement | null) {
        x += el.offsetLeft
        y += el.offsetTop
      }
      obstacles.push({x:x/unit, y:y/unit, w:note.offsetWidth/unit, h:note.offsetHeight/unit, caption:true})
      if (columns === 4 && note.classList.contains('portrait-note')) {
        const arrow = getComputedStyle(note.querySelector('svg')!)
        const width = parseFloat(arrow.width)
        obstacles.push({
          x:(x+note.offsetWidth-parseFloat(arrow.right)-width)/unit, y:(y+parseFloat(arrow.top))/unit,
          w:width/unit, h:parseFloat(arrow.height)/unit, caption:true,
        })
      }
    }
    const githubTop = github.offsetTop/unit
    const githubBottom = githubTop + github.querySelector<HTMLElement>('.profile-mark')!.offsetHeight/unit
    const underPortrait = (portrait.offsetTop+portrait.offsetHeight)/unit
    const besideName = sheet.querySelector<HTMLElement>('.byline')!.getBoundingClientRect()
    const nameLeft = (besideName.left-spread.left)/unit
    const nameRight = (besideName.right-spread.left)/unit
    const profileEnd = Math.max(...obstacles.map(box=>box.y+box.h))
    let end = profileEnd
    function plate(image: HTMLImageElement, x:number, y:number, w:number) {
      const h = w * Number(image.getAttribute('height')) / Number(image.getAttribute('width'))
      image.closest<HTMLElement>('.drawing')!.style.cssText = `left:${x}%;top:${y}cqw;width:${w}%`
      const name = image.closest<HTMLElement>('[data-project]')!.dataset.project!
      const contour = contours[name]
      // Keep the same clearance on both sides of Peak's near-vertical edges.
      const gap = contour && name !== 'Peak-T2' ? .84 : 1.16
      obstacles.push({x,y,w,h,contour,gap})
      end = Math.max(end,y+h)
      return y+h
    }
    // Peak can start below GitHub while Regina finishes on the right.
    // Their common gutter only lasts until the last line beside the pager.
    const underLink = githubBottom + .65*size
    const seam = 35.65
    let reginaEnd = 0, besidePeak = true
    let rubyFoot = Infinity, boardBottom = Infinity, boardEnd = Infinity
    function margins(column:number, y:number, height = leading) {
      if (columns === 1) return [5.5,94.5]
      const upper = Math.max(0,Math.min(1,(34-y)/13))
      const foot = Math.max(0,Math.min(1,(y-50)/11))
      const shoulder = Math.max(0,1-Math.abs(y-37)/6)
      const sweep = Math.max(0,Math.min(1,(y-36)/8.5))
      const edges = columns === 4
        ? [y<34 ? 2.6 : 3.6, 26.5, 50.5+7.5*upper+1.2*shoulder-4.5*sweep+1.5*foot, 75.2+1.6*upper+1.1*foot,96.6]
        : [4,50,96]
      const gap = 1.16*size
      let left = edges[column] + (column ? gap : 0)
      let right = edges[column+1] - (column+1 < columns ? gap : 0)
      if (columns === 4 && column === 0) {
        const atPeak = 45 + Math.max(0,size-.98)*50
        right += .9*Math.max(0,1-Math.abs(y-atPeak)/8.5)
      }
      // The entire row must clear Ruby's closing lines before it can follow the leg.
      if (column === 1 && y+height <= rubyFoot) {
        const alongLeg = Math.max(0,Math.min(1,(y-rubyFoot+15)/9))
        right += 3.9*alongLeg
      }
      if (y > boardBottom-leading) {
        const flare = Math.min(1,(y+leading-boardBottom)/(leading*3.5))
        if (column === 1) right += 5.2*flare
        if (column === 2) left += 5.2*flare
      }
      if (y >= boardEnd && column === 1) right += 10.4
      if (y > rubyFoot-leading*.45) {
        const bend = Math.max(0,1-Math.abs(y-rubyFoot-5)/7)
        if (column === 2) right -= 2.1+1.55*bend
        if (column === 3) left -= 2.1+1.55*bend
      }
      if (columns === 4 && column === 1 && y >= githubTop) {
        if (!reginaEnd) {
          const drop = Math.max(0,(y-githubBottom)/leading)
          const inset = besidePeak ? size*(1-.32*Math.min(drop,2)) : size-drop*3.24
          left = Math.max(left,seam+inset)
        } else if (y < reginaEnd-.27*size) {
          const depth = Math.max(0,(y-underLink)/leading)
          right = Math.min(right,seam-size*(.87+.15*depth))
        }
      }
      // The two shoulders taper independently towards the signature.
      if (columns === 4 && y > underPortrait && y < githubTop) {
        const depth = githubTop-underPortrait
        if (column === 0) {
          const curve = Math.sin(Math.PI*(y-underPortrait)/depth)
          left -= .7*curve
          right = Math.min(right,nameLeft-gap+4.6-5.6*curve)
        } else if (column === 1) {
          const curve = Math.sin(Math.PI*(y+leading*.5-underPortrait)/depth)
          left = Math.max(left,nameRight+gap+4.9*(1-curve))
        }
      }
      return [left,right]
    }

    function measure(column: number, y: number, first: boolean, drawing?: Obstacle) {
      const height = first ? 1.48*size : leading
      let [a,b] = margins(column,y,height)
      let clear = y + height
      let leftCut = false, rightCut = false
      let divider: number[] | undefined
      for (const box of obstacles) {
        const pad = size * (box.caption ? .32 : box.contour || columns === 4 ? .27 : .36)
        if (y+height+pad <= box.y || y >= box.y+box.h+pad) continue
        const edges = inkEdges(box,y-pad,y+height+pad)
        if (!edges) continue
        const [left,right] = edges
        const space = size * (box.gap ?? 1.16)
        if (left >= b+space || right <= a-space) continue
        clear = Math.min(clear,box.y+box.h+pad)
        if (box === drawing) {
          divider = [left-space,right+space]
          continue
        }
        if (left-a > b-right) {
          b = left-space
          rightCut = true
        } else {
          a = right+space
          leftCut = true
        }
      }
      const row = {a,b,y,height,clear,leftCut,rightCut}
      if (!divider) return [row]
      // Keep a shared baseline across the drawing. Omit narrow slivers
      // and the holes inside the body so neither becomes a column of its own.
      return [
        {...row, b:divider[0], rightCut:true},
        {...row, a:divider[1], leftCut:true},
      ].filter(slot=>slot.b-slot.a >= 5.6*size)
    }

    // Keep several possible endings per line. A long model number or handle
    // can otherwise leave a deep notch in the preceding line.
    function compose({runs,text,words}: ReturnType<typeof prepare>, column: number, y: number) {
      type Row = ReturnType<typeof measure>[number] & {range: RichInlineLineRange}
      type Draft = {cost: number, rows: Row[]}
      let drafts: Draft[] = [{cost:0, rows:[]}]
      const drawing = columns === 4 && text === robot.copy.text
        ? obstacles.find(box=>box.contour === contours.Ruby) : undefined
      const gapStart = drawing ? drawing.y + leading*.5 : Infinity
      const gapEnd = drawing ? drawing.y + drawing.h - leading : Infinity
      let slots: ReturnType<typeof measure> = []
      for (;;) {
        // Let one line run across the ears, then resume on either side
        // of the front paw. Keep the whole body free of stray fragments.
        if (y > gapStart) y = Math.max(y,gapEnd)
        if (!slots.length) slots = measure(column,y,!drafts[0].rows.length,drawing)
        const box = slots.shift()
        if (!box) { y += leading; continue }
        const width = (box.b-box.a)/size
        if (width < 3.5 && y < end+leading) { y = box.clear; continue }
        const split = slots.length > 0
        const beforeDrawing = !split && y <= gapStart && y+box.height > gapStart
        const next = new Map<string,Draft>()
        let best: Draft | undefined
        for (const draft of drafts) {
          const start = draft.rows.at(-1)?.range.end
          let limit = Math.max(2,width)*100
          for (let i=0; i<(drawing ? 6 : 4); i++) {
            const range = layoutNextRichInlineLineRange(text,limit,start)
            if (!range) break
            if (y < end+leading && (range.end.graphemeIndex || range.width > limit+.1)) break
            const last = range.end.itemIndex === runs.length
            const length = range.width/100
            // Allow the small amount of extra tracking applied to full rows.
            const slack = Math.max(0,width-length*1.035)
            const shortfall = Math.max(0,Math.min(width*.6,6)-length)
            let cost = draft.cost + (last ? 2*shortfall**2 : slack**2)
            if ((beforeDrawing || split) && length < 4.5) cost += 45
            if (last) {
              if (!best || cost < best.cost) best = {cost,rows:[...draft.rows,{...box,range}]}
              break
            }
            const key = [range.end.itemIndex,range.end.segmentIndex,range.end.graphemeIndex].join('/')
            if (cost < (next.get(key)?.cost ?? Infinity)) next.set(key,{cost,rows:[...draft.rows,{...box,range}]})
            limit = range.width-1
            if (limit < 250) break
          }
        }
        if (best) return best.rows
        if (!next.size) {
          // Past the last obstacle there is nothing more to clear.
          if (y >= end+leading) return drafts[0].rows
          if (!slots.length) y = box.clear
          continue
        }
        // Score each distinct ending once. A word break is useful in
        // a short line, a phrase break at the paw and a pause above the body.
        if (columns === 4) for (const draft of next.values()) {
          const range = draft.rows.at(-1)!.range
          const part = materializeRichInlineLineRange(text,range).fragments.at(-1)!
          const boundary = words[part.itemIndex].has(part.sourceEnd)
          if (!drawing) {
            if (!boundary) draft.cost += width < 8 ? 4 : 1.55
            continue
          }
          const tail = part.text.trimEnd()
          const after = runs[part.itemIndex].text.slice(part.sourceEnd)
          if (!/[。！？，、]$/.test(tail)) {
            if (beforeDrawing) draft.cost += 100
            if (split) draft.cost += /[的了]$/.test(tail) ? 3 : 28
          }
          if (/[a-z]$/i.test(tail)) draft.cost += 5
          if (!boundary || /^.[。！？，、]/.test(after)) draft.cost += split ? 25 : 3
        }
        const settle = beforeDrawing || (split && y > gapStart)
        const count = settle ? 1 : drawing ? 18 : 6
        drafts = Array.from(next.values()).sort((a,b)=>a.cost-b.cost).slice(0,count)
        if (!slots.length) y += box.height
      }
    }

    function passage(copy: ReturnType<typeof prepare>, column:number, top:number) {
      let rows = compose(copy,column,top)
      // If the two would run side by side for too long, give Regina the
      // full measure over a few lines and let Peak follow underneath.
      if (columns === 4 && copy === pager.copy && (rows.at(-1)?.y ?? top) > underLink+4*leading) {
        besidePeak = false
        rows = compose(copy,column,top)
      }
      // The Chinese edition determines every line slot and the next plate's
      // position. The English excerpt can end early but cannot add a row.
      const lastRow = rows.at(-1)
      if (!lastRow) return top
      end = Math.max(lastRow.y + lastRow.height,end)
      passages.push(english => print(copy,column,rows,english))
      return lastRow.y + lastRow.height + .68*size
    }

    function print(copy: ReturnType<typeof prepare>, column: number, rows: ReturnType<typeof compose>, english: boolean) {
      const {node} = copy
      const {text,source} = english ? copy.english : copy
      const content = document.createDocumentFragment()
      const lastRow = rows.at(-1)
      const bodySize = size*(english ? englishScale : scale)
      let offset = 0, previous = 0
      let cursor: RichInlineLineRange['end'] | undefined
      for (const [i,box] of rows.entries()) {
        const {a,b,y,height,leftCut,rightCut} = box
        let range = box.range
        let clipped = false
        if (english) {
          const limit = (b-a)/size*100
          const next = layoutNextRichInlineLineRange(text,limit,cursor)
          if (!next) break
          clipped = box === lastRow && next.end.itemIndex < 2
          range = next
          if (clipped) range = layoutNextRichInlineLineRange(text,limit-cell,cursor)!
          else if (next.end.graphemeIndex) {
            // Only hyphenate when an entire slot is narrower than the word.
            const point = source.slice(offset).match(/^ ?(develop|castel|specifi|thumb)/)?.[1].length
            const count = Math.min(point ?? Infinity,next.end.graphemeIndex-2)
            range = layoutNextRichInlineLineRange(text,(count+.5)*cell,cursor)!
          }
          cursor = range.end
        }
        const row = document.createElement('span')
        row.className = 'stream-line'
        const line = materializeRichInlineLineRange(text,range)
        const tail = line.fragments.at(-1)!
        if (clipped) {
          // Leave a clean ending instead of e.g. “FASTSHIFT’s X-…” or “motor, a…”.
          const value = tail.text.trimEnd()
          tail.text = value.replace(/ (?:\S+-|a|an|the|I)$/, '').replace(/[.,:;!?-]+$/, '')+'…'
          line.width += (tail.text.length-value.length)*cell
        } else if (english && line.end.graphemeIndex) {
          // Keep the visible hyphen out of the original word in the DOM.
          line.width += cell
          row.dataset.hyphen = ''
        }
        for (const part of line.fragments) {
          if (part.gapBefore) row.append(' ')
          if (part.itemIndex !== 0) row.append(part === tail ? part.text.trimEnd() : part.text)
          else {
            const accent = document.createElement('em')
            accent.textContent = part.text
            row.append(accent)
          }
        }
        const length = line.width*size/100
        const remaining = b-a-length
        const last = box === lastRow || (english && line.end.itemIndex === 2)
        const bodyLength = row.textContent.length-(row.querySelector('em')?.textContent.length ?? 0)
        const extra = bodyLength ? Math.min(english ? .018 : last ? .014 : .046,Math.max(0,remaining)/(bodyLength*bodySize)) : 0
        const w = length + extra*bodyLength*bodySize
        // Pull the line at the portrait corner towards the caption.
        // The two halves of a split line lean towards the same stroke.
        let align = leftCut === rightCut ? .3 : leftCut ? .35 : .14
        if (!offset) align = columns === 4 && copy === core.copy ? .33 : 0
        else if (columns === 4 && column === 0 && y < underPortrait && y+height > underPortrait && rightCut) align = .74
        else if (rows[i+1]?.y === y) align = .7
        else if (rows[i-1]?.y === y) align = .18
        // Bring the last line back in under the signature or the circuit boards.
        if (last && columns === 4 && ((column === 1 && y > underPortrait && y < githubTop) ||
          (column >= 2 && y > rubyFoot)))
          previous = Math.min(previous,a+.25*size)
        const x = last ? Math.max(a,Math.min(b-w,previous)) : a+(b-a-w)*align
        previous = x
        row.style.cssText = `left:${x}%;top:${y}cqw;letter-spacing:${(english ? 0 : tracking)+extra}em`
        // A wrap at a hyphen keeps the original word intact for readers.
        if (source[offset] === ' ') {
          content.append(' ')
          offset++
        }
        offset += row.textContent.length
        content.append(row)
        lines.push({node:row, left:x/size, edge:(x+w)/size, y:(y+height/2)/size,
          push:new Spring(0), turn:new Spring(0)})
      }
      node.replaceChildren(content)
    }

    if (columns === 4) {
      const title = obstacles[0]
      const below = title.y + title.h + size*1.08
      const starts = [8,8.5,below,below+.65]
      const feet = [0,0,0,0]
      for (const {name,image} of projects) {
        const {top,x,width,column} = drawings[name]
        if (top == null) continue
        const w = name === 'Chappie-Core' ? Math.min(width,portraitLeft-x-7.4*size) : width
        const y = name === 'Regina' ? top+Math.max(0,size-.98)*34 :
          name === 'Chappie-Core' ? Math.max(top,starts[column]+1.8*size) : top
        feet[column] = plate(image,x,y,w)
      }
      for (const {name,copy,image} of desktopOrder) {
        const {column,x,width,top,lead=2} = drawings[name]
        if (name === 'Peak-T2') {
          reginaEnd = starts[column]
          if (besidePeak) starts[column] = underLink
        }
        if (name === 'E-pico') starts[column] = Math.max(starts[column],feet[column] + .3*size)
        if (name === 'Rebecca') starts[column] = Math.max(starts[column],30.5)
        if (name === 'M.2 Core') starts[column] = Math.max(starts[column],rubyFoot+.45*size)
        const clear = Math.max(starts[column],feet[column]+size*.72)
        // Let the first few lines flow past the foot of Peak-T2. If the
        // window would fall below Ruby, hang it above the paragraph instead.
        const windowBelow = name === 'RidgeDash' && starts[column]+10*leading <= rubyFoot
        if (top == null && !windowBelow) {
          if (name === 'Hollow Knight Movement') {
            starts[column] = clear
            // When the boards already finish above the title, let it
            // run beside the window to avoid a long tail above the credits.
            const drop = clear+leading >= boardEnd ? -.12 : lead+.45
            feet[column] = plate(image,x,clear+leading*drop,width)
          } else if (name === 'E-pico' || name === 'M.2 Core') {
            feet[column] = plate(image,x,Math.max(starts[column]-.12*leading,feet[column]+size*.75,rubyFoot+.65*size),width)
            if (name === 'E-pico') boardBottom = feet[column]
          } else if (name === 'RidgeDash') {
            feet[column] = plate(image,x,clear,width)
            starts[column] = feet[column]+size*.85
          } else {
            const y = Math.max(starts[column]+leading*(lead+.45),feet[column]+size*.75,
              name === 'Peak-T2' ? reginaEnd+leading*1.65 : 0,
              column === 0 ? profileEnd+size : 0)
            feet[column] = plate(image,x,y,width)
          }
        }
        if (name === 'Ruby') rubyFoot = feet[column]
        starts[column] = passage(copy,column,starts[column])
        if (name === 'E-pico') boardEnd = Math.max(starts[column],boardBottom+size*.8)
        if (windowBelow) feet[column] = plate(image,x,Math.max(starts[column],clear),width)
      }
    } else {
      const single = columns === 1
      const starts = [profileEnd+size*1.4,25.5]
      const bottoms = [0,0]
      for (const {index:i,name,image,copy} of single ? projects : spreadOrder) {
        const column = single ? 0 : (i+1)%2
        const besideRuby = name === 'RidgeDash' && !single
        const top = Math.max(starts[column],bottoms[column]+size*.65)
        // Balance the portrait and links with the first drawing below Hello.
        if (single && !i && size <= 5) {
          const w = 43.5
          bottoms[column] = plate(image,95-w,28.3+.36*size,w)
          starts[column] = passage(copy,column,Math.max(profileEnd,bottoms[column])+size*.8)
          continue
        }
        // A tall facing column leaves space for the software windows to
        // span their column below the text, alongside Ruby's full drawing.
        const linesBehind = single ? 0 : (starts[1]-top)/leading
        const wideWindow = (name === 'Lucy' && linesBehind > 5) || (name === 'RidgeDash' && linesBehind > 10)
        if (name === 'Ruby' || wideWindow) {
          const y = Math.max(passage(copy,column,top),bottoms[column])+size*.62
          const [a,b] = margins(column,y)
          bottoms[column] = plate(image,a+.06*(b-a),y,(b-a)*.9)
          starts[column] = bottoms[column]+size
          continue
        }
        const lead = drawings[name].lead ?? (i%3+1)
        const y = besideRuby ? top+size*.5 : top+leading*(lead+.45)
        const [a,b] = margins(column,y)
        const fraction = Math.max(i < 4 ? .4 : .31,drawings[name].width/29)
        // Leave room for whole words at large text sizes.
        const w = Math.min((b-a)*fraction, Math.max((b-a)*.25, b-a-9*size))
        const side = single ? i%2 === 0 : Math.floor(i/columns)%2 === column
        const x = side ? b-w-.5*size : a+.5*size
        bottoms[column] = plate(image,x,y,w)
        starts[column] = passage(copy,column,top)
      }
    }
    sheet.style.height = (end+size*(columns === 4 ? 1.35 : 2.2))*unit + 'px'
    redraw = () => {
      const english = document.documentElement.lang === 'en'
      lines = []
      for (const paint of passages) paint(english)
    }
    redraw()
  }

  let moving = false
  let brushed: Element | null = null
  function leave() {
    brushed = null
    brush.leave()
  }
  page.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || reduced.matches || e.buttons) return leave()
    brushed = (e.target as Element).closest('.stream-line')
    brush.point((e.clientX-sheet.offsetLeft)/em,(e.clientY+window.scrollY-origin)/em)
    if (!moving) {
      moving = true
      gsap.ticker.add(tick)
    }
  })
  page.addEventListener('pointerleave',leave)
  page.addEventListener('pointerdown',leave)
  window.addEventListener('scroll',leave)
  window.addEventListener('blur',leave)

  function tick(_time: number, delta: number) {
    const dt = Math.min(delta,40) / 1000
    if (reduced.matches) return stop()
    const pull = brush.advance(dt)
    let offset = 0
    moving = false
    for (const line of lines) {
      const {dx,angle} = brush.bend(line,dt)
      if (line.node === brushed) offset = Math.tanh(dx)
      if (Math.abs(dx) < .001 && Math.abs(angle) < .0001) {
        if (line.node.style.transform) line.node.style.transform = ''
        continue
      }
      // Leave the drawn contours clear even when a sweep pulls the type left.
      line.node.style.transform = `translateX(${.84*Math.tanh(dx)}em) rotate(${angle}rad)`
      moving = true
    }
    // Carry the current line's bend and vertical stroke into its drawing.
    // The image moves inside the floating artwork, leaving the hit area still.
    for (const {copy,image,sway,lift} of projects) {
      const linked = copy.node === brushed?.parentElement
      if (!linked && !sway.value && !lift.value) continue
      const x = sway.advance(dt,linked ? .55*offset : 0,linked ? 20 : 11)
      const y = lift.advance(dt,linked ? .46*pull : 0,linked ? 17 : 11)
      image.style.translate = x || y ? `${x}em ${y}em` : ''
      image.style.rotate = x || y ? `${.048*y - .018*x}rad` : ''
      if (x || y) moving = true
    }
    if (!moving) gsap.ticker.remove(tick)
  }

  function stop() {
    gsap.ticker.remove(tick)
    moving = false
    leave()
    for (const project of projects) {
      project.image.style.translate = project.image.style.rotate = ''
      project.sway = new Spring(0)
      project.lift = new Spring(0)
    }
    for (const part of lines) {
      part.node.style.transform = ''
      part.push = new Spring(0)
      part.turn = new Spring(0)
    }
  }
  let metrics = ''
  function layout() {
    if (!sheet.offsetWidth) return stop()
    const css = getComputedStyle(stream)
    const next = [sheet.clientWidth,sheet.offsetTop,css.fontSize,css.lineHeight,css.getPropertyValue('--columns'),css.fontFamily].join('/')
    if (next === metrics) return
    metrics = next
    stop()
    typeset()
  }
  // Preserve the browser's history offset while the first measured lines
  // replace the static layout. typeset() then sets the final height.
  if (window.scrollY) sheet.style.height = sheet.offsetHeight + 'px'
  sheet.dataset.flow = ''
  let frame = 0
  const resize = new ResizeObserver(() => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(layout)
  })
  layout()
  resize.observe(page)
  resize.observe(sheet.querySelector('.profile')!)
  document.fonts.addEventListener('loadingdone',layout)
  reduced.addEventListener('change',stop)
  document.addEventListener('visibilitychange',stop)
  return () => {
    stop()
    redraw?.()
  }
}
