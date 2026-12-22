import { sendToProvider } from "../server/providers.js";

const DEFAULT_ORIGIN = "https://lokilancer.github.io";
const MAX_BODY_BYTES = 32 * 1024;
const RATE_LIMIT = 20;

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
  responseHeaders.set("X-Content-Type-Options", "nosniff");
  return new Response(JSON.stringify(data), { status, headers: responseHeaders });
}

function validChatBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return false;
  if (Object.keys(body).some((key) => !["provider", "model", "messages"].includes(key))) return false;
  if (!["openai", "openrouter", "anthropic", "gemini"].includes(body.provider)) return false;
  if (typeof body.model !== "string" || !body.model.trim() || body.model.length > 120 || /[\r\n\0]/.test(body.model)) return false;
  if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 40) return false;

  let hasUserMessage = false;
  return body.messages.every((message) => {
    if (!message || typeof message !== "object" || Array.isArray(message)) return false;
    if (Object.keys(message).some((key) => !["role", "content"].includes(key))) return false;
    if (!["system", "user", "assistant"].includes(message.role)) return false;
    if (message.role === "user") hasUserMessage = true;
    return typeof message.content === "string" &&
      message.content.trim().length > 0 &&
      message.content.length <= 20_000;
  }) && hasUserMessage;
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
      return json({
        status: "ok",
        service: "ganvia-api",
        runtime: "cloudflare-workers",
        rateLimitConfigured: Boolean(env.GANVIA_RATE_LIMITER),
      }, 200, headers);
    }

    if (url.pathname !== "/api/chat") return json({ error: "Not found." }, 404, headers);
    if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, headers);

    // Fail closed: never run the public chat proxy without its configured limiter.
    if (!env.GANVIA_RATE_LIMITER) {
      return json({ error: "API protection is not configured. Please try again later." }, 503, headers);
    }

    const declaredLengthHeader = request.headers.get("Content-Length");
    if (declaredLengthHeader && (!/^\d+$/.test(declaredLengthHeader) || Number(declaredLengthHeader) > MAX_BODY_BYTES)) {
      return json({ error: "Request body is too large or has an invalid length." }, 413, headers);
    }

    const apiKeyHeader = request.headers.get("X-GANVIA-Provider-Key");
    const apiKey = apiKeyHeader?.trim();
    if (!apiKey || apiKey.length > 512 || /[\r\n\0]/.test(apiKey)) {
      return json({ error: "Add your provider API key to send a request." }, 401, headers);
    }

    const clientIp = request.headers.get("CF-Connecting-IP");
    if (!clientIp) return json({ error: "Unable to verify the request source." }, 400, headers);

    try {
      const { success } = await env.GANVIA_RATE_LIMITER.limit({ key: clientIp });
      if (!success) {
        return json({ error: "Too many requests. Please wait a minute and try again." }, 429, headers);
      }
    } catch {
      return json({ error: "Request protection is temporarily unavailable." }, 503, headers);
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
