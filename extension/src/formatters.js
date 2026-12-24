// Pure, zero-dependency export formatters for ThreadPrint.
// Supports Markdown (with optional Obsidian/Notion YAML frontmatter), Plain Text, JSON,
// Word (.doc), and Publication-Grade Print/PDF HTML across 3 typography themes.

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeSlug(str) {
  return (
    String(str || 'ai-thread')
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'ai-thread'
  );
}

export function filterMessages(thread, options = {}) {
  const messages = Array.isArray(thread?.messages) ? thread.messages : [];
  const selectedIds = options.selectedIds ? new Set(options.selectedIds) : null;
  const hideUserPrompts = Boolean(options.hideUserPrompts);

  return messages.filter((m, idx) => {
    const id = m.id ?? idx;
    if (selectedIds && !selectedIds.has(id)) return false;
    if (hideUserPrompts && m.role === 'user') return false;
    return true;
  });
}

export function toMarkdown(thread, options = {}) {
  const title = (options.title || thread?.title || 'AI Conversation').trim();
  const platform = thread?.platform || 'AI Chat';
  const url = thread?.url || '';
  const exportedAt = options.exportedAt || new Date().toISOString();
  const dateOnly = exportedAt.slice(0, 10);
  const messages = filterMessages(thread, options);

  const lines = [];

  if (options.frontmatter) {
    lines.push('---');
    lines.push(`title: "${title.replace(/"/g, '\\"')}"`);
    lines.push(`source: "${platform}"`);
    if (url) lines.push(`url: "${url}"`);
    lines.push(`date: ${dateOnly}`);
    lines.push(`tags: [ai-notes, ${sanitizeSlug(platform)}]`);
    lines.push('---', '');
  }

  lines.push(`# ${title}`, '');

  if (options.includeMetadata !== false) {
    const metaParts = [`**Source:** ${platform}`, `**Exported:** ${dateOnly}`];
    if (url) metaParts.push(`**Link:** ${url}`);
    lines.push(`> ${metaParts.join(' · ')}`, '');
  }

  for (const msg of messages) {
    const label = msg.role === 'user' ? 'User' : platform;
    if (!options.hideUserPrompts) {
      lines.push(`## ${label}`, '');
    }
    lines.push((msg.markdown || msg.text || '').trim(), '');
    lines.push('---', '');
  }

  return lines.join('\n').trim() + '\n';
}

export function toPlainText(thread, options = {}) {
  const title = (options.title || thread?.title || 'AI Conversation').trim();
  const platform = thread?.platform || 'AI Chat';
  const messages = filterMessages(thread, options);

  const out = [title, '='.repeat(Math.min(60, title.length)), ''];
  if (options.includeMetadata !== false) {
    out.push(`Source: ${platform}`);
    if (thread?.url) out.push(`URL: ${thread.url}`);
    out.push(`Exported: ${new Date().toISOString().slice(0, 10)}`, '');
  }

  for (const msg of messages) {
    const label = msg.role === 'user' ? 'USER' : platform.toUpperCase();
    if (!options.hideUserPrompts) {
      out.push(`[${label}]`);
    }
    out.push((msg.text || msg.markdown || '').trim(), '', '----------------------------------------', '');
  }
  return out.join('\n').trim() + '\n';
}

export function toJson(thread, options = {}) {
  const messages = filterMessages(thread, options);
  return JSON.stringify(
    {
      title: (options.title || thread?.title || 'AI Conversation').trim(),
      platform: thread?.platform || 'AI Chat',
      url: thread?.url || '',
      exportedAt: options.exportedAt || new Date().toISOString(),
      messageCount: messages.length,
      messages: messages.map((m) => ({
        role: m.role,
        markdown: m.markdown || '',
        text: m.text || ''
      }))
    },
    null,
    2
  );
}

const THEME_STYLES = {
  technical: `
    :root { --font-body: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif; --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; --accent: #0d9488; --user-bg: #f0fdfa; --user-border: #99f6e4; --code-bg: #f8fafc; --border: #e2e8f0; --text: #0f172a; --muted: #64748b; }
    body { font-family: var(--font-body); color: var(--text); font-size: 14.5px; line-height: 1.68; }
    .doc-header { border-bottom: 2px solid var(--accent); padding-bottom: 14px; margin-bottom: 24px; }
    .doc-header h1 { font-size: 26px; letter-spacing: -0.02em; margin: 0 0 6px; }
    .msg.user { background: var(--user-bg); border: 1px solid var(--user-border); border-radius: 10px; padding: 14px 18px; }
    .msg.assistant { padding: 6px 2px; }
    .role-badge { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--accent); margin-bottom: 8px; }
  `,
  academic: `
    :root { --font-body: Georgia, "Times New Roman", "Songti SC", serif; --font-mono: ui-monospace, SFMono-Regular, Menlo, monospace; --accent: #1e293b; --user-bg: #f8fafc; --user-border: #cbd5e1; --code-bg: #f8fafc; --border: #cbd5e1; --text: #111827; --muted: #4b5563; }
    body { font-family: var(--font-body); color: var(--text); font-size: 15.5px; line-height: 1.78; }
    .doc-header { text-align: center; border-bottom: 1px solid #94a3b8; padding-bottom: 18px; margin-bottom: 28px; }
    .doc-header h1 { font-size: 27px; font-weight: 700; margin: 0 0 8px; }
    .msg.user { border-left: 3px solid #64748b; padding: 6px 0 6px 16px; color: #334155; font-style: italic; }
    .msg.assistant { padding: 6px 0; }
    .role-badge { font-family: -apple-system, sans-serif; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); margin-bottom: 6px; }
  `,
  executive: `
    :root { --font-body: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; --font-mono: ui-monospace, SFMono-Regular, Menlo, monospace; --accent: #1d4ed8; --user-bg: #eff6ff; --user-border: #bfdbfe; --code-bg: #f1f5f9; --border: #e2e8f0; --text: #111827; --muted: #475569; }
    body { font-family: var(--font-body); color: var(--text); font-size: 14.5px; line-height: 1.65; }
    .doc-header { background: #0f172a; color: #ffffff; padding: 22px 26px; border-radius: 12px; margin-bottom: 26px; }
    .doc-header h1 { font-size: 24px; margin: 0 0 6px; color: #ffffff; }
    .doc-header .doc-meta { color: #94a3b8; }
    .msg.user { background: var(--user-bg); border-left: 4px solid var(--accent); border-radius: 0 8px 8px 0; padding: 12px 16px; }
    .msg.assistant { padding: 6px 2px; }
    .role-badge { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: var(--accent); margin-bottom: 8px; }
  `
};

