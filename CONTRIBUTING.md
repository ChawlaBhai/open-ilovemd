# Contributing

Bug reports and small, focused pull requests are welcome. For a bigger change, open an issue first so we can agree on the idea before you spend time on it.

1. Set the project up as described in [README.md](README.md).
2. Make your change. Keep one topic per pull request.
3. Run `npm run typecheck`, `npm run build`, `npm test` and `npm run test:browser`.
4. A new converter needs a case in `scripts/test-browser.mjs`.

Three rules the project keeps:

- Files stay in the browser. No analytics, no scripts or fonts from other sites. The browser test fails if a converter makes any request that is not a plain GET to its own site.
- HTML from a document never reaches the screen without `lib/cleanHtml.ts`. A test looks for it.
- Don't add fonts, icons or pictures unless their licence allows it. List them in [THIRD_PARTY.md](THIRD_PARTY.md).

By contributing you agree that your work is licensed under Apache-2.0.
