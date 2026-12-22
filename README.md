# GANVIA AI
**One Platform. Every Intelligence.**

GANVIA AI is an open-source AI workspace for connecting user-owned AI providers, chatting with models, and eventually extending workflows with custom plugins and creative tools.

## Current status

- React + Vite dashboard with dark/light themes.
- Chat interface wired to a configurable GANVIA API endpoint.
- Provider/model selector and an API-key field held in page memory only.
- Backend prototype supports OpenAI, OpenRouter, Anthropic, and Gemini.
- Cloudflare Workers entrypoint is prepared; it is not deployed yet.
- Worker includes strict request-shape checks, request-size limits, safe error responses, and an approximate Cloudflare rate-limit binding.
- Models, image studio, account features, and plugin execution remain under development.

## Hosting plan: Cloudflare Workers Free

The backend is prepared for Cloudflare Workers. The intended hosting tier is the **Free plan only**. Do not enable paid services, Workers Paid, paid add-ons, or a paid trial. If the dashboard asks for payment details or a plan upgrade to continue, stop and do not proceed.

The frontend remains on GitHub Pages. The Worker configuration is in `wrangler.jsonc`; its default allowed website origin is `https://lokilancer.github.io`.

### Deploy the Worker (manual, after you authorize Cloudflare)

1. Install Node.js 22 or later.
2. In a terminal at the repository root, run `npm install`.
3. Check that the `namespace_id` in `wrangler.jsonc` is an unused positive integer in your Cloudflare account. Change it if that ID is already used by another rate-limit binding in your account.
4. Run `npx wrangler login` and authorize the Cloudflare account in the browser.
5. Confirm the Cloudflare account is on the Free plan and do not add paid services.
6. Run `npm run worker:deploy`.
7. Copy the resulting Worker URL (usually `https://ganvia-ai-api.<your-subdomain>.workers.dev`).
8. In GitHub repository Settings → Secrets and variables → Actions → Variables, create `VITE_API_BASE_URL` with that Worker URL, without a trailing slash.
9. Re-run the GitHub Pages workflow.

No provider API key is required for deploying the Worker. Each person enters their own provider key in the chat page.

**Do not share Cloudflare passwords, login codes, or API tokens in chat.** Do not create a paid account or provide payment details for this setup.

## Important limits and security status

- The Worker accepts user-supplied provider keys in the `X-GANVIA-Provider-Key` header and forwards requests to the selected provider. The key is not intentionally written to a database or logged by this code, but it passes through the GANVIA backend and its hosting infrastructure. This is not end-to-end private.
- The Worker has origin checks, strict request-shape validation, request-size limits, and safe error responses. CORS/origin checks are not authentication and do not prevent direct requests from scripts or command-line clients.
- The Worker rate-limit binding is configured for 20 chat requests per 60 seconds per client IP. Cloudflare documents this limiter as approximate and location-local, not a strict global quota. People sharing one public IP may share the same limit. It is an abuse-reduction measure, not user authentication or a per-user quota.
- The chat endpoint fails closed with HTTP 503 if its rate-limit binding is missing or unavailable. The `/health` response reports whether the binding is configured.
- This prototype still does **not** have user accounts, verified user identities, per-user quotas, or a verified anti-abuse challenge. Do not treat it as production-ready or expose valuable provider keys until the remaining controls are added and reviewed.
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

1. Review and test the Worker security controls before public production use.
2. Deploy the Worker on Cloudflare Workers Free after account authorization.
3. Add user accounts, verified identity, and user-scoped quotas before offering public access.
4. Expand live provider and model support.
5. Conversation history and user settings.
6. Custom plugin SDK, permission system, builder, and marketplace.
7. Image generation integrations.
8. GANVIA VAULT browser extension for Chrome, Brave, and Firefox.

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
