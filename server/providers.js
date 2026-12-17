const endpoints = {
  openai: "https://api.openai.com/v1/chat/completions",
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
  anthropic: "https://api.anthropic.com/v1/messages",
};

async function readJson(response) {
  try { return await response.json(); } catch { return {}; }
}

export async function sendToProvider({ provider, model, messages, apiKey }) {
  let response;
  if (provider === "gemini") {
    const contents = messages.filter((m) => m.role !== "system").map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));
    const systemInstruction = messages.find((m) => m.role === "system");
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents,
        ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction.content }] } } : {}),
      }),
      signal: AbortSignal.timeout(60_000),
    });
    const data = await readJson(response);
    if (!response.ok) throw providerError(response.status);
    const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim();
    if (!text) throw providerError(502);
    return text;
  }

  if (provider === "anthropic") {
    const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const conversation = messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role, content: m.content }));
    response = await fetch(endpoints.anthropic, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({ model, max_tokens: 2048, ...(system ? { system } : {}), messages: conversation }),
      signal: AbortSignal.timeout(60_000),
    });
    const data = await readJson(response);
    if (!response.ok) throw providerError(response.status);
    const text = data.content?.filter((part) => part.type === "text").map((part) => part.text).join("").trim();
    if (!text) throw providerError(502);
    return text;
  }

  response = await fetch(endpoints[provider], {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...(provider === "openrouter" ? { "HTTP-Referer": process.env.APP_URL || "https://lokilancer.github.io/GANVIA-AI/", "X-Title": "GANVIA AI" } : {}),
    },
    body: JSON.stringify({ model, messages, temperature: 0.7 }),
    signal: AbortSignal.timeout(60_000),
  });
  const data = await readJson(response);
  if (!response.ok) throw providerError(response.status);
  const text = data.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) throw providerError(502);
  return text.trim();
}

function providerError(status) {
  const error = new Error("Provider request failed");
  error.status = status === 401 || status === 403 ? 400 : 502;
  error.publicMessage = status === 401 || status === 403
    ? "The provider rejected this API key or its permissions."
    : status === 429
      ? "The provider rate limit was reached. Please wait and try again."
      : "The provider could not complete the request. Check the model name and provider status.";
  return error;
}
