# For agents, and for people in a hurry

ILoveMD is a website and a Chrome extension that turn documents into Markdown and back. The work happens in the visitor's browser. Two small server routes exist: one fetches a web page, one asks for a video's title. No database, no account, no key. Next.js, React and TypeScript.

## Commands

Node.js 22.13 or newer.

| To | Run |
| --- | --- |
| Install | `npm ci` |
| Work on it | `npm run dev`, then http://localhost:3000 |
| Check types | `npm run typecheck` |
| Check style | `npm run lint` |
| Build | `npm run build` (also builds the extension) |
| Run the build | `npm start` |
| Fast tests | `npm test` |
| Tests in the browser | `npm run build && npm run test:browser` |
| Build the extension | `npm run extension`, then load `dist/extension` in `chrome://extensions` |

`npm run test:browser` needs Google Chrome, or `CHROME=/path/to/chromium`. It starts the built site on port 3125 itself, so build first and keep the port free. Before you hand in a change, run typecheck, lint, build and both tests.

## Where things are

- `lib/converters/toMarkdown.ts`: every format to Markdown. `pdfPage.ts` finds columns and tables, `pdf.ts` and `docx.ts` go the other way.
- `lib/redactor.ts`: finds and hides private data.
- `components/MarkdownEditor.tsx`: the editor. `app/online-md-editor` is Studio.
- `app/api/scrape`, `app/api/youtube`: the two server routes. `lib/safeUrl.ts` guards the first.
- `extension/`: the extension. It shares the converters.
- `test/`: fast tests. `scripts/test-browser.mjs`: the site in Chrome.

## Rules

1. No file, file name or text from a file leaves the browser. No analytics. No script or font from another site. The browser test fails on any request that is not a plain GET to the site itself.
2. HTML from a document or a web page reaches the screen only through `lib/cleanHtml.ts`. A test looks for it.
3. The server opens an address somebody typed only with `publicUrl` and `openPublic` from `lib/safeUrl.ts`, never with `fetch`.
4. Text in a Markdown table goes through `cell` in `lib/converters/pdfPage.ts`.
5. A new converter needs a case in `scripts/test-browser.mjs`.
6. Anything by somebody else needs a licence that allows it and a line in `THIRD_PARTY.md`. No GPL or AGPL code.
7. Say what the tool can't do. No promise that redaction finds everything.

## Leave alone

- `public/pdfjs`, `public/tesseract`, `public/extension`, `dist/`: made by scripts, not in git.
- `next-env.d.ts` and `.next/`: made by Next.js.
- `LICENSE` and `NOTICE`.
