# Changelog

## Unreleased

- Security: Web page to Markdown checks the address it really connects to. Before, a name server could give a public address for the check and a private one for the connection.
- A `|` with a backslash before it no longer starts a new column in a table, and column names with a `|` are escaped.
- Long links that look like YouTube are read faster.
- The extension's black buttons can be read while the pointer is on them.
- New pictures and short films in the README, and the script that makes them: `scripts/make-media.mjs`.

## 1.0.0 (2027-01-01)

The first open edition.

- Converters to and from Markdown, Batch, and Studio with redaction.
- The Chrome extension.
- Tests that run the converters in Chrome and check that nothing is uploaded.
