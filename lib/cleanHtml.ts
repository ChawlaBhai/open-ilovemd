import DOMPurify from "dompurify";
import { marked } from "marked";

/**
 * The only way document text may reach the page as HTML.
 * Documents come from anywhere (a converted file, a web page, the extension), so scripts, event handlers,
 * javascript: links, frames, forms and page-wide styles are taken out. Task list checkboxes stay.
 */
export function cleanHtml(html: string): string {
  // Without a browser DOMPurify hands the text back untouched, so nothing is shown until the browser takes over.
  if (!DOMPurify.isSupported) return "";
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "form", "button", "textarea", "select", "option", "dialog"],
    FORBID_ATTR: ["autofocus", "popover", "popovertarget"],
  }).replace(/<input\b[^>]*>/gi, (tag) => (/\btype="checkbox"/i.test(tag) ? tag : ""));
}

export const markdownToSafeHtml = (markdown: string): string => cleanHtml(marked.parse(markdown, { async: false }));
