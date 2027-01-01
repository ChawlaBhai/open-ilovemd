// Hands the Markdown or page from the popup to Studio, in the same tab.
(() => {
  window.addEventListener("message", async (event) => {
    if (event.data && event.data.type === "ILOVEMD_PAGE_READY") {
      try {
        const stored = await chrome.storage.local.get(["transfer_markdown", "pendingExtraction"]);
        if (stored.transfer_markdown) {
          const textToInject = stored.transfer_markdown;
          
          // Clear transfer data so it doesn't reload/pre-fill on future visits
          await chrome.storage.local.remove("transfer_markdown");

          // Send data to the main world page context
          window.postMessage({
            type: "ILOVEMD_PREFILL_TABS",
            text: textToInject
          }, "*");
        } else if (stored.pendingExtraction) {
          const rawData = stored.pendingExtraction;
          
          // Clear transfer data
          await chrome.storage.local.remove("pendingExtraction");

          // Send data to the main world page context
          window.postMessage({
            type: "ILOVEMD_PREFILL_RAW_HTML",
            data: rawData
          }, "*");
        }
      } catch (e) {
        console.error("Content bridge error:", e);
      }
    }
  });
})();
