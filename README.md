# GANVIA AI
**One Platform. Every Intelligence.**

GANVIA AI is an open-source AI workspace for connecting user-owned AI providers, chatting with models, and eventually extending workflows with custom plugins and creative tools.

## Current status

- React + Vite dashboard with dark/light themes.
- Chat interface wired to a configurable GANVIA API endpoint.
- Provider/model selector and an API-key field held in page memory only.
- Backend prototype supports OpenAI, OpenRouter, Anthropic, and Gemini.
- Cloudflare Workers entrypoint is prepared; it is not deployed yet.
- Models, image studio, account features, and plugin execution remain under development.

## Hosting plan: Cloudflare Workers Free

The backend is prepared for Cloudflare Workers. The intended hosting tier is the **Free plan only**. Do not enable paid services, Workers Paid, paid add-ons, or a paid trial. If the dashboard asks for payment details or a plan upgrade to continue, stop and do not proceed.

The frontend remains on GitHub Pages. The Worker configuration is in `wrangler.jsonc`; its default allowed website origin is `https://lokilancer.github.io`.

### Deploy the Worker (manual, after you authorize Cloudflare)

1. Install Node.js 22 or later.
2. In a terminal at the repository root, run `npm install`.
3. Run `npx wrangler login` and authorize the Cloudflare account in the browser.
4. Confirm the Cloudflare account is on the Free plan and do not add paid services.
5. Run `npm run worker:deploy`.
6. Copy the resulting Worker URL (usually `https://ganvia-ai-api.<your-subdomain>.workers.dev`).
7. In GitHub repository Settings → Secrets and variables → Actions → Variables, create `VITE_API_BASE_URL` with that Worker URL, without a trailing slash.
8. Re-run the GitHub Pages workflow.

No provider API key is required for deploying the Worker. Each person enters their own provider key in the chat page.

**Do not share Cloudflare passwords, login codes, or API tokens in chat.** Do not create a paid account or provide payment details for this setup.

## Important limits and security status

- The Worker accepts user-supplied provider keys in the `X-GANVIA-Provider-Key` header and forwards requests to the selected provider. The key is not intentionally written to a database or logged by this code, but it passes through the GANVIA backend and its hosting infrastructure. This is not end-to-end private.
- The Worker has origin checks and request-size/schema validation. CORS/origin checks are not authentication and do not prevent direct requests from scripts or command-line clients.
- This prototype does **not** yet have user accounts, per-user quotas, durable rate limiting, or a verified anti-abuse challenge. Do not treat it as production-ready or expose valuable provider keys until those controls are added and reviewed.
- Free hosting does not mean provider API calls are free. OpenAI, Gemini, Anthropic, OpenRouter, and other providers may charge separately according to their own terms and usage.
- Cloudflare's Free plan has usage limits. Keep the project within the current published Free limits; no paid upgrade is part of this project.

## Worker API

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

## Local development

Frontend:

```bash
npm install
npm run dev
```

Worker local preview:

```bash
npm install
npm run worker:dev
```

The legacy Express backend remains available for local experiments with `npm run server`; the deployed backend target is the Cloudflare Worker.

## Roadmap

1. Add and review free anti-abuse controls and per-user quotas before public production use.
2. Deploy the Worker on Cloudflare Workers Free after account authorization.
3. Expand live provider and model support.
4. Conversation history and user settings.
5. Custom plugin SDK, permission system, builder, and marketplace.
6. Image generation integrations.
7. GANVIA VAULT browser extension for Chrome, Brave, and Firefox.

## Security principles

- Users supply their own API keys; no shared or pre-filled keys.
- Never commit API keys, tokens, or `.env` files.
- Do not store API keys in browser localStorage or cloud sync.
- Production credentials require reviewed encryption and user-scoped access controls.
- Browser extension credentials should be encrypted locally; sync must be opt-in.
- Plugins require explicit permissions and isolated execution.

## Technology

React, Vite, JavaScript, Cloudflare Workers, Express (local legacy backend), and Lucide icons.

## License

MIT
