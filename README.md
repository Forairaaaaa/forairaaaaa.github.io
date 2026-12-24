# Forairaaaaa

Hello is a single scrollable page of projects and drawings. The centred Projects dropdown is a list for now.

## Local preview

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [localhost on port 4322](http://127.0.0.1:4322/).

## Editing

- [Project catalogue](src/projects.json) supplies the names, order, descriptions and drawings for the page and the index.
- [Home](src/Home.tsx) renders the static HTML, masthead, portrait and social links.
- [Layout](src/motion/hello-stream.ts) wraps lines around the artwork. [Styles](src/styles/hello.css) place the title and profile.
- [Artwork credits](public/NOTICES.txt) accompany the illustrations.

## Checks

```sh
npm run check
npm run build
npx playwright install chromium webkit
npm test
```
