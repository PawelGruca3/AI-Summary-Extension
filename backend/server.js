import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const MAX_INPUT_CHARS = 3000;

function requireString(v, name) {
  if (typeof v !== "string") throw new Error(`${name} must be a string.`);
  return v;
}

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

// Single endpoint used for both "summarize" and "explain".
app.post("/summarize", async (req, res) => {
  try {
    if (!OPENAI_API_KEY) {
      res.status(500).json({ ok: false, error: "Missing OPENAI_API_KEY on the server." });
      return;
    }

    const text = requireString(req.body?.text, "text").trim().slice(0, MAX_INPUT_CHARS);
    const task = (req.body?.task || "summarize") === "explain" ? "explain" : "summarize";

    if (!text) {
      res.status(400).json({ ok: false, error: "No text provided." });
      return;
    }

    const clipped = task === "explain" ? text.slice(0, 4000) : text.slice(0, 12000);
    const system =
      task === "explain"
        ? "Explain selected text simply and clearly in 3-6 bullet points."
        : "You summarize web pages. Produce a short, clear summary in 3-5 bullet points.";
    const user =
      task === "explain"
        ? `Explain this selection:\n\n${clipped}`
        : `Summarize this page content:\n\n${clipped}`;

    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        temperature: 0.2,
        max_tokens: task === "explain" ? 220 : 200,
      }),
    });

    const data = await resp.json().catch(() => null);

    if (!resp.ok) {
      const msg =
        data?.error?.message ||
        data?.message ||
        `OpenAI request failed (${resp.status} ${resp.statusText})`;
      res.status(502).json({ ok: false, error: msg });
      return;
    }

    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== "string") {
      res.status(502).json({ ok: false, error: "OpenAI returned no content." });
      return;
    }

    res.json({ ok: true, output: content.trim() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});

app.listen(PORT, () => {
  console.log(`AI Page Assistant backend listening on http://localhost:${PORT}`);
});

