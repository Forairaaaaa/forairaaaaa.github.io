import { defineConfig } from 'vite'
import { renderToString } from 'preact-render-to-string'
import { Home } from './src/Home.tsx'

// Render the complete page before Vite rewrites the image and font URLs.
export default defineConfig({
  plugins: [{
    name: 'home',
    transformIndexHtml: {
      order: 'pre',
      handler: html => html.replace('<!-- home -->', () => renderToString(Home())),
    },
  }],
  build: { assetsInlineLimit: 0 },
  server: { port: 4322 },
  preview: { port: 4322 },
})
