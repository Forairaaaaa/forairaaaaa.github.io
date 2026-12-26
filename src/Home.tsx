/** @jsxImportSource preact */
import { readFileSync } from 'node:fs'
import { imageSize } from 'image-size'
import type { ComponentChildren } from 'preact'
import { BilibiliIcon, GiteeIcon, GitHubIcon, MailIcon, OSHWHubIcon } from './SocialIcons.tsx'
import games from './games.json' with { type: 'json' }
import catalogue from './projects.json' with { type: 'json' }

const github = 'https://github.com/Forairaaaaa'
const bilibili = 'https://space.bilibili.com/35053144'
const email = 'applesyqd@outlook.com'

const projects = catalogue.map(({name, copy, copyEn, drawing, cover}) => {
  const file = 'src/artwork/' + (cover ?? drawing)
  const {width, height} = imageSize(readFileSync(file))
  return {name, copy, copyEn, src: '/' + file, width, height}
})

// The thin construction lines need more opacity on charcoal. Keep the
// silhouettes at full strength and map the grey window fills back to paper.
function NightInk() {
  return (
    <svg width="0" height="0" style={{position:'absolute'}} aria-hidden="true">
      <filter id="night-ink" color-interpolation-filters="sRGB">
        <feComponentTransfer>
          <feFuncR type="linear" slope="-1" intercept="1.075"/>
          <feFuncG type="linear" slope="-.99" intercept="1.065"/>
          <feFuncB type="linear" slope="-.96" intercept="1.045"/>
          <feFuncA type="table" tableValues="0 .2 .36 .5 .61 .7 .78 .85 .91 .96 1"/>
        </feComponentTransfer>
      </filter>
    </svg>
  )
}

function PaperBend() {
  return (
    <svg class="leaf-filter" width="0" height="0" aria-hidden="true">
      <filter id="paper-bend" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
        <feImage preserveAspectRatio="none" result="bend"/>
        <feDisplacementMap in="SourceGraphic" in2="bend" scale="0" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </svg>
  )
}

function Masthead() {
  return (
    <header>
      <nav class="contacts" aria-label="联系我" data-en-label="Contact">
        <a class="bilibili" href={bilibili} aria-label="B 站" data-en-label="BiliBili" title="B 站" data-en-title="BiliBili" target="_blank" rel="noopener noreferrer">
          <BilibiliIcon/>
        </a>
        <a href={'mailto:' + email} aria-label="邮箱" data-en-label="Email" title={email}><MailIcon/></a>
        <a class="github" href={github} aria-label="GitHub" title="GitHub" target="_blank" rel="noopener noreferrer">
          <GitHubIcon/>
        </a>
      </nav>
      <details>
        <summary>
          <span data-en-text="Projects">项目目录</span>
          <svg width="9" height="6" viewBox="0 0 9 6" fill="none" aria-hidden="true">
            <path d="M1 1.25 4.5 4.75 8 1.25" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </summary>
        <div class="project-panel">
          <ul class="project-index" aria-label="项目目录" data-en-label="Projects">
            {projects.map(({name, src, width, height}) =>
              <li>
                <button class="project-card" type="button" value={name} aria-haspopup="dialog" aria-controls="project-sheet" disabled>
                  <img src={src} width={width} height={height} alt="" loading="lazy" draggable={false}/>
                  <span>{name}</span>
                </button>
              </li>
            )}
          </ul>
        </div>
      </details>
      <div class="languages" role="group" aria-label="语言" data-en-label="Language">
        <button type="button" lang="zh-CN" aria-label="中文" aria-pressed="true">中</button>
        <span aria-hidden="true">/</span>
        <button type="button" lang="en" aria-label="English" aria-pressed="false">EN</button>
      </div>
    </header>
  )
}

