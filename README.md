# AI Group Chat

A **WhatsApp-style Multi-AI Group Chat** web application built with Next.js, TypeScript, and Tailwind CSS—designed for **Vercel** deployment with **100% browser-isolated BYOK (Bring Your Own Key)** privacy.

## Features

- **Multi-Model Group Chats:** Chat with **Claude**, **Gemini**, **ChatGPT (OpenAI)**, **DeepSeek**, **Llama**, **Grok**, and any custom **OpenRouter** model in the same room.
- **`@mention` Routing & Quick Pills:** Type `@claude`, `@gemini`, `@gpt`, `@deepseek`, or `@all` (with autocomplete popup) to message specific models or all models in parallel.
- **Discuss / Debate Mode:** Click **Discuss** to let AI models read and reply to each other for 1–3 rounds, with a **Stop** button anytime.
- **5-Box BYOK Settings:** Users enter their own **OpenRouter**, **OpenAI**, **Anthropic (Claude)**, **Google (Gemini)**, and/or **DeepSeek** keys, with routing preference (*Prefer Direct Keys* or *Prefer OpenRouter*).
- **Strict Per-User Privacy on Vercel:**
  - All API keys, rooms, personas, and messages live **only in the user's own browser** (`localStorage` + `IndexedDB`).
  - Users visiting the same Vercel link **cannot see each other's chats or API keys**.
  - `/api/chat` runs as a stateless Vercel Edge proxy with `Cache-Control: no-store` and zero logging or persistence.
- **Smart Context & Cost Tracking:** Per-message & per-room token/cost badges, configurable context window limit, and 1-click **Summarize** to compress older messages.
- **Rich Formatting:** Markdown tables, lists, syntax-highlighted code blocks with copy buttons, collapsible reasoning drawer (DeepSeek R1), quote-replies, dark/light mode, and Markdown export.

## Deploying to Vercel

1. Push this repository to GitHub (or import `F:\AI Group Chat` directly with Vercel CLI: `vercel`).
2. No server environment variables are required—every visitor enters their own API keys safely in their browser.
3. Vercel will run `npm install` and `npm run build` automatically.
