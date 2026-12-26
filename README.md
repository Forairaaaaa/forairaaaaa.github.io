# [Forairaaaaa](https://forairaaaaa.github.io/)

An illustrated portfolio of hardware, software and games in Chinese and English.

## Local preview

Node.js 24 · [localhost:4322](http://127.0.0.1:4322/)

```sh
npm ci
npm run dev
```

## Build and test

```sh
npm run check
npm run build
npx playwright install chromium webkit  # First run only
npm test
```

## Content

[Projects](src/projects.json) · [Drawings](src/artwork/) · [Photos](src/photos/) · [Special Thanks](src/games.json)

Chinese `copy` sets the [layout](src/motion/hello-stream.ts). Only the homepage truncates English `copyEn`.

To update the [fallback font](tools/subset-font.py), install `fonttools[woff]` and run `python3 tools/subset-font.py /path/to/SourceHanSerifCN-VF.ttf`.

[MIT license](LICENSE) · [Font and artwork credits](public/NOTICES.txt)