function SpecialThanks() {
  const links = games.map(({title, alias, url, level, icon, shape, iconY}) =>
    <a href={url} title={alias} data-en-title={alias && title} target="_blank" rel="noopener noreferrer" data-level={level}>
      <span>
        {icon && <img src={'/src/credits/' + icon} data-shape={shape} style={{top:iconY}}
          alt="" width="32" height="32" loading="lazy" decoding="async" draggable={false}/>}
        {title}
      </span>
    </a>
  )
  const center = games.findIndex(game => game.title === 'Stardew Valley')
  // As the page narrows, the outer titles rejoin the text above and below.
  const group = (offset: number) => links.slice(center + offset, center + offset + 3)

  return (
    <footer class="thanks" lang="en" id="special-thanks" aria-labelledby="thanks-title">
      <h2 id="thanks-title"><span>Special Thanks</span></h2>
      <div class="credits">
        {links.slice(0, center - 10)}
        <div class="credits-row credits-full">
          <div>{group(-10)}</div>
          <div class="credits-row credits-wide">
            <div>{group(-7)}</div>
            <div class="credits-row credits-mid">
              <div>{group(-4)}</div>
              <div class="credits-row focus-row">{group(-1)}</div>
              <div>{group(2)}</div>
            </div>
            <div>{group(5)}</div>
          </div>
          <div>{group(8)}</div>
        </div>
        {links.slice(center + 11)}
      </div>
    </footer>
  )
}

// Clockwise corners of the visible face, in percentages of the cover SVG.
// Flat windows and the portrait keep the rectangular frame.
type Point = [number, number]
const faces: Record<string, [Point, Point, Point, Point]> = {
  'Chappie-Core': [[24,27],[94,12],[94,80],[24,95]],
  Monica: [[48,3],[96,33.5],[52,82.5],[4,52]],
  Rachel: [[4,12],[86,31],[86,94],[4,75]],
  Phoebe: [[6,21],[73,33],[73,92],[6,80]],
  Rebecca: [[44,31],[96,17.5],[96,81.5],[44,95]],
  Regina: [[12,31],[90,6],[90,68],[12,93]],
  'E-pico': [[17,4],[98,53],[84,95],[3,46]],
  'Chappie-II': [[5,9],[87,23],[87,96],[5,82]],
  'A-Pocket': [[4,44],[65,4],[95,39],[34,79]],
  'Peak-T2': [[27,18],[94,7.5],[94,85.5],[27,96]],
  'E-LCD2': [[3,40],[75,3],[97,50],[25,87]],
  Ruby: [[9,26],[86,8],[91,69],[14,87]],
  'M.2 Core': [[3,32],[71,2],[97,66],[29,96]],
}

function CrossFrame({name = ''}: {name?: string}) {
  const [a,b,c,d] = faces[name] ?? [[0,0],[100,0],[100,100],[0,100]]
  return (
    <svg class="cross-frame" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d={`M${a}L${b} ${c} ${d}Z M${a}L${c} M${d}L${b}`}
        fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/>
    </svg>
  )
}

function HitMarks() {
  return (
    <template id="hit-marks">
      <svg class="hint-rays" viewBox="0 0 32 32" aria-hidden="true" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path pathLength=".5" d="M22 16H6"/>
        <path pathLength=".5" d="M24 9l-11 -6"/>
        <path pathLength=".5" d="M24 22l-9 6"/>
      </svg>
    </template>
  )
}

function ProjectCopy({name,copy,copyEn,titleId}: {name:string,copy:string,copyEn:string,titleId?:string}) {
  // Keep names, measurements and short technical terms together in both layouts.
  const parts = copy.slice(name.length).split(
    /((?:[\w.]+(?:-\w+)+|@\w+|\d+ × \d+|\d+(?:\.\d+)? 英寸|Xbox Series X|WinUI 3|BB 机|博德之门 3|全志|拨轮|联调)[，。？！、）]?)/,
  )
  return <p data-copy-en={copyEn.slice(name.length)}><em id={titleId}>{name}</em>{parts.map((text,i) =>
    i % 2 ? <span class="unit">{text}</span> : text
  )}</p>
}

