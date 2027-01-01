/** The site's own converters, for popup.js. scripts/build-extension.mjs bundles them into converters.js. */
import { convertFileToMarkdown, convertHtmlToMarkdown } from "../lib/converters/toMarkdown";

Object.assign(globalThis, { ILoveMDConverter: { convertFileToMarkdown, convertHtmlToMarkdown } });
