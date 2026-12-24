/** @jsxImportSource preact */
import { readFileSync } from 'node:fs'
import { imageSize } from 'image-size'
import type { ComponentChildren } from 'preact'
import { BilibiliIcon, GitHubIcon } from './SocialIcons.tsx'
import catalogue from './projects.json' with { type: 'json' }

const projects = catalogue.map(({name, copy, drawing}) => {
  const file = 'src/artwork/' + drawing
  const {width, height} = imageSize(readFileSync(file))
  return {name, copy, src: '/' + file, width, height}
})

function Masthead() {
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
        <ol class="project-index" aria-label="Projects" tabIndex={0}>
          {projects.map(({name}, index) =>
            <li><small aria-hidden="true">{String(index + 1).padStart(2,'0')}</small>{name}</li>
          )}
        </ol>
      </details>
    </header>
  )
}

function CrossFrame() {
  return (
    <svg class="cross-frame" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d="M0 0H100V100H0Z M0 0L100 100 M0 100L100 0" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/>
    </svg>
  )
}

function Project({name, copy, src, width, height}: typeof projects[number]) {
  return (
    <li data-project={name}>
      <span class="drawing">
        <span class="illustration" style={{aspectRatio: width + ' / ' + height}}>
          <CrossFrame/>
          <img src={src} width={width} height={height} alt="" loading="lazy"/>
        </span>
      </span>
      <p><em>{name}</em>{copy.slice(name.length)}</p>
    </li>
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
          <p class="bio">I’m a <em>gamer.</em> I&nbsp;play a lot of games. All kinds of games. Sometimes I&nbsp;even finish one.</p>
          <ol class="project-stream" aria-label="Projects">
            {projects.map(project => <Project {...project}/>)}
          </ol>
        </div>
      </main>
    </>
  )
}
