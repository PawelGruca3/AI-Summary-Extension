chrome.runtime.onInstalled.addListener(() => {
  // Service worker entry point. Kept minimal on purpose.
});

const lastSelectionByTabId = new Map();

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg.type !== "string") return;

  if (msg.type === "AI_PAGE_ASSISTANT_SELECTION_UPDATE") {
    const tabId = sender?.tab?.id;
    if (typeof tabId === "number") {
      const text = typeof msg.text === "string" ? msg.text : "";
      lastSelectionByTabId.set(tabId, text);
    }
    sendResponse?.({ ok: true });
    return;
  }

  if (msg.type === "AI_PAGE_ASSISTANT_GET_LAST_SELECTION") {
    const tabId = msg.tabId;
    if (typeof tabId !== "number") {
      sendResponse({ ok: false, error: "Missing tabId." });
      return;
    }
    sendResponse({ ok: true, text: lastSelectionByTabId.get(tabId) || "" });
    return;
  }

  if (msg.type === "AI_PAGE_ASSISTANT_PING") {
    sendResponse({
      ok: true,
      from: "background",
      tabId: sender?.tab?.id ?? null,
    });
  }
});

