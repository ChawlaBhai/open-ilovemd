<p align="center"><img src="docs/media/logo.png" width="170" alt="ILoveMD. The logo reads: I, a grey pixel heart, MD."></p>

<p align="center"><b>Turns PDF, Word, Excel and more into clean Markdown, inside your browser. Your files are not uploaded.</b></p>

<p align="center">
<a href="https://github.com/ChawlaBhai/open-ilovemd/actions/workflows/ci.yml"><img src="https://github.com/ChawlaBhai/open-ilovemd/actions/workflows/ci.yml/badge.svg" alt="Build and test"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/licence-Apache--2.0-000000" alt="Licence: Apache 2.0"></a>
<img src="https://img.shields.io/badge/runs%20in-the%20browser-047857" alt="Runs in the browser">
</p>

![A one-page PDF report with a table is dropped on the PDF to Markdown page. The text comes out as Markdown on the left, with the table as a real table, and the finished look is on the right.](docs/media/hero.webp)

<p align="center"><sub>A PDF goes in, Markdown comes out. The table stays a table. The tea stall is invented.</sub></p>

Language models read Markdown well and PDFs badly: tables fall apart, columns get mixed. Most converters ask you to upload the document, which is the one thing you don't want to do with a contract or a medical report. This one does the work on your own device, and helps you hide the private parts before you paste the text anywhere.

## What it takes

| | |
| --- | --- |
| **To Markdown** | PDF, Word, Excel, CSV, JSON, XML, HTML, pictures (OCR), web pages, YouTube transcripts |
| **From Markdown** | PDF, Word, PNG picture, tables to Excel |
| **Many at once** | Batch converts up to 15 files into one ZIP |

PDFs are read by position: columns stay in order, tables become tables, and scanned pages go through OCR. **Studio** is an editor with tabs, a preview, a token estimate and one-click clean-up. Documents are kept in your browser.

## Hide what is private

![A letter about a refund is open in Studio. Redact Data lists an email, a phone number, a card number and a tax ID. After one click they are replaced by labels.](docs/media/redact.webp)

<p align="center"><sub>Redact finds emails, phone numbers, tax IDs, card numbers and passwords. You pick what to hide. Names you add by hand.</sub></p>

## Many files at once

![Five files, a PDF, a Word file, a CSV, a web page and a photo of a door sign, are converted one after the other and saved as one ZIP.](docs/media/batch.webp)

<p align="center"><sub>Five kinds of file, one ZIP with five Markdown files.</sub></p>

## The page you are reading

![A page about descaling a kettle with the extension's popup on top. The popup shows the same page as Markdown, with its headings and table.](docs/media/extension.webp)

<p align="center"><sub>The Chrome extension turns a page, a selection or a local file into Markdown. Here it read an invented article.</sub></p>

## Nothing is uploaded, and you can check

![Chrome's developer tools next to the PDF to Markdown page. A PDF was converted. The list shows only the page's own scripts.](docs/media/network.webp)

<p align="center"><sub>Chrome's own Network panel after converting a PDF. Every line is the page fetching one of its own parts.</sub></p>

You don't have to believe that no file leaves. Your browser can show you.
Start your own copy first ([Run it](#run-it)); the live site also counts visits with Google Analytics, and this edition has no analytics.

1. Open a converter, for example PDF to Markdown, and press F12 (on a Mac, Cmd+Option+I).
2. Open the **Network** panel and clear it.
3. Drop a file in.

Every line you see is the page fetching one of its own parts with a GET request. Click through them: no line carries your file, its name or its text. To see it in one go, type `-method:GET` into the filter box: the list is empty.

The browser test checks the same thing. `npm run test:browser` runs the converters in Chrome, writes down every request, and fails if one goes to another site or is anything but a plain GET.

Three things do use the network, and none of them sends a file:

- **Web page to Markdown** sends the address you type to the server of the site, and that server fetches the page. A browser can't read another website for you.
- **YouTube to Markdown** sends the video's address, to ask YouTube for the title. You paste the transcript yourself.
- If a document or your Markdown shows a picture from another website, your browser loads it from there.

## Try it live

The live version is at [ilovemd.online](https://www.ilovemd.online).

## Run it

You need [Node.js](https://nodejs.org) 22.13 or newer.

```bash
git clone https://github.com/ChawlaBhai/open-ilovemd.git
cd open-ilovemd
npm ci
npm run dev
```

Open http://localhost:3000. No keys or accounts are needed.

For the built version:

```bash
npm run build
npm start
```

To put it online, copy `.env.example` to `.env`, set `NEXT_PUBLIC_SITE_URL` to your address and build again. Any host that runs Next.js will do.

The tests. The last one needs Google Chrome:

```bash
npm run build
npm test
npm run test:browser
```

The extension:

```bash
npm run extension
```

Then open `chrome://extensions`, turn on Developer mode, press **Load unpacked** and pick `dist/extension`.

## How it is built

| Path | What is in it |
| --- | --- |
| `app/` | The pages, one folder per converter |
| `app/api/` | The two server routes: fetch a web page, ask for a video's title |
| `components/MarkdownEditor.tsx` | The editor with preview, redaction and export |
| `lib/converters/toMarkdown.ts` | Every format to Markdown |
| `lib/converters/pdfPage.ts` | Finds columns, tables and headings on a PDF page |
| `lib/converters/pdf.ts`, `docx.ts` | Markdown to PDF and Word |
| `lib/redactor.ts` | Finds and hides private data |
| `lib/cleanHtml.ts` | Takes scripts out of HTML before it is shown |
| `extension/` | The Chrome extension. It uses the same converters |
| `scripts/make-media.mjs` | Films the pictures on this page |
| `test/`, `scripts/test-browser.mjs` | The tests |

## Make it yours

1. **What counts as private.** The patterns are at the top of `lib/redactor.ts`. Add your employee numbers or the IDs of your country.
2. **A new format.** Write a function in `lib/converters/toMarkdown.ts`, add its ending to `convertFileToMarkdown`, and it works on the home page, in Batch and in the extension.
3. **Another OCR language.** Install its `@tesseract.js-data` package, copy it in `scripts/copy-engines.mjs` and change `"eng"` in `lib/converters/ocr.ts`.
4. **The look.** Colours and fonts are at the top of `app/globals.css`.
5. **Name and address.** `lib/seo.ts`, `components/Logo.tsx` and `.env`. The extension takes its address from the same setting.

There is no payment code. If you want to charge for something, that part is yours to build.

## What it does not do

- Redaction goes by the shape of the text. It does not find names or street addresses, and it can miss things. Read the result before you share it.
- Token counts are estimates from the length of the text. No tokenizer is used.
- OCR reads English.
- Old `.doc` files are not supported, only `.docx`.
- A PDF with a complicated layout can still come out in the wrong order.
- Web pages that need a login, or that build themselves with scripts, often give little or no text.
- Very large files are limited by the memory of your device.

If you put the site on the internet, put a rate limit in front of `app/api/scrape`. It fetches public pages for anybody who asks.

## Licence

[Apache-2.0](LICENSE). The name and the logo are not part of it, see [NOTICE](NOTICE). Fonts and libraries by others are listed in [THIRD_PARTY.md](THIRD_PARTY.md).
