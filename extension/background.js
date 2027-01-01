importScripts("config.js");

chrome.runtime.onInstalled.addListener(() => {
  // Create Context Menus for Right-Click Action
  chrome.contextMenus.create({
    id: "ilovemd_convert_page",
    title: "ILoveMD: Convert Page to Markdown",
    contexts: ["page"]
  });

  chrome.contextMenus.create({
    id: "ilovemd_convert_selection",
    title: "ILoveMD: Convert Selection to Markdown",
    contexts: ["selection"]
  });
});

// Handle Context Menu Clicks
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab || !tab.id) return;

  if (info.menuItemId === "ilovemd_convert_selection" && info.selectionText) {
    const selectedMd = `# Selection from ${tab.title || "Webpage"}\n\n${info.selectionText}`;
    await chrome.storage.local.set({ lastConvertedMd: selectedMd, lastTitle: tab.title || "Selection.md" });
    await chrome.action.openPopup();
  } else if (info.menuItemId === "ilovemd_convert_page") {
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"]
      });
      if (results && results[0] && results[0].result) {
        await chrome.storage.local.set({ pendingExtraction: results[0].result });
      }
      await chrome.action.openPopup();
    } catch (e) {
      console.error("Failed to execute content script in context menu", e);
    }
  }
});

// Handle Keyboard Shortcuts via Native Commands API
chrome.commands.onCommand.addListener(async (command) => {
  if (command === "convert_page") {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.id) return;

      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"]
      });
      if (results && results[0] && results[0].result) {
        await chrome.storage.local.set({ pendingExtraction: results[0].result });
      }
      await chrome.tabs.create({ url: `${globalThis.SITE}/online-md-editor` });
    } catch (e) {
      console.error("Failed to run content script on native command trigger", e);
      await chrome.tabs.create({ url: `${globalThis.SITE}/online-md-editor` });
    }
  }
});
