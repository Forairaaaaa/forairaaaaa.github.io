# Forairaaaaa

Hello is a Chinese-language page of projects and drawings. Brush a paragraph to move its drawing, or click the text to point it out. Click the drawing or choose a card in the 项目目录 dropdown to lift its project sheet. Click outside or press Escape to return to the same place.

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
- Hardware albums end with the axonometric `drawing` and the `front` view from [artwork](src/artwork). Lucy, RidgeDash and Hollow Knight Movement end with a single flat window drawing. An optional `cover` overrides the drawing on the spread and in the menu without changing the album.
- [Home](src/Home.tsx) renders the static HTML, masthead, portrait and social links.
- [Special Thanks](src/games.json) lists games, shows and creators in reading order. The names share one size of [Tiny5](https://github.com/Gissio/font_Tiny5). The optional `level` (1–3) sets the weight independently of the artwork. Add an `icon` from [credits](src/credits/) only when an official icon is available. Record its source in [NOTICES.txt](public/NOTICES.txt). Use `iconY` for vertical alignment, `shape` for framing and `alias` for a creator’s other name.
- [Layout](src/motion/hello-stream.ts) wraps lines around the artwork. [Styles](src/styles/hello.css) place the title and profile.
- [Project sheets](src/sheet.ts) open from the spread and the [Projects menu](src/navigation.ts). The [gallery](src/gallery.ts) handles image changes and enlargement. [Paper motion](src/motion/paper.ts) and [sheet styles](src/styles/sheet.css) control how each sheet lifts and slides away.
- [Artwork credits](public/NOTICES.txt) accompany the illustrations.
- The [Chinese and English drafts](drafts/project-copy.md) are kept together. Only the Chinese copy is published.

## Reading fonts

Project descriptions and profile notes use [Zpix 3.3.0](https://github.com/SolidZORO/zpix-pixel-font/releases/tag/v3.3.0) for Chinese, English and numbers. Keep the [official webfont](src/fonts/zpix.woff2) intact. The [author’s terms](https://github.com/SolidZORO/zpix-pixel-font#license-and-pricing) allow personal use for free and require a separate commercial license.

The project index, photo counter and sheet links use a variable WOFF2 subset of [Source Han Serif CN 2.003](https://github.com/adobe-fonts/source-han-serif/releases/tag/2.003R). It also supplies fallback glyphs for the copy. When adding Chinese characters, run the following with [SourceHanSerifCN-VF.ttf](https://github.com/adobe-fonts/source-han-serif/blob/2.003R/Variable/TTF/Subset/SourceHanSerifCN-VF.ttf) and include the refreshed WOFF2 with your copy change. The regular site build uses the checked-in file.

```sh
python3 -m pip install 'fonttools[woff]'
python3 tools/subset-font.py /path/to/SourceHanSerifCN-VF.ttf
```

## Checks

```sh
npm run check
npm run build
npx playwright install chromium webkit
npm test
```
