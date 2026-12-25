/** @jsxImportSource preact */
import { readFileSync } from 'node:fs'
import { imageSize } from 'image-size'
import type { ComponentChildren } from 'preact'
import { BilibiliIcon, GitHubIcon, OSHWHubIcon } from './SocialIcons.tsx'
import games from './games.json' with { type: 'json' }
import catalogue from './projects.json' with { type: 'json' }

const projects = catalogue.map(({name, copy, drawing}) => {
  const file = 'src/artwork/' + drawing
  const {width, height} = imageSize(readFileSync(file))
  return {name, copy, src: '/' + file, width, height}
})

function PaperBend({id}: {id: string}) {
  return (
    <svg class="leaf-filter" width="0" height="0" aria-hidden="true">
      <filter id={id} x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
        <feImage preserveAspectRatio="none" result="bend"/>
        <feDisplacementMap in="SourceGraphic" in2="bend" scale="0" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </svg>
  )
}

function Masthead() {
  // End the first desktop row with Chappie-II without reordering the spread.
  const cards = projects.slice()
  const pico = cards.findIndex(({name}) => name === 'E-pico')
  const chappie = cards.findIndex(({name}) => name === 'Chappie-II')
  if (pico >= 0 && chappie > pico) {
    [cards[pico], cards[chappie]] = [cards[chappie], cards[pico]]
  }
  return (
    <header>
      <a class="brand" href="#hello">Forairaaaaa</a>
      <details>
        <summary>
          <span>Projects</span>
          <svg width="12" height="8" viewBox="0 0 12 8" fill="none" aria-hidden="true">
            <path d="m1.5 1.5 4.5 4.5 4.5-4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </summary>
        <div class="project-panel">
          <PaperBend id="index-bend"/>
          <ul class="project-index" aria-label="Projects">
            {cards.map(({name, src, width, height}) =>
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
    </header>
  )
}

function SpecialThanks() {
  const links = games.map(({title, url, level, icon, shape, iconY}) =>
    <a href={url} target="_blank" rel="noopener noreferrer" data-level={level}>
      <span>
        {icon && <img src={'/src/credits/' + icon} data-shape={shape} style={{top:iconY}}
          alt="" width="32" height="32" loading="lazy" decoding="async" draggable={false}/>}
        {title}
      </span>
    </a>
  )
  const center = games.findIndex(game => game.title === 'Stardew Valley')
  // As the page narrows, the outer titles rejoin the text above and below.
  const group = (offset: number, count = 3) => links.slice(center + offset, center + offset + count)

  return (
    <footer class="thanks" id="special-thanks" aria-labelledby="thanks-title">
      <h2 id="thanks-title"><span>Special Thanks</span></h2>
      <div class="credits">
        {links.slice(0, center - 9)}
        <div class="credits-row credits-wide">
          <div>{group(-9, 5)}</div>
          <div class="credits-row credits-mid">
            <div>{group(-4)}</div>
            <div class="credits-row focus-row">{group(-1)}</div>
            <div>{group(2)}</div>
          </div>
          <div>{group(5, 5)}</div>
        </div>
        {links.slice(center + 10)}
      </div>
    </footer>
  )
}

function CrossFrame() {
  return (
    <svg class="cross-frame" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d="M0 0H100V100H0Z M0 0L100 100 M0 100L100 0" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/>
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

function ProjectCopy({name,copy,titleId}: {name:string,copy:string,titleId?:string}) {
  return <p><em id={titleId}>{name}</em>{copy.slice(name.length)}</p>
}

function Project({name, copy, src, width, height}: typeof projects[number]) {
  return (
    <li data-project={name}>
      <button class="drawing" type="button" aria-haspopup="dialog" aria-controls="project-sheet"
        aria-label={'View ' + name} disabled>
        <span class="illustration" style={{aspectRatio: width + ' / ' + height}}>
          <CrossFrame/>
          <img src={src} width={width} height={height} alt="" loading="lazy"/>
        </span>
      </button>
      <ProjectCopy name={name} copy={copy}/>
    </li>
  )
}

function album({name, photos, drawing, front}: typeof catalogue[number]) {
  const illustration = (file: string, view: 'axonometric' | 'front') => ({
    file:'src/artwork/' + file, alt:name + ', ' + view + ' view', view, fit:'contain',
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
        <PaperBend id="paper-bend"/>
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
  const {name, copy, url, hardware, video} = project
  const images = album(project)
  return (
    <template id={'sheet-' + name}>
      <figure style={{aspectRatio: images[0].width + ' / ' + images[0].height}}>
        <div class="photo-view">
          {images.map(({view, fit, src, alt, width, height}, i) => (
            <img src={src} alt={alt} data-view={view} data-fit={fit} width={width} height={height}
              hidden={i > 0} draggable={false} decoding="async" fetchpriority={i ? 'low' : 'high'}/>
          ))}
          <button class="photo-zoom" type="button" aria-label="Enlarge image" aria-haspopup="dialog">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6"/><path d="M10 7v6"/>
            </svg>
          </button>
          <button class="photo-edge" type="button" aria-label="Previous image" tabIndex={-1} data-step="-1"><PhotoArrow/></button>
          <button class="photo-edge" type="button" aria-label="Next image" tabIndex={-1} data-step="1"><PhotoArrow/></button>
        </div>
      </figure>
      <div class="leaf-caption" style={{'--letters':name.length}}>
        <div class="photo-nav">
          <button type="button" aria-label="Previous photo" data-step="-1"><PhotoArrow/></button>
          <span aria-live="polite" aria-atomic="true">1 / {images.length}</span>
          <button type="button" aria-label="Next photo" data-step="1"><PhotoArrow/></button>
        </div>
        <ProjectCopy name={name} copy={copy} titleId="sheet-title"/>
      </div>
      <footer>
        {video && <a href={video} aria-label="BiliBili video" target="_blank" rel="noopener noreferrer"><BilibiliIcon/>BiliBili</a>}
        <a href={url} target="_blank" rel="noopener noreferrer"><GitHubIcon/>GitHub</a>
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

function Note({to,children}: {to:keyof typeof arrows,children:ComponentChildren}) {
  return (
    <small class={to+'-note'}>
      {children}
      <svg viewBox="0 0 24 28" fill="none" stroke="currentColor" stroke-width="1.9"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d={arrows[to]}/>
      </svg>
    </small>
  )
}

export function Home() {
  return (
    <>
      <Masthead/>
      <main id="hello" aria-labelledby="hello-title">
        <div class="spread">
          <h1 class="display" id="hello-title"><span>Hello</span></h1>
          <div class="profile">
            <div class="portrait">
              <div class="portrait-mark">
                <CrossFrame/>
                <img src="/src/avatar.jpg" width="886" height="886" alt="Hitori Gotoh from Bocchi the Rock!" fetchpriority="high"/>
                <Note to="portrait">
                  This is my drawing of <a href="https://bocchi.rocks/tv/character/hitori.html"
                    target="_blank" rel="noopener noreferrer">Bocchi</a>.
                </Note>
              </div>
              <button class="portrait-button" type="button" aria-label="Move portrait" disabled/>
            </div>
            <button type="button" class="byline" aria-label="Forairaaaaa, move portrait" disabled>
              <span class="profile-mark">
                <Note to="name">This is my name.</Note>
                <span class="signature">Forairaaaaa</span>
              </span>
            </button>
            <div class="social profile-github">
              <div class="profile-mark">
                <a class="profile-label" href="https://github.com/Forairaaaaa" target="_blank" rel="noopener noreferrer">
                  <GitHubIcon/><span>GitHub</span>
                </a>
                <Note to="github">This is my GitHub.</Note>
              </div>
            </div>
            <div class="social profile-bilibili">
              <div class="profile-mark">
                <Note to="bilibili">This is my BiliBili.</Note>
                <a class="profile-label" href="https://space.bilibili.com/35053144" target="_blank" rel="noopener noreferrer">
                  <BilibiliIcon/><span>BiliBili</span>
                </a>
              </div>
            </div>
          </div>
          <ol class="project-stream" aria-label="Projects">
            {projects.map(project => <Project {...project}/>)}
          </ol>
        </div>
      </main>
      <SpecialThanks/>
      <HitMarks/>
      <ProjectSheet/>
    </>
  )
}
