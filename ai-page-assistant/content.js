(() => {
  function getSelectionText() {
    const sel = window.getSelection?.();
    const text = sel ? String(sel.toString()) : "";
    return text.replace(/\s+/g, " ").trim();
  }

  let lastSent = "";
  document.addEventListener(
    "mouseup",
    () => {
      const selected = getSelectionText();
      if (!selected || selected === lastSent) return;
      lastSent = selected;
      chrome.runtime.sendMessage({ type: "AI_PAGE_ASSISTANT_SELECTION_UPDATE", text: selected });
    },
    { passive: true }
  );

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || msg.type !== "AI_PAGE_ASSISTANT_GET_VISIBLE_TEXT") return;
    try {
      const text = document.body?.innerText || "";
      sendResponse({ ok: true, text });
    } catch (err) {
      sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
    return true;
  });
})();

