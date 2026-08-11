// FREE-TIER VERSION: runs on Google Gemini. Auto-detects usable models and
// automatically falls back to the next one if a model has no free quota.
// Requires GEMINI_API_KEY in Netlify environment variables (free key from aistudio.google.com).
// Carried over from v9 unchanged.

let cachedModels = null;
let workingModel = null;

async function listCandidates(key) {
  if (cachedModels) return cachedModels;
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?key=" + key);
  const data = await res.json();
  if (!data.models) throw new Error("Could not list models: " + JSON.stringify(data.error || data));
  const usable = data.models
    .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map((m) => m.name.replace(/^models\//, ""))
    .filter((n) => !/image|tts|embed|audio|live/i.test(n));

  // Stable (non-preview/exp) flash models first, newest first, then stable others,
  // then previews as a last resort.
  const stable = usable.filter((n) => !/preview|exp/i.test(n));
  const stableFlash = stable.filter((n) => /flash/i.test(n)).sort((a, b) => b.localeCompare(a));
  const stableOther = stable.filter((n) => !/flash/i.test(n)).sort((a, b) => b.localeCompare(a));
  const previews = usable.filter((n) => /preview|exp/i.test(n)).sort((a, b) => b.localeCompare(a));
  cachedModels = [...stableFlash, ...stableOther, ...previews];
  return cachedModels;
}

async function callModel(key, model, parts, maxTokens) {
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + key,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.9 },
      }),
    }
  );
  return { status: response.status, data: await response.json() };
}

export async function handler(event) {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
  };

  if (event.httpMethod === "OPTIONS") return { statusCode: 200, headers, body: "" };
  if (event.httpMethod !== "POST")
    return { statusCode: 405, headers, body: JSON.stringify({ error: "POST only" }) };
  if (!process.env.GEMINI_API_KEY)
    return { statusCode: 500, headers, body: JSON.stringify({ error: "GEMINI_API_KEY is not set in Netlify environment variables" }) };

  try {
    const key = process.env.GEMINI_API_KEY;
    const body = JSON.parse(event.body || "{}");

    const parts = [];
    for (const msg of body.messages || []) {
      const content = Array.isArray(msg.content) ? msg.content : [{ type: "text", text: String(msg.content) }];
      for (const block of content) {
        if (block.type === "text") {
          parts.push({ text: block.text });
        } else if (block.type === "document" && block.source && block.source.type === "base64") {
          parts.push({ inline_data: { mime_type: block.source.media_type || "application/pdf", data: block.source.data } });
        }
      }
    }

    const maxTokens = body.max_tokens || 1400;
    const candidates = workingModel ? [workingModel, ...(await listCandidates(key)).filter((m) => m !== workingModel)] : await listCandidates(key);

    const tried = [];
    for (const model of candidates.slice(0, 6)) {
      const { data } = await callModel(key, model, parts, maxTokens);

      if (data.error) {
        tried.push(model);
        const msg = data.error.message || "";
        // No free quota for this model, or model unavailable: try the next one.
        if (/quota|not found|not available|unsupported/i.test(msg)) continue;
        // A different kind of error (bad request etc): report it.
        return { statusCode: 500, headers, body: JSON.stringify({ error: msg + " (model: " + model + ")" }) };
      }

      const text = (((data.candidates || [])[0] || {}).content || {}).parts
        ? data.candidates[0].content.parts.map((p) => p.text || "").join("")
        : "";
      workingModel = model;
      return { statusCode: 200, headers, body: JSON.stringify({ content: [{ type: "text", text }] }) };
    }

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error:
          "No model with free quota responded. Tried: " + tried.join(", ") +
          ". Your Google account's free tier may not cover text models right now, check limits at https://aistudio.google.com",
      }),
    };
  } catch (e) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: String(e) }) };
  }
}
