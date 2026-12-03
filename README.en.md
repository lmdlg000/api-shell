# api-shell

A terminal-style API console. Pure front-end, no build step. It opens directly on the settings page; switch to chat once configured.

## Quick start

1. Serve `index.html` with any static server (for example `python -m http.server 8000`). Some browsers restrict `file://` access.
2. Under **Settings → Providers**, pick a provider (DeepSeek / OpenAI / Anthropic / Kimi / Zhipu / DashScope / SiliconFlow / OpenRouter / MiniMax / StepFun / custom OpenAI-compatible).
3. Fill in Base URL, API key and model, then click **Test connection & fetch models**.
4. Click **Chat** in the top bar to start.

The legacy demo is still available at <https://cdn.deepseek.com/chat-demo>.

## Features

- **Settings**: the full settings panel lives in the right-hand main area, split into Overview, Providers, Prompts / Variables, Balance / Pricing and General / Data. The side highlight follows scrolling.
- **Providers**: every preset links to its platform, API docs and pricing page. Supports custom OpenAI-compatible endpoints, Base URL, key, model, temperature, max output and history length.
- **Prompts**: system prompt, message template, custom and built-in variables (`{{date}}`, `{{input}}`, `{{model}}`, ...), four presets and live preview.
- **Thinking / Search**: thinking mode (follow / on / off), reasoning effort (OpenAI / OpenRouter / custom), thinking budget; web search, deep thinking search, read links, content safety and image moderation. Effort is disabled automatically when thinking is off.
- **User metadata**: UI language, user language and region. The latter two are appended to the system prompt and sent as request metadata.
- **Attachments**: images (≤8MB, compressed to JPEG), text/code (≤300KB), PDF/Word/Excel/PPT (≤2MB, sent as base64; parseability depends on the model). Select, paste or drop files.
- **Messages**: Markdown (tables, lists, links) and Mermaid diagrams; edit message, regenerate, continue, read aloud and voice input.
- **Sessions**: automatic/manual titles, rename, delete, new chat; history export and import (import overwrites existing sessions).
- **Costs**: estimates from reference pricing and a heuristic tokenizer; API balance queries where available (DeepSeek / Kimi / SiliconFlow / OpenRouter / StepFun) or manual balance. The composer shows balance, estimated cost for this turn and session cost.
- **UI**: 简体中文 / 繁體中文 / English; terminal colors, scanlines and compact mode.

## Data and privacy

Config, API keys, sessions and usage are stored in browser `localStorage` and never uploaded. Clearing browser data removes them; be careful on shared devices. Config and history can be exported as JSON backups.

## Notes

- Pricing is indicative; peak/off-peak providers are filled with off-peak rates. Always check the official pricing page.
- The tokenizer is a character-level heuristic (CJK 1 char ≈ 1 token, English 4 chars ≈ 1 token) and may differ by ±20%; actual billing follows the API `usage` field.
- Direct provider calls may be blocked by CORS. If you see `Failed to fetch`, use a browser-compatible gateway.
- Search / read-link / safety fields are DeepSeek server-side tool parameters and may be ignored by other providers.

## Files

- `index.html` — new entry point
- `static/terminal/terminal.js` — application logic
- `static/terminal/terminal.css` — terminal styling
- `static/terminal/i18n.js` — zh-CN / zh-TW / en dictionaries
- `static/terminal/marked.min.js`, `mermaid.min.js` — local Markdown / Mermaid renderers
- `index.legacy.html` — backup of the original entry point

Other languages: [简体中文](README.md) · [繁體中文](README.zh-TW.md)