export function toPrintHtml(thread, options = {}) {
  const title = escapeHtml((options.title || thread?.title || 'AI Conversation').trim());
  const platform = escapeHtml(thread?.platform || 'AI Chat');
  const url = escapeHtml(thread?.url || '');
  const exportedAt = (options.exportedAt || new Date().toISOString()).slice(0, 10);
  const theme = THEME_STYLES[options.theme] ? options.theme : 'technical';
  const messages = filterMessages(thread, options);

  const blocks = messages
    .map((m) => {
      const roleClass = m.role === 'user' ? 'user' : 'assistant';
      const roleLabel = m.role === 'user' ? 'Prompt' : platform;
      const bodyHtml = m.html || `<p>${escapeHtml(m.text || m.markdown || '').replace(/\n/g, '<br>')}</p>`;
      return `
        <article class="msg ${roleClass}">
          ${options.hideUserPrompts ? '' : `<div class="role-badge">${roleLabel}</div>`}
          <div class="msg-content">${bodyHtml}</div>
        </article>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    @page { size: A4; margin: 18mm 16mm; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 32px 24px; background: #ffffff; }
    .page { max-width: 780px; margin: 0 auto; }
    .doc-meta { font-size: 12.5px; color: var(--muted); word-break: break-all; }
    .msg { margin-bottom: 20px; }
    .msg-content > :first-child { margin-top: 0; }
    .msg-content > :last-child { margin-bottom: 0; }
    h1, h2, h3, h4 { color: inherit; line-height: 1.3; margin: 18px 0 8px; page-break-after: avoid; }
    p { margin: 0 0 10px; }
    ul, ol { margin: 0 0 12px; padding-left: 22px; }
    li { margin-bottom: 4px; }
    blockquote { border-left: 3px solid var(--accent); margin: 12px 0; padding: 4px 14px; color: var(--muted); background: #f8fafc; }
    code { font-family: var(--font-mono); font-size: 0.88em; background: var(--code-bg); border: 1px solid var(--border); padding: 1px 5px; border-radius: 4px; }
    pre { font-family: var(--font-mono); font-size: 12.5px; line-height: 1.5; background: var(--code-bg); border: 1px solid var(--border); border-left: 3px solid var(--accent); border-radius: 8px; padding: 12px 14px; overflow-x: auto; white-space: pre-wrap; word-break: break-word; page-break-inside: avoid; margin: 12px 0; }
    pre code { border: none; padding: 0; background: transparent; font-size: inherit; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; page-break-inside: avoid; }
    th, td { border: 1px solid var(--border); padding: 8px 10px; text-align: left; }
    th { background: var(--code-bg); font-weight: 700; }
    a { color: var(--accent); text-decoration: underline; }
    hr { border: none; border-top: 1px solid var(--border); margin: 20px 0; }
    .doc-footer { margin-top: 32px; padding-top: 12px; border-top: 1px solid var(--border); font-size: 11px; color: #94a3b8; text-align: center; }
    @media print {
      body { padding: 0; }
      .page { max-width: 100%; }
      .msg { break-inside: avoid-page; }
    }
    ${THEME_STYLES[theme]}
  </style>
</head>
<body>
  <div class="page">
    <header class="doc-header">
      <h1>${title}</h1>
      ${
        options.includeMetadata !== false
          ? `<div class="doc-meta">${platform} · Exported ${exportedAt}${url ? ` · ${url}` : ''}</div>`
          : ''
      }
    </header>
    <main>
      ${blocks || '<p style="color:#64748b;">No messages selected.</p>'}
    </main>
    <footer class="doc-footer">Formatted locally with ThreadPrint — 100% private AI chat export</footer>
  </div>
</body>
</html>`;
}

export function toWordDocHtml(thread, options = {}) {
  const html = toPrintHtml(thread, { ...options, theme: options.theme || 'academic' });
  return html.replace(
    '<html lang="en">',
    '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40" lang="en">'
  );
}
