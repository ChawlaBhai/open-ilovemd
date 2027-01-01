
document.addEventListener("DOMContentLoaded", () => {
  const themeToggle = document.getElementById("theme-toggle");
  
  // Load saved theme
  chrome.storage.local.get(["theme"], (result) => {
    if (result.theme === "dark") {
      document.body.classList.add("dark-mode");
      if (themeToggle) themeToggle.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
    } else {
      if (themeToggle) themeToggle.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
    }
  });

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const isDark = document.body.classList.toggle("dark-mode");
      themeToggle.innerHTML = isDark ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>' : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
      chrome.storage.local.set({ theme: isDark ? "dark" : "light" });
    });
  }
});

// ILoveMD Popup JavaScript Logic

document.addEventListener("DOMContentLoaded", async () => {
  // Tab Switcher Elements
  const tabWebpage = document.getElementById("nav-tab-webpage");
  const tabFile = document.getElementById("nav-tab-file");
  const viewWebpage = document.getElementById("view-webpage");
  const viewFile = document.getElementById("view-file");

  // Tab 1 Webpage Elements
  const mdTextarea = document.getElementById("md-textarea");
  const convertBtn = document.getElementById("convert-page-btn");
  const tokenGpt = document.getElementById("token-gpt");
  const wordCount = document.getElementById("word-count");
  const btnCopy = document.getElementById("btn-copy") || document.getElementById("copy-btn");
  const btnDownload = document.getElementById("btn-download") || document.getElementById("download-btn");
  const btnAutoClean = document.getElementById("btn-auto-clean");
  const btnRedact = document.getElementById("btn-redact");
  const toast = document.getElementById("toast");
  document.getElementById("open-site").href = globalThis.SITE;

  // Clear & Open Studio Buttons
  const btnClearOutput = document.getElementById("btn-clear-output");
  const btnOpenStudio = document.getElementById("btn-open-studio");

  // Tab 2 File Convert Elements
  const dropzone = document.getElementById("file-dropzone");
  const fileInput = document.getElementById("file-input");
  const fileStatusText = document.getElementById("file-status-text");
  const btnDownloadFileMd = document.getElementById("btn-download-file-md");
  const fileMdTextarea = document.getElementById("file-md-textarea");

  let activeTitle = "document.md";
  let activeConvertedFilename = "converted.md";

  function showToast(msg) {
    toast.textContent = msg;
    toast.style.display = "block";
    setTimeout(() => {
      toast.style.display = "none";
    }, 2500);
  }

  function updateMetrics() {
    const text = mdTextarea.value || "";
    const chars = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const tokens = Math.ceil(chars / 3.8);

    tokenGpt.textContent = `about ${tokens}`;
    wordCount.textContent = words;
  }

  function generateTOCMap(headings) {
    if (!headings || headings.length === 0) return "";

    const root = { text: "Document Root", level: 0, children: [] };
    const stack = [root];

    headings.forEach((h) => {
      const node = { text: h.text, level: h.level, children: [] };
      while (stack.length > 1 && stack[stack.length - 1].level >= h.level) {
        stack.pop();
      }
      stack[stack.length - 1].children.push(node);
      stack.push(node);
    });

    let output = "";
    function drawNode(node, prefix = "", isLast = true, isFirstRoot = false) {
      if (node.level > 0) {
        if (isFirstRoot) {
          output += `${node.text}\n`;
        } else {
          output += `${prefix}${isLast ? "└── " : "├── "}${node.text}\n`;
        }
      }
      
      const childrenCount = node.children.length;
      node.children.forEach((child, index) => {
        const childIsLast = index === childrenCount - 1;
        let nextPrefix = prefix;
        if (node.level > 0 && !isFirstRoot) {
          nextPrefix += isLast ? "    " : "│   ";
        }
        drawNode(child, nextPrefix, childIsLast, false);
      });
    }

    if (root.children.length === 1) {
      drawNode(root.children[0], "", true, true);
    } else {
      root.children.forEach((child, index) => {
        drawNode(child, "", index === root.children.length - 1, true);
      });
    }

    return output.trim();
  }

  mdTextarea.addEventListener("input", updateMetrics);

  // Tab Switching Handler
  tabWebpage.addEventListener("click", () => {
    tabWebpage.classList.add("active");
    tabFile.classList.remove("active");
    viewWebpage.style.display = "flex";
    viewFile.style.display = "none";
  });

  tabFile.addEventListener("click", () => {
    tabFile.classList.add("active");
    tabWebpage.classList.remove("active");
    viewFile.style.display = "flex";
    viewWebpage.style.display = "none";
  });

  // Load any previously saved or context menu converted Markdown
  try {
    const stored = await chrome.storage.local.get(["lastConvertedMd", "lastTitle", "pendingExtraction"]);
    if (stored.pendingExtraction) {
      const data = stored.pendingExtraction;
      activeTitle = (data.title || "webpage").replace(/[^a-zA-Z0-9_\-]/g, "_") + ".md";
      
      let convertedMd = "";
      const converter = window.ILoveMDConverter || globalThis.ILoveMDConverter;
      if (converter && typeof converter.convertHtmlToMarkdown === "function") {
        convertedMd = await converter.convertHtmlToMarkdown(data.html);
      } else {
        convertedMd = data.text || data.html.replace(/<[^>]+>/g, " ");
      }
      
      const tocMap = generateTOCMap(data.headings);
      
      let finalMd = "";
      finalMd += `**Title:** ${data.title}\n\n`;
      finalMd += `**Author:** ${data.author || "Unknown"}\n\n`;
      finalMd += `**Date:** ${data.date || "Unknown"}\n\n`;
      finalMd += `**Source:** [${data.url}](${data.url})\n\n`;
      finalMd += `---\n\n`;
      if (tocMap) {
        finalMd += `# Page Structure Map\n\`\`\`text\n${tocMap}\n\`\`\`\n\n---\n\n`;
      }
      finalMd += convertedMd.replace(/\n{3,}/g, "\n\n").trim();
      
      mdTextarea.value = finalMd;
      updateMetrics();
      
      await chrome.storage.local.set({ lastConvertedMd: finalMd, lastTitle: activeTitle, lastConvertedUrl: data.url });
      await chrome.storage.local.remove("pendingExtraction");
      
      showToast("✓ Webpage Converted!");
    } else if (stored.lastConvertedMd) {
      mdTextarea.value = stored.lastConvertedMd;
      if (stored.lastTitle) activeTitle = stored.lastTitle.replace(/\.[^/.]+$/, "") + ".md";
      updateMetrics();
    }
  } catch (e) {
    console.error(e);
  }

  function isRestrictedUrl(url) {
    if (!url) return true;
    return (
      url.startsWith("chrome://") ||
      url.startsWith("chrome-extension://") ||
      url.startsWith("edge://") ||
      url.startsWith("about:") ||
      url.startsWith("view-source:") ||
      /^https:\/\/(chromewebstore\.google\.com|chrome\.google\.com\/webstore)(\/|$)/.test(url)
    );
  }

  // Convert Active Tab Webpage to Markdown
  convertBtn.addEventListener("click", async () => {
    convertBtn.textContent = "⌛ Extracting & Cleaning Webpage...";
    convertBtn.disabled = true;

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.id) {
        showToast("❌ No active webpage tab found");
        return;
      }

      if (isRestrictedUrl(tab.url)) {
        showToast("⚠️ Page restricted by Chrome");
        mdTextarea.value = `# Restricted Webpage\n\n*Note*: Chrome security policies restrict script execution on browser system and webstore pages (${tab.url || "restricted URL"}).\n\nPlease open any regular public website (e.g. Wikipedia, GitHub, news article, blog) to convert live webpages, or switch to **Tab 2: ⚡ Quick File Convert** to process local files!`;
        updateMetrics();
        return;
      }

      activeTitle = (tab.title || "webpage").replace(/[^a-zA-Z0-9_\-]/g, "_") + ".md";

      // Execute content script to pull DOM
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const title = document.querySelector("h1")?.innerText.trim() || document.title || "Webpage Document";
          const url = window.location.href;
          const metaDesc = document.querySelector('meta[name="description"]')?.getAttribute("content") || "";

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

          const mainEl = document.querySelector("article, [role='main'], main, .post-content, .article-content, #content") || document.body;
          const clone = mainEl.cloneNode(true);

          const stripSelectors = [
            "script", "style", "noscript", "iframe", "svg", "nav", "footer", "header", "aside",
            ".ad", ".ads", ".sidebar", ".comments", ".cookie-banner", ".share-buttons",
            "table.infobox", ".infobox", "table.navbox", ".navbox", ".portal", ".metadata", ".ambox",
            ".hatnote", "div[role='note']", ".noprint", "sup.reference", ".reference",
            ".mw-editsection", ".editsection", ".mediaContainer", ".play-button", ".nowrap"
          ];
          stripSelectors.forEach((s) => clone.querySelectorAll(s).forEach((el) => el.remove()));

          const headings = [];
          clone.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((el) => {
            let text = el.innerText.replace(/\[\d+\]/g, "").replace(/\[edit\]/g, "").trim();
            if (text) {
              const level = parseInt(el.tagName.substring(1), 10);
              headings.push({ text, level });
            }
          });

          return { 
            title, 
            url, 
            description: metaDesc, 
            author: getAuthor(),
            date: getDate(),
            headings,
            html: clone.innerHTML, 
            text: clone.innerText 
          };
        },
      });

      if (results && results[0] && results[0].result) {
        const data = results[0].result;
        
        let convertedMd = "";
        const converter = window.ILoveMDConverter || globalThis.ILoveMDConverter;
        if (converter && typeof converter.convertHtmlToMarkdown === "function") {
          convertedMd = await converter.convertHtmlToMarkdown(data.html);
        } else {
          convertedMd = data.text || data.html.replace(/<[^>]+>/g, " ");
        }

        const tocMap = generateTOCMap(data.headings);
        
        let finalMd = "";
        finalMd += `**Title:** ${data.title}\n\n`;
        finalMd += `**Author:** ${data.author || "Unknown"}\n\n`;
        finalMd += `**Date:** ${data.date || "Unknown"}\n\n`;
        finalMd += `**Source:** [${data.url}](${data.url})\n\n`;
        finalMd += `---\n\n`;
        if (tocMap) {
          finalMd += `# Page Structure Map\n\`\`\`text\n${tocMap}\n\`\`\`\n\n---\n\n`;
        }
        finalMd += convertedMd.replace(/\n{3,}/g, "\n\n").trim();

        mdTextarea.value = finalMd;
        await chrome.storage.local.set({ lastConvertedMd: finalMd, lastTitle: activeTitle, lastConvertedUrl: data.url });
        updateMetrics();
        showToast("✓ Webpage Converted!");
      }
    } catch (err) {
      const errStr = String(err && err.message ? err.message : err);
      if (errStr.includes("ExtensionsSettings policy") || errStr.includes("Cannot access") || errStr.includes("restricted")) {
        showToast("⚠️ Page restricted by Chrome");
        mdTextarea.value = `# Restricted Webpage\n\n*Note*: Chrome security policies restrict script execution on this specific page.\n\nPlease open any regular public website (e.g. Wikipedia, GitHub, news article) to convert live webpages to Markdown, or switch to **Tab 2: ⚡ Quick File Convert** to process local files!`;
        updateMetrics();
      } else {
        console.error("Conversion error", err);
        showToast("❌ Unable to read webpage");
      }
    } finally {
      convertBtn.textContent = "⚡ Convert Active Page to Markdown";
      convertBtn.disabled = false;
    }
  });

  // Action Tools (Tab 1)
  btnCopy.addEventListener("click", () => {
    navigator.clipboard.writeText(mdTextarea.value);
    showToast("✓ Copied to Clipboard!");
  });

  btnDownload.addEventListener("click", () => {
    const blob = new Blob([mdTextarea.value], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeTitle.endsWith(".md") ? activeTitle : `${activeTitle}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("✓ Downloaded .MD File!");
  });

  if (btnAutoClean) {
    btnAutoClean.addEventListener("click", () => {
      let text = mdTextarea.value;
      if (!text.trim()) return;

      // 1. Remove raw HTML noise
      text = text
        .replace(/<script[\s\S]*?<\/script[^>]*>/gi, "")
        .replace(/<style[\s\S]*?<\/style[^>]*>/gi, "")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/gi, " ")
        .replace(/[\u200B-\u200D\uFEFF]/g, "")
        .replace(/[ \t]+$/gm, "");

      // 2. Normalize headings
      const lines = text.split("\n");
      text = lines.map((l) => (/^#+\s+/.test(l) ? l.trim() : l)).join("\n").replace(/\n{3,}/g, "\n\n").trim();

      // 3. Inject YAML Frontmatter if missing
      if (!/^---[\s\S]*?---/.test(text)) {
        const tokens = Math.ceil(text.length / 3.8);
        const dateStr = new Date().toISOString().split("T")[0];
        const yaml = `---\ntitle: "${(activeTitle || "webpage").replace(/\.md$/, "")}"\ndate: ${dateStr}\ntokens_estimated: ${tokens}\ntags: ["web-ingest", "markdown"]\n---\n\n`;
        text = yaml + text;
      }

      mdTextarea.value = text;
      updateMetrics();
      showToast("✓ Markdown Auto-Cleaned!");
    });
  }

  if (btnRedact) {
    btnRedact.addEventListener("click", () => {
      let text = mdTextarea.value;
      if (!text.trim()) return;

      let count = 0;
      // Mask Emails
      text = text.replace(/\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g, () => { count++; return "[REDACTED EMAIL]"; });
      // Mask Phones
      text = text.replace(/(?:(?<!\d)(?:\+?91[-.\s]?|0)?[6-9]\d{4}[-.\s]?\d{5}|(?:\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4})\b/g, () => { count++; return "[REDACTED PHONE]"; });
      // Mask Tax / SSN / PAN
      text = text.replace(/\b(?:\d{3}-\d{2}-\d{4}|[A-Z]{5}[0-9]{4}[A-Z]{1}|\d{4}\s?\d{4}\s?\d{4})\b/gi, () => { count++; return "[REDACTED TAX ID]"; });
      // Mask Credit Cards / IBAN
      text = text.replace(/\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|[A-Z]{2}\d{2}[A-Z0-9]{11,30})\b/gi, () => { count++; return "[REDACTED BANK ACCOUNT]"; });

      mdTextarea.value = text;
      updateMetrics();
      showToast(`✓ Redacted ${count} item(s)!`);
    });
  }

  // Clear Output Event Listener
  btnClearOutput.addEventListener("click", () => {
    mdTextarea.value = "";
    updateMetrics();
    chrome.storage.local.set({ lastConvertedMd: "" });
    showToast("✓ Editor cleared");
  });

  // Open in Studio Event Listener
  btnOpenStudio.addEventListener("click", async () => {
    const text = mdTextarea.value || "";
    if (!text.trim()) {
      showToast("❌ No markdown content to open");
      return;
    }
    try {
      await chrome.storage.local.set({ transfer_markdown: text });
      chrome.tabs.create({ url: `${globalThis.SITE}/online-md-editor` });
    } catch (e) {
      console.error("Failed to transfer markdown", e);
      showToast("❌ Failed to load in Studio");
    }
  });

  // Tab 2 File Upload Handling
  dropzone.addEventListener("click", () => fileInput.click());

  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.style.backgroundColor = "#f4f4f5";
  });

  dropzone.addEventListener("dragleave", () => {
    dropzone.style.backgroundColor = "#ffffff";
  });

  dropzone.addEventListener("drop", async (e) => {
    e.preventDefault();
    dropzone.style.backgroundColor = "#ffffff";
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processFile(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener("change", async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      await processFile(e.target.files[0]);
    }
  });

  async function processFile(file, password) {
    fileStatusText.textContent = `⌛ Parsing ${file.name}...`;
    activeConvertedFilename = `${file.name.replace(/\.[^/.]+$/, "")}.md`;

    try {
      let mdResult = "";
      mdResult = await globalThis.ILoveMDConverter.convertFileToMarkdown(file, password);

      fileMdTextarea.value = mdResult;
      fileStatusText.textContent = `✓ Converted: ${file.name}`;
      btnDownloadFileMd.style.display = "block";
      showToast(`✓ ${file.name} Converted!`);
    } catch (err) {
      if (err?.name === "PdfPasswordRequiredError" || err?.name === "PasswordException" || String(err).includes("Password")) {
        const pass = prompt(`🔒 "${file.name}" is password protected.\n\nEnter password to decrypt and convert:`);
        if (pass) {
          await processFile(file, pass);
          return;
        } else {
          fileStatusText.textContent = `🔒 Password required for ${file.name}`;
          return;
        }
      }
      console.error(err);
      fileStatusText.textContent = `❌ Error converting ${file.name}`;
    }
  }

  btnDownloadFileMd.addEventListener("click", () => {
    const blob = new Blob([fileMdTextarea.value], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeConvertedFilename;
    a.click();
    URL.revokeObjectURL(url);
    showToast("✓ Downloaded .MD File!");
  });

  // Auto-trigger conversion if active page is different from the last converted URL
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (activeTab && activeTab.url && !isRestrictedUrl(activeTab.url)) {
      const storedData = await chrome.storage.local.get(["lastConvertedUrl", "pendingExtraction"]);
      if (!storedData.pendingExtraction && storedData.lastConvertedUrl !== activeTab.url) {
        setTimeout(() => {
          convertBtn.click();
        }, 100);
      }
    }
  } catch (err) {
    console.error("Auto-convert check failed", err);
  }
});
