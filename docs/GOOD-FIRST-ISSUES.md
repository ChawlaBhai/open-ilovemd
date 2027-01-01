# Good first issues

Small, real and described well enough to start. Say in the issue that you are on it.

## 1. Code blocks that end too early

JSON and XML are put between three backticks. If the file itself has three backticks in it, the block ends there and the rest is read as Markdown.
Files: `convertJsonToMarkdown` and `convertXmlToMarkdown` in `lib/converters/toMarkdown.ts`.
Done when: the fence is longer than any row of backticks in the file, and `scripts/test-browser.mjs` has a case for it.

## 2. IBANs written in groups of four

Redact finds `DE89370400440532013000`. Written as `DE89 3704 0044 0532 0130 00` only the middle is hidden: `DE` and the last `00` stay.
Files: `bankAccount` in `lib/redactor.ts`, `test/tools.test.ts`.
Done when: both ways of writing are hidden completely, and ordinary words in capitals are left alone.

## 3. Another language for OCR

Pictures and scanned PDFs are read as English only. Pick a language you can read yourself.
Files: `package.json` (its `@tesseract.js-data` package), `scripts/copy-engines.mjs`, `lib/converters/ocr.ts`, `THIRD_PARTY.md`.
Done when: the language can be picked, and a visitor who doesn't pick it doesn't download it.

## 4. Quiet tests

`npm test` prints a warning about the module type before the results, because `package.json` has no `"type": "module"`.
Files: `package.json`, and any script or config that minds.
Done when: the warning is gone and `npm run build`, `npm test` and `npm run test:browser` still pass.
