# GANVIA AI
**One Platform. Every Intelligence.**

GANVIA AI is an open-source AI workspace built around user-owned provider credentials, AI conversations, model management, creative tools, and a custom plugin ecosystem.

## Current status
The repository now contains the first React + Vite frontend foundation: dashboard, navigation, chat UI, API Hub prototype, plugin manager prototype, model and image-studio placeholders, and dark/light themes.

**Important:** This is an early frontend prototype. It does not yet connect to live AI providers, persist credentials, provide authentication, or execute third-party plugins. Do not enter production API keys into the current prototype.

## Run locally
```bash
npm install
npm run dev
```

## Roadmap
1. Frontend foundation (current)
2. Authentication and secure, user-scoped credential backend
3. Live AI chat, provider adapters, model selection and conversation history
4. Custom plugin SDK, permission system, builder and marketplace
5. Image generation integrations
6. GANVIA VAULT browser extension for Chrome, Brave and Firefox

## Security principles
- Users supply their own API keys; no shared or pre-filled keys.
- Never commit API keys, tokens, or `.env` files.
- Production credentials must be encrypted and scoped to the authenticated user.
- Browser extension credentials should be encrypted locally; synchronisation must be opt-in.
- Plugins require explicit permissions and isolated execution.
- Never run arbitrary plugin code with unrestricted access.

## Technology
React, Vite, JavaScript, Lucide icons and custom responsive CSS.

## License
MIT
