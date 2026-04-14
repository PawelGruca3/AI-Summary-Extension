# AI Page Assistant (Chrome Extension + Local Backend)

AI Page Assistant is a **Manifest v3 Chrome Extension** that can:

- **Summarize the current page** (based on page text)
- **Explain selected text** (highlight text on the page, then ask for an explanation)

To avoid exposing secrets in the extension, all OpenAI calls are routed through a **minimal local Node.js/Express backend** where your `OPENAI_API_KEY` lives.

---

## Features

- **Summarize Page**: Extracts `document.body.innerText` via a content script and sends (trimmed) text to the backend for a short summary.
- **Explain Selection**: Captures the last selected text on mouseup, stores it in the background service worker (per-tab), and sends it to the backend for a simple explanation.
- **Copy to Clipboard**: Copies the result (summary/explanation) from the popup.
- **Modern dark popup UI**: Compact layout, loading indicator, subtle result animation.
- **Reliability safeguards**:
  - Input is trimmed to **3000 characters** before sending
  - Friendly error messages (e.g., backend not running)
  - Buttons disabled while loading

---

## Screenshots

Add your screenshots to a folder like `docs/` and link them here.

- **Popup (idle)**: _screenshot placeholder_
- **Summarize Page result**: _screenshot placeholder_
- **Explain Selection result**: _screenshot placeholder_

Example markdown (replace with real paths):

```md
![Popup UI](docs/popup.png)
![Summary Result](docs/summary.png)
![Explain Selection](docs/explain.png)
```

---

## Project structure

```
.
├─ ai-page-assistant/          # Chrome extension (MV3)
│  ├─ manifest.json
│  ├─ popup.html
│  ├─ popup.js
│  ├─ content.js
│  ├─ background.js
│  └─ styles.css
└─ backend/                    # Local Express server (holds OPENAI_API_KEY)
   ├─ package.json
   ├─ server.js
   └─ README.md
```

---

## Install / Load the Chrome extension (MV3)

1. Open Chrome extensions page: `chrome://extensions`
2. Enable **Developer mode** (top-right)
3. Click **Load unpacked**
4. Select the folder: `ai-page-assistant/`
5. Pin the extension (optional) and open any webpage

Notes:
- The extension calls your local backend at `http://localhost:3000`.
- If you change files, click **Reload** on `chrome://extensions`.

---

## Run the backend (local)

### Prerequisites

- Node.js 18+ recommended (so `fetch` is available in Node)

### Install dependencies

```bash
cd backend
npm install
```

### Set your OpenAI API key (PowerShell)

```powershell
$env:OPENAI_API_KEY="YOUR_KEY_HERE"
```

Optional: copy `backend/.env.example` to `backend/.env` and set values there (do **not** commit it).

### Start server

```bash
npm start
```

The server listens on `http://localhost:3000`.

### Health check

Open in a browser:

- `http://localhost:3000/health`

---

## How it works (high level)

- **`content.js`**:
  - Responds to popup requests for page text
  - Captures selected text on `mouseup` and sends it to the service worker
- **`background.js`**:
  - Stores last selection per tab
  - Lets the popup request the stored selection
- **`popup.js`**:
  - Calls the content script / background worker
  - Sends trimmed text to the backend (`/summarize`)
  - Displays the result + supports Copy
- **`backend/server.js`**:
  - One endpoint `POST /summarize` that calls OpenAI using `OPENAI_API_KEY`

---

## Future improvements

- **Better text extraction**: Switch from `innerText` to “visible text only”, remove nav/footer, de-duplicate, and/or summarize per-section.
- **Config UI**: Let users set backend URL, output style, bullet count, and language.
- **Streaming responses**: Stream tokens from backend to popup for faster perceived performance.
- **Per-domain preferences**: Different prompts for docs vs news vs social media.
- **Selection preview**: Show the last captured selection in the popup before sending.
- **Backend hardening**: Add rate limiting, request IDs, timeouts, and structured logging.
- **Packaging**: Add a root-level script to run backend + open Chrome instructions.

---

## Security notes

- Do **not** put your OpenAI API key in extension files.
- The backend is intended for **local development**. If you deploy it, add authentication and restrict CORS appropriately.

