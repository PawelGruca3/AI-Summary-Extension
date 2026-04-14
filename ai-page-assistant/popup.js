const summarizeBtn = document.getElementById("summarizeBtn");
const explainBtn = document.getElementById("explainBtn");
const copyBtn = document.getElementById("copyBtn");
const statusEl = document.getElementById("status");
const summaryEl = document.getElementById("summary");
const outputSection = document.querySelector(".output");

function setStatus(text) {
  statusEl.textContent = text || "";
}

const MAX_INPUT_CHARS = 3000;
const BACKEND_BASE_URL = "http://localhost:3000";

function toUserMessage(err) {
  const msg = err instanceof Error ? err.message : String(err || "Unknown error");
  const lowered = msg.toLowerCase();
  if (lowered.includes("failed to fetch") || lowered.includes("networkerror")) {
    return "Couldn’t reach the local backend. Make sure it’s running on http://localhost:3000.";
  }
  if (lowered.includes("missing openai_api_key")) {
    return "Backend is missing OPENAI_API_KEY. Set it and restart the server.";
  }
  return msg;
}

function clampText(text, maxChars = MAX_INPUT_CHARS) {
  const s = String(text || "").trim();
  if (s.length <= maxChars) return { text: s, clipped: false };
  return { text: s.slice(0, maxChars), clipped: true };
}

function setLoading(isLoading) {
  summarizeBtn.disabled = isLoading;
  explainBtn.disabled = isLoading;
  copyBtn.disabled = isLoading || !summaryEl.value.trim();
  document.body.classList.toggle("isLoading", isLoading);
}

function markFreshOutput() {
  if (!outputSection) return;
  outputSection.classList.remove("isFresh");
  // force reflow to restart animation
  void outputSection.offsetWidth;
  outputSection.classList.add("isFresh");
}

async function copyResult() {
  try {
    const text = summaryEl.value || "";
    if (!text.trim()) {
      setStatus("Nothing to copy yet.");
      return;
    }
    await navigator.clipboard.writeText(text);
    setStatus("Copied to clipboard.");
  } catch {
    setStatus("Copy failed. Your browser may block clipboard access here.");
  }
}

function sendMessageToTab(tabId, message) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, message, (response) => {
      const err = chrome.runtime.lastError;
      if (err) {
        reject(new Error(err.message));
        return;
      }
      resolve(response);
    });
  });
}

function sendMessageToBackground(message) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      const err = chrome.runtime.lastError;
      if (err) {
        reject(new Error(err.message));
        return;
      }
      resolve(response);
    });
  });
}

async function getVisibleTextFromActiveTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active tab found.");

    const res = await sendMessageToTab(tab.id, { type: "AI_PAGE_ASSISTANT_GET_VISIBLE_TEXT" });
    if (!res?.ok) throw new Error(res?.error || "Failed to extract page text.");
    return res.text || "";
  } catch (err) {
    throw new Error(toUserMessage(err));
  }
}

async function callBackend(text, task) {
  try {
    const input = String(text || "").trim();
    if (!input) throw new Error("No text provided.");

    const resp = await fetch(`${BACKEND_BASE_URL}/summarize`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: input,
        task,
      }),
    });

    let data;
    try {
      data = await resp.json();
    } catch {
      // ignore JSON parse errors; handled below
    }

    if (!resp.ok) {
      const msg =
        data?.error?.message ||
        data?.error ||
        data?.message ||
        `Backend request failed (${resp.status} ${resp.statusText})`;
      throw new Error(msg);
    }

    const output = data?.output;
    if (!output || typeof output !== "string") throw new Error("Backend returned no output.");
    return output.trim();
  } catch (err) {
    throw new Error(toUserMessage(err));
  }
}

async function summarizeWithBackend(pageText) {
  const { text, clipped } = clampText(pageText, MAX_INPUT_CHARS);
  const out = await callBackend(text, "summarize");
  return clipped ? `${out}\n\n(Trimmed input to ${MAX_INPUT_CHARS} characters for reliability.)` : out;
}

async function explainSelectionWithBackend(selectedText) {
  const input = String(selectedText || "").trim();
  if (!input) throw new Error("No selected text found. Select text on the page first.");
  const { text, clipped } = clampText(input, MAX_INPUT_CHARS);
  const out = await callBackend(text, "explain");
  return clipped ? `${out}\n\n(Trimmed selection to ${MAX_INPUT_CHARS} characters for reliability.)` : out;
}

async function getLastSelectionFromBackground() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active tab found.");
    const res = await sendMessageToBackground({
      type: "AI_PAGE_ASSISTANT_GET_LAST_SELECTION",
      tabId: tab.id,
    });
    if (!res?.ok) throw new Error(res?.error || "Failed to get last selection.");
    return res.text || "";
  } catch (err) {
    throw new Error(toUserMessage(err));
  }
}

async function onSummarize() {
  setLoading(true);
  summaryEl.value = "";
  setStatus("Extracting visible text...");

  try {
    const text = await getVisibleTextFromActiveTab();
    if (!text.trim()) {
      setStatus("No visible text found on this page.");
      return;
    }

    setStatus("Sending to local backend...");
    const summary = await summarizeWithBackend(text);
    summaryEl.value = summary;
    markFreshOutput();
    setStatus("Done.");
  } catch (err) {
    setStatus(toUserMessage(err));
  } finally {
    setLoading(false);
  }
}

async function onExplainSelection() {
  setLoading(true);
  summaryEl.value = "";
  setStatus("Getting selected text...");

  try {
    const selected = await getLastSelectionFromBackground();
    if (!selected.trim()) {
      setStatus("No selected text captured yet. Select text on the page, then try again.");
      return;
    }

    setStatus("Sending selection to local backend...");
    const explanation = await explainSelectionWithBackend(selected);
    summaryEl.value = explanation;
    markFreshOutput();
    setStatus("Done.");
  } catch (err) {
    setStatus(toUserMessage(err));
  } finally {
    setLoading(false);
  }
}

summarizeBtn.addEventListener("click", onSummarize);
explainBtn.addEventListener("click", onExplainSelection);
copyBtn.addEventListener("click", copyResult);

// Initial state
setLoading(false);

