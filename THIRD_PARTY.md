# Other people's work

## Files in this repository

| What | Where | Origin | Licence |
| --- | --- | --- | --- |
| Noto Sans (4 styles) and Noto Sans Mono | `public/fonts/pdf/` | [The Noto Project](https://github.com/notofonts), Copyright 2018 The Noto Project Authors | SIL OFL 1.1, text in `public/fonts/pdf/OFL.txt` |

The logo, the pixel heart, the app icons and the sharing picture were made for this project.

## Installed by npm, not in this repository

`scripts/copy-engines.mjs` copies some of these into `public/`, and `scripts/build-extension.mjs` puts them into the extension. If you put your build online or hand out the extension, their terms apply to your copy. The built extension carries the licences of what is inside in `licenses/`.

| Package | What it does here | Licence |
| --- | --- | --- |
| [pdfjs-dist](https://github.com/mozilla/pdf.js) | Reads PDFs | Apache-2.0 |
| [mammoth](https://github.com/mwilliamson/mammoth.js) | Reads Word files | BSD-2-Clause |
| [SheetJS (xlsx)](https://git.sheetjs.com/sheetjs/sheetjs) | Reads and writes Excel files. Installed from the maker's own server, because the copy on npm is old and has known security problems | Apache-2.0 |
| [Papa Parse](https://github.com/mholt/PapaParse) | CSV | MIT |
| [Turndown](https://github.com/mixmark-io/turndown) | HTML to Markdown | MIT |
| [marked](https://github.com/markedjs/marked) | Markdown to HTML | MIT |
| [DOMPurify](https://github.com/cure53/DOMPurify) | Cleans HTML before it is shown | Apache-2.0 or MPL-2.0. This project uses it under Apache-2.0 |
| [docx](https://github.com/dolanmiu/docx), [jsPDF](https://github.com/parallax/jsPDF), [html-to-image](https://github.com/bubkoo/html-to-image) | Write Word, PDF and PNG files | MIT |
| [JSZip](https://github.com/Stuk/jszip) | Zip files | MIT or GPL-3.0. This project uses it under MIT |
| [tesseract.js](https://github.com/naptha/tesseract.js), tesseract.js-core | Reads the words in pictures | Apache-2.0. The core also holds Leptonica (BSD-2-Clause) and the picture libraries Leptonica needs, listed in [its repository](https://github.com/naptha/tesseract.js-core) |
| @tesseract.js-data/eng | What English looks like | The package says MIT. The data comes from Tesseract's tessdata, which is Apache-2.0 |
| [Lucide](https://github.com/lucide-icons/lucide) | Icons | ISC, some from Feather under MIT |
| [canvas-confetti](https://github.com/catdad/canvas-confetti) | Confetti | ISC |
| JetBrains Mono, Playfair Display, Space Grotesk, packaged by [Fontsource](https://github.com/fontsource/fontsource) | The fonts of the site | SIL OFL 1.1 |
| Next.js, React, Tailwind CSS | The site | MIT |

pdfjs-dist brings files by others, copied to `public/pdfjs` with their licence files next to them: the Adobe character maps (BSD-3-Clause), the Foxit fonts (BSD-3-Clause), the Liberation fonts (SIL OFL 1.1) and the picture decoders.
