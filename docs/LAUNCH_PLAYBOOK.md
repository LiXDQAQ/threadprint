# ThreadPrint — 商业验证、Creem.io 收款与冷启动上线手册

## 一、为什么这个项目极易出单（已验证商业逻辑）
1. **搜索需求极大**：Chrome 商店每天海量搜索 `export ChatGPT to PDF`、`export Claude to Markdown`、`save Gemini chat`。
2. **竞品定价高 + 痛点明确**：TidyChats / SaveAI 收 `$6.99–$9.99/月`，GPTs Exporter 收 `$42/年`，而且不少竞品走云端渲染存在隐私担忧。
3. **转化漏斗设计**：
   - 免费版完整开放 Markdown / TXT / JSON 导出 + **免费实时预览 3 套出版级 PDF 排版主题**（先让用户在自己真实对话上看到惊艳排版，再点 Save as PDF / Word 时顺滑引导 `$9` 买断）。

---

## 二、现在剩下的唯一阻塞项（需要你本人操作，约 15 分钟）
1. **开通 Creem.io（大陆个人身份证 + 支付宝提现）**：
   - 登录 https://www.creem.io 完成个人 KYC + 绑定支付宝。
   - 建商品 `ThreadPrint Pro (Lifetime)`，定价 `$9`（早鸟），开启 **License Key**。
2. **部署免费 Cloudflare Worker（保护 Creem API Key，0 成本）**：
   ```bash
   cd cloudflare-worker
   npx wrangler login
   npx wrangler secret put CREEM_API_KEY
   npx wrangler deploy
   ```
   部署完拿到 Worker URL（如 `https://threadprint-license-proxy.xxx.workers.dev`），填入 `extension/src/config.js` 的 `LICENSE_PROXY_URL` 和 `CHECKOUT_URL`，把 `ALLOW_DEMO_KEY` 改为 `false`。
3. **上架 Chrome Web Store（用你同一张 $5 开发者账号，0 额外费用）**：
   - 上传 `threadprint-v1.0.0.zip`
   - 隐私政策填：`https://lixdqaq.github.io/threadprint/privacy.html`

---

## 三、冷启动发帖文案（直接复制发到高转化社区）

### 1. Reddit（`r/ClaudeAI`、`r/ChatGPT`、`r/ObsidianMD`、`r/SideProject`）
> **Title**: I got tired of paying $9/month just to export Claude/ChatGPT threads to clean PDFs & Obsidian, so I built a 100% local Chrome extension
>
> **Body**:
> Native Ctrl+P on ChatGPT/Claude/Gemini cuts off scroll containers, slices code blocks in half, and prints dark-mode pages. Most multi-AI export extensions either charge $7–$10/month subscriptions or send your private chats to their cloud servers.
>
> So I built **ThreadPrint**:
> - Works across **ChatGPT, Claude, Gemini, DeepSeek & Perplexity** in one lightweight extension
> - **100% local** in Chrome (zero servers ever see your chats)
> - **Selective message checkboxes** + "AI Answers Only" mode (turn a messy back-and-forth chat into a clean standalone report)
> - **3 live-preview PDF themes** (Technical Docs, Academic Serif, Executive Brief)
> - **Obsidian / Notion YAML frontmatter** + Word (`.doc`) + clean Markdown
>
> Markdown/TXT/JSON export + live theme preview are **free forever**; Pro PDF/Word/Obsidian export is a one-time **$9 early-bird lifetime** license.
> Live preview & download: https://lixdqaq.github.io/threadprint/

### 2. Hacker News（`Show HN`）
> **Title**: `Show HN: ThreadPrint – Local-first Chrome extension to export AI chats to PDF & Obsidian`
