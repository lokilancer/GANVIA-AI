# GANVIA AI
**One Platform. Every Intelligence.**

GANVIA AI is an open-source AI workspace for connecting user-owned AI providers, chatting with models, and eventually extending workflows with custom plugins and creative tools.

## Current status

- React + Vite dashboard with dark/light themes.
- Chat interface wired to a configurable GANVIA API endpoint.
- Provider/model selector and an API-key field held in page memory only.
- Backend prototype supports OpenAI, OpenRouter, Anthropic, and Gemini.
- Models, image studio, account features, and plugin execution remain under development.

## Live chat configuration

The GitHub Pages frontend cannot run the Node.js backend. The backend must first be deployed to a trusted HTTPS Node.js host.

After deployment, add a **GitHub Actions repository variable** named `VITE_API_BASE_URL` with the backend's base URL (for example, `https://your-api.example`, without a trailing slash). The Pages workflow injects this public URL at build time. Do not put provider API keys in GitHub variables or repository files.

In the chat page, users select a supported provider, enter their own model name and API key, and send a message. The key is held only in the current page's memory and sent in the `X-GANVIA-Provider-Key` header to the configured GANVIA backend. The backend then forwards the request to the selected AI provider. This means the backend operator and its hosting infrastructure are in the request path; do not describe this prototype as end-to-end private or production-ready.

**Do not use valuable production API keys until the backend has authentication, stronger abuse protection, and a reviewed deployment.** The current backend has basic origin allowlisting and IP-based rate limiting, but no user accounts or per-user quotas.

## Backend API

Install dependencies and run locally:

```bash
npm install
npm run server
```

Set environment variables in the hosting environment:
- `PORT` (optional; defaults to `8787`)
- `ALLOWED_ORIGINS` (comma-separated allowed website origins; for local development use `http://localhost:5173`)

Health check: `GET /health`

Chat endpoint: `POST /api/chat`

Example request body:

```json
{
  "provider": "openai",
  "model": "gpt-4o-mini",
  "messages": [{ "role": "user", "content": "Hello" }]
}
```

Send the user's provider key in the `X-GANVIA-Provider-Key` header. Supported provider IDs: `openai`, `openrouter`, `anthropic`, and `gemini`.

## Run the frontend locally

```bash
npm install
npm run dev
```

For local live-chat testing, set `VITE_API_BASE_URL` in the Vite environment to your local backend URL and allow the local frontend origin in `ALLOWED_ORIGINS`.

## Roadmap

1. Secure backend deployment, authentication, and per-user abuse controls.
2. Expand live provider and model support.
3. Conversation history and user settings.
4. Custom plugin SDK, permission system, builder, and marketplace.
5. Image generation integrations.
6. GANVIA VAULT browser extension for Chrome, Brave, and Firefox.

## Security principles

- Users supply their own API keys; no shared or pre-filled keys.
- Never commit API keys, tokens, or `.env` files.
- Do not store API keys in browser localStorage or cloud sync.
- Production credentials require reviewed encryption and user-scoped access controls.
- Browser extension credentials should be encrypted locally; sync must be opt-in.
- Plugins require explicit permissions and isolated execution.

## Technology

React, Vite, JavaScript, Express, Zod, and Lucide icons.

## License

MIT
