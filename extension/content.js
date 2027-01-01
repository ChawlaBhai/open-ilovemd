// Reads the main part of the page for the shortcut and the right click menu.
(async function () {
  function extractSemanticContent() {
    const title = document.querySelector("h1")?.innerText.trim() || document.title || "Webpage Document";
    const url = window.location.href;
    const metaDescription = document.querySelector('meta[name="description"]')?.getAttribute("content") || "";

    const getAuthor = () => {
      if (/(^|\.)wikipedia\.org$/.test(window.location.hostname)) return "Contributors to Wikimedia projects";
      const metaAuthor = document.querySelector('meta[name="author"], meta[property="article:author"]')?.getAttribute("content");
      if (metaAuthor) return metaAuthor.trim();
      const byline = document.querySelector('.byline, .author, [rel="author"]')?.innerText;
      if (byline) return byline.trim();
      return "Unknown";
    };

    const getDate = () => {
      const metaDate = document.querySelector('meta[name="date"], meta[property="article:published_time"], meta[name="publish-date"]')?.getAttribute("content");
      if (metaDate) {
        const d = new Date(metaDate);
        if (!isNaN(d.getTime())) {
          return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
        }
      }
      const footerInfo = document.getElementById("footer-info-lastmod")?.innerText;
      if (footerInfo) {
        const match = footerInfo.match(/on\s+([\w\s,]+)(?:\s+at|\.)/i);
        if (match && match[1]) {
          const d = new Date(match[1]);
          if (!isNaN(d.getTime())) {
            return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
          }
        }
      }
      const now = new Date();
      return `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;
    };

    // Find main content container with semantic scoring
    const candidates = Array.from(
      document.querySelectorAll("article, [role='main'], main, .post-content, .article-content, .entry-content, #content, .content")
    );

    let mainContainer = document.body;
    if (candidates.length > 0) {
      candidates.sort((a, b) => b.innerText.length - a.innerText.length);
      mainContainer = candidates[0];
    }

    const clone = mainContainer.cloneNode(true);

    // Noisy selectors to strip out
    const noiseSelectors = [
      "script", "style", "noscript", "iframe", "svg", "nav", "footer", "header", "aside",
      ".ad", ".ads", ".advertisement", ".banner", ".popup", ".modal", ".sidebar",
      ".comments", ".comment-list", ".related-posts", ".share-buttons", ".social-share",
      ".cookie-banner", ".newsletter-signup", ".author-bio", ".site-navigation",
      "table.infobox", ".infobox", "table.navbox", ".navbox", ".portal", ".metadata", ".ambox",
      ".hatnote", "div[role='note']", ".noprint", "sup.reference", ".reference",
      ".mw-editsection", ".editsection", ".mediaContainer", ".play-button", ".nowrap"
    ];

    noiseSelectors.forEach((sel) => {
      clone.querySelectorAll(sel).forEach((el) => el.remove());
    });

    const headings = [];
    clone.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((el) => {
      let text = el.innerText.replace(/\[\d+\]/g, "").replace(/\[edit\]/g, "").trim();
      if (text) {
        const level = parseInt(el.tagName.substring(1), 10);
        headings.push({ text, level });
      }
    });

    // Remove empty containers
    clone.querySelectorAll("div, section, span, p").forEach((el) => {
      if (!el.innerText.trim() && el.children.length === 0) {
        el.remove();
      }
    });

    return {
      title,
      url,
      description: metaDescription,
      author: getAuthor(),
      date: getDate(),
      headings,
      html: clone.innerHTML,
      text: clone.innerText
    };
  }

  if (/(^|\.)youtube\.com$/.test(window.location.hostname) && window.location.pathname.startsWith("/watch")) {
    return {
      type: "youtube",
      url: window.location.href,
      title: document.querySelector('meta[name="title"]')?.getAttribute('content') || document.title
    };
  }

  const data = extractSemanticContent();
  return data;
})();
