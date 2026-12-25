# Forairaaaaa

Hello is a single scrollable page of projects and drawings. Brush a paragraph to move its drawing, or click the text to point it out. Click the drawing or choose a card in the Projects dropdown to lift its project sheet. Click outside or press Escape to return to the same place.

Hover near either edge of a picture to turn the page, swipe across it or use the arrow keys. Click the centre to enlarge it. Click again or press Escape to return to the same image on the sheet.

## Local preview

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [localhost on port 4322](http://127.0.0.1:4322/).

## Editing

- [Project catalogue](src/projects.json) supplies the names, order, descriptions and drawings. The spread and its sheets use the same `copy`. Each sheet also uses `photos` and `url`. Add `hardware` and `video` when project links are available.
- Store originals prepared for the web in [photos](src/photos). The first image sets the frame for the album. Set `fit` to `contain` on a photo to show it without cropping. Source details are embedded in the files.
- Hardware albums end with the axonometric `drawing` and the `front` view from [artwork](src/artwork). Lucy and RidgeDash end with a single flat window drawing.
- [Home](src/Home.tsx) renders the static HTML, masthead, portrait and social links.
- [Special Thanks](src/games.json) lists the credits in reading order. Each bold entry pairs a `level` with an `icon` from [credits](src/credits/). The icon and title share one link. Optional `shape` values round square covers and avatars or adjust artwork with extra space around it.
- [Layout](src/motion/hello-stream.ts) wraps lines around the artwork. [Styles](src/styles/hello.css) place the title and profile.
- [Project sheets](src/sheet.ts) open from the spread and the [Projects menu](src/navigation.ts). The [gallery](src/gallery.ts) handles image changes and enlargement. [Paper motion](src/motion/paper.ts) and [sheet styles](src/styles/sheet.css) control how each sheet lifts and slides away.
- [Artwork credits](public/NOTICES.txt) accompany the illustrations.

## Checks

```sh
npm run check
npm run build
npx playwright install chromium webkit
npm test
```
