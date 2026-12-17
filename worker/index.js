import { sendToProvider } from "../server/providers.js";

const DEFAULT_ORIGIN = "https://lokilancer.github.io";
const MAX_BODY_BYTES = 32 * 1024;

function corsHeaders(origin, allowedOrigin) {
  const headers = new Headers({
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-GANVIA-Provider-Key",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  });
  if (origin && origin === allowedOrigin) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

function json(data, status, headers) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Content-Type", "application/json; charset=utf-8");
  responseHeaders.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(data), { status, headers: responseHeaders });
}

function validChatBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return false;
  if (!["openai", "openrouter", "anthropic", "gemini"].includes(body.provider)) return false;
  if (typeof body.model !== "string" || !body.model.trim() || body.model.length > 120) return false;
  if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 40) return false;
  return body.messages.every((message) =>
    message && typeof message === "object" &&
    ["system", "user", "assistant"].includes(message.role) &&
    typeof message.content === "string" &&
    message.content.length > 0 && message.content.length <= 20_000
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const allowedOrigin = env.ALLOWED_ORIGIN || DEFAULT_ORIGIN;
    const headers = corsHeaders(origin, allowedOrigin);

    if (request.method === "OPTIONS") {
      if (origin && origin !== allowedOrigin) return new Response(null, { status: 403, headers });
      return new Response(null, { status: 204, headers });
    }

    if (origin && origin !== allowedOrigin) {
      return json({ error: "This website origin is not allowed." }, 403, headers);
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ status: "ok", service: "ganvia-api", runtime: "cloudflare-workers" }, 200, headers);
    }

    if (url.pathname !== "/api/chat") return json({ error: "Not found." }, 404, headers);
    if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, headers);

    const declaredLength = Number(request.headers.get("Content-Length") || 0);
    if (declaredLength > MAX_BODY_BYTES) return json({ error: "Request body is too large." }, 413, headers);

    const apiKey = request.headers.get("X-GANVIA-Provider-Key");
    if (!apiKey || apiKey.length > 512 || /[\\r\\n]/.test(apiKey)) {
      return json({ error: "Add your provider API key to send a request." }, 401, headers);
    }

    let body;
    try {
      const raw = await request.text();
      if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
        return json({ error: "Request body is too large." }, 413, headers);
      }
      body = JSON.parse(raw);
    } catch {
      return json({ error: "Request body must be valid JSON." }, 400, headers);
    }

    if (!validChatBody(body)) return json({ error: "Invalid chat request." }, 400, headers);

    try {
      const message = await sendToProvider({
        ...body,
        apiKey,
        appUrl: env.APP_URL || "https://lokilancer.github.io/GANVIA-AI/",
      });
      return json({ provider: body.provider, model: body.model, message }, 200, headers);
    } catch (error) {
      const status = Number.isInteger(error.status) ? error.status : 502;
      return json({
        error: error.publicMessage || "The provider request failed. Check your model, key, and provider status.",
      }, status, headers);
    }
  },
};
