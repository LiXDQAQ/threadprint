# ThreadPrint — Export ChatGPT, Claude, Gemini & DeepSeek to PDF & Markdown

100% local-first Chrome Extension (Manifest V3) for turning AI conversations into publication-grade PDFs, Obsidian/Notion Markdown, Word (`.doc`), and offline HTML archives.

## Project Structure
- `extension/` — Ready-to-load Chrome Extension (Manifest V3, zero build step).
- `landing/` — Static marketing landing page with interactive theme switcher (`index.html`) + Privacy Policy (`privacy.html`).
- `cloudflare-worker/` — Free Cloudflare Worker proxy for Creem.io License Key activation/validation.
- `tests/` — Automated Node.js test suite (`node tests/formatters.test.mjs`).
- `docs/LAUNCH_PLAYBOOK.md` — Monetization, Creem.io setup, Chrome Web Store listing, and launch copy.

## Quick Local Test
1. Open `chrome://extensions/` → enable **Developer mode** → **Load unpacked** → select `extension/`.
2. Open any ChatGPT, Claude, Gemini, DeepSeek, or Perplexity conversation and click ThreadPrint.
3. Use demo key `THREADPRINT-PRO-DEMO-2026` to test all Pro exports locally.