function Project({name, copy, copyEn, src, width, height}: typeof projects[number]) {
  return (
    <li data-project={name}>
      <button class="drawing" type="button" aria-haspopup="dialog" aria-controls="project-sheet"
        aria-label={'查看 ' + name} data-en-label={'View ' + name} disabled>
        <span class="illustration" style={{aspectRatio: width + ' / ' + height}}>
          <CrossFrame name={name}/>
          <img src={src} width={width} height={height} alt="" loading="lazy"/>
        </span>
      </button>
      <ProjectCopy name={name} copy={copy} copyEn={copyEn}/>
    </li>
  )
}

function album({name, photos, drawing, front}: typeof catalogue[number]) {
  const illustration = (file: string, view: 'axonometric' | 'front') => ({
    file:'src/artwork/' + file, alt:name + (view === 'axonometric' ? ' 轴侧图' : ' 正面图'), view, fit:'contain',
    altEn:name + (view === 'axonometric' ? ' axonometric view' : ' front view'),
  })
  return [
    ...photos.map(({file,alt,...options}) => ({file:'src/photos/' + file, alt, view:'photo', fit:'cover', ...options})),
    ...(front ? [illustration(drawing,'axonometric')] : []),
    illustration(front ?? drawing,'front'),
  ].map(({file,...rest}) => {
    const {width,height} = imageSize(readFileSync(file))
    return {...rest, src:'/' + file, width, height}
  })
}

function ProjectSheet() {
  return (
    <>
      <dialog id="project-sheet" aria-labelledby="sheet-title">
        <PaperBend/>
        <article class="leaf" tabIndex={-1} autoFocus>
          <div class="leaf-content"/>
        </article>
      </dialog>
      {/* Template images stay off the network until their project is opened. */}
      {catalogue.map(project => <ProjectTemplate {...project}/>)}
    </>
  )
}

function ProjectTemplate(project: typeof catalogue[number]) {
  const {name, copy, copyEn, url, hardware, video} = project
  const images = album(project)
  const gitee = new URL(url).hostname === 'gitee.com'
  return (
    <template id={'sheet-' + name.replaceAll(' ', '-')}>
      <figure style={{aspectRatio: images[0].width + ' / ' + images[0].height}}>
        <div class="photo-view">
          {images.map(({view, fit, src, alt, altEn, width, height}, i) => (
            <img src={src} alt={alt} data-en-alt={altEn} data-view={view} data-fit={fit} width={width} height={height}
              hidden={i > 0} draggable={false} decoding="async" fetchpriority={i ? 'low' : 'high'}/>
          ))}
          <button class="photo-zoom" type="button" aria-label="放大图片" data-en-label="Enlarge image" aria-haspopup="dialog">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6"/><path d="M10 7v6"/>
            </svg>
          </button>
          <button class="photo-edge" type="button" aria-label="上一张图片" data-en-label="Previous image" tabIndex={-1} data-step="-1"><PhotoArrow/></button>
          <button class="photo-edge" type="button" aria-label="下一张图片" data-en-label="Next image" tabIndex={-1} data-step="1"><PhotoArrow/></button>
        </div>
      </figure>
      <div class="leaf-caption" style={{'--letters':name.length}}>
        <div class="photo-nav">
          <button type="button" aria-label="上一张" data-en-label="Previous" data-step="-1"><PhotoArrow/></button>
          <span aria-live="polite" aria-atomic="true">1 / {images.length}</span>
          <button type="button" aria-label="下一张" data-en-label="Next" data-step="1"><PhotoArrow/></button>
        </div>
        <ProjectCopy name={name} copy={copy} copyEn={copyEn} titleId="sheet-title"/>
      </div>
      <footer>
        {video && <a href={video} aria-label="B 站视频" data-en-label="BiliBili video" target="_blank" rel="noopener noreferrer"><BilibiliIcon/>BiliBili</a>}
        <a href={url} target="_blank" rel="noopener noreferrer">
          {gitee ? <><GiteeIcon/>Gitee</> : <><GitHubIcon/>GitHub</>}
        </a>
        {hardware && <a href={hardware} target="_blank" rel="noopener noreferrer"><OSHWHubIcon/>OSHWHub</a>}
      </footer>
    </template>
  )
}

