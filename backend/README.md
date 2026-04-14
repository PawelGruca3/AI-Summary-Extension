# AI Page Assistant backend

Minimal local Express server that holds your OpenAI API key and exposes one endpoint used by the Chrome extension.

## Setup

1. Install deps:

```bash
cd backend
npm install
```

2. Set env vars (PowerShell):

```powershell
$env:OPENAI_API_KEY="YOUR_KEY_HERE"
```

3. Run:

```bash
npm start
```

Server listens on `http://localhost:3000`.

## API

### POST `/summarize`

Body:

```json
{ "text": "string", "task": "summarize" }
```

or:

```json
{ "text": "string", "task": "explain" }
```

Response:

```json
{ "ok": true, "output": "..." }
```