function PhotoArrow() {
  return (
    <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true">
      <path d="m2 2 6 6-6 6"/>
    </svg>
  )
}

const arrows = {
  portrait: 'M2 21Q14 18 21 6M11 6L22 5 22 16',
  name: 'M2 2C17 4 21 14 10 25M10 17L9 26 18 25',
  github: 'M2 20Q8 10 21 6M12 4L22 5 21 15',
  bilibili: 'M3 4Q8 15 19 21M9 21L20 22 19 12',
}

function Note({to,children,en}: {to:keyof typeof arrows,children:ComponentChildren,en?:string}) {
  return (
    <small class={to+'-note'}>
      <span class="note-copy">
        {en ? <><span class="note-intro" data-en-text="This is "/><span data-en-text={en}>{children}</span></> : children}
      </span>
      <svg viewBox="0 0 24 28" fill="none" stroke="currentColor" stroke-width="1.9"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d={arrows[to]}/>
      </svg>
    </small>
  )
}

export function Home() {
  // Inline the drawing at build time so the pull chain moves independently.
  const lamp = readFileSync('src/artwork/Arstid-axonometric.svg', 'utf8')
  return (
    <>
      <Masthead/>
      <main id="hello" aria-labelledby="hello-title">
        <div class="spread">
          <div class="greeting">
            <h1 class="display" id="hello-title"><span lang="en">Hello</span></h1>
            <button type="button" class="table-lamp" aria-label="用台灯切换暗色模式" data-en-label="Toggle dark mode with the lamp"
              dangerouslySetInnerHTML={{__html:lamp}}/>
          </div>
          <div class="profile">
            <div class="portrait">
              <div class="portrait-mark">
                <CrossFrame/>
                <img src="/src/avatar.jpg" width="886" height="886" alt="我画的波奇，孤独摇滚里的后藤一里"
                  data-en-alt="My drawing of Hitori Gotoh from Bocchi the Rock!" fetchpriority="high"/>
                <Note to="portrait">
                  <span data-en-text="I drew ">这是我画的</span><a href="https://bocchi.rocks/tv/character/hitori.html"
                    target="_blank" rel="noopener noreferrer" data-en-text="Bocchi">波奇</a><span data-en-text=".">。</span>
                </Note>
              </div>
              <button class="portrait-button" type="button" aria-label="晃动头像" data-en-label="Move portrait" disabled/>
            </div>
            <button type="button" class="byline" aria-label="Forairaaaaa，晃动头像" data-en-label="Forairaaaaa, move portrait" disabled>
              <span class="profile-mark">
                <Note to="name" en="my name.">这是我的名字。</Note>
                <span class="signature">Forairaaaaa</span>
              </span>
            </button>
            <div class="social profile-github">
              <div class="profile-mark">
                <a class="profile-label" href={github} target="_blank" rel="noopener noreferrer">
                  <GitHubIcon/><span>GitHub</span>
                </a>
                <Note to="github" en="my GitHub.">这是我的 GitHub。</Note>
              </div>
            </div>
            <div class="social profile-bilibili">
              <div class="profile-mark">
                <Note to="bilibili" en="my BiliBili.">这是我的 B 站。</Note>
                <a class="profile-label" href={bilibili} target="_blank" rel="noopener noreferrer">
                  <BilibiliIcon/><span>BiliBili</span>
                </a>
              </div>
            </div>
          </div>
          <ol class="project-stream" aria-label="项目目录" data-en-label="Projects">
            {projects.map(project => <Project {...project}/>)}
          </ol>
        </div>
      </main>
      <SpecialThanks/>
      <NightInk/>
      <HitMarks/>
      <ProjectSheet/>
    </>
  )
}
