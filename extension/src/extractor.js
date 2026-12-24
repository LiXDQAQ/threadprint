// Resilient multi-platform AI conversation extractor.
// Injected into the active tab on demand via chrome.scripting.executeScript.
// Supports ChatGPT, Claude, Gemini, DeepSeek, Perplexity, plus universal selection/article fallback.

(() => {
  const HOST = location.hostname.toLowerCase();

  function detectPlatform() {
    if (HOST.includes('chatgpt.com') || HOST.includes('chat.openai.com')) return 'ChatGPT';
    if (HOST.includes('claude.ai')) return 'Claude';
    if (HOST.includes('gemini.google.com')) return 'Gemini';
    if (HOST.includes('deepseek.com')) return 'DeepSeek';
    if (HOST.includes('perplexity.ai')) return 'Perplexity';
    return 'Web Page';
  }

  // Strip UI chrome (copy code buttons, feedback icons, hidden sr-only labels) before converting
  function cloneCleanNode(node) {
    const clone = node.cloneNode(true);
    const junkSelectors = [
      'button',
      'svg',
      'nav',
      'footer',
      'script',
      'style',
      'textarea',
      'input',
      '[role="toolbar"]',
      '[aria-hidden="true"]',
      '.sr-only',
      '[data-testid="copy-turn-action-button"]',
      '[data-testid="good-response-turn-action-button"]',
      '[data-testid="bad-response-turn-action-button"]'
    ];
    clone.querySelectorAll(junkSelectors.join(',')).forEach((el) => el.remove());
    return clone;
  }

  function escapeHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function detectCodeLang(preEl) {
    const code = preEl.querySelector('code');
    const cls = `${preEl.className || ''} ${code?.className || ''}`;
    const match = cls.match(/language-([a-z0-9+#_-]+)/i);
    if (match) return match[1].toLowerCase();
    // ChatGPT/Claude often put language label in a sibling/header span
    const header = preEl.querySelector('span, div');
    if (header && header.textContent && header.textContent.trim().length <= 16) {
      const candidate = header.textContent.trim().toLowerCase();
      if (/^[a-z0-9+#_-]+$/.test(candidate) && candidate !== 'copy') return candidate;
    }
    return '';
  }

  function nodeToMarkdown(node) {
    if (!node) return '';
    if (node.nodeType === Node.TEXT_NODE) {
      return node.nodeValue || '';
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';

    const tag = node.tagName.toLowerCase();
    if (['script', 'style', 'button', 'svg', 'noscript'].includes(tag)) return '';

    if (tag === 'pre') {
      const codeEl = node.querySelector('code');
      const lang = detectCodeLang(node);
      const codeText = (codeEl ? codeEl.textContent : node.textContent) || '';
      return `\n\`\`\`${lang}\n${codeText.replace(/\n$/, '')}\n\`\`\`\n\n`;
    }

    if (tag === 'code') {
      return `\`${(node.textContent || '').replace(/`/g, '\\`')}\``;
    }

    if (tag === 'br') return '\n';
    if (tag === 'hr') return '\n---\n\n';

    const inner = () => Array.from(node.childNodes).map(nodeToMarkdown).join('');

    if (/^h[1-6]$/.test(tag)) {
      const level = Number(tag[1]);
      return `\n${'#'.repeat(level)} ${inner().trim()}\n\n`;
    }
    if (tag === 'p') {
      const t = inner().trim();
      return t ? `${t}\n\n` : '';
    }
    if (tag === 'strong' || tag === 'b') {
      const t = inner().trim();
      return t ? `**${t}**` : '';
    }
    if (tag === 'em' || tag === 'i') {
      const t = inner().trim();
      return t ? `*${t}*` : '';
    }
    if (tag === 'a') {
      const href = node.getAttribute('href') || '';
      const t = inner().trim() || href;
      return href && !href.startsWith('javascript:') ? `[${t}](${href})` : t;
    }
    if (tag === 'blockquote') {
      const lines = inner()
        .trim()
        .split('\n')
        .map((l) => `> ${l}`)
        .join('\n');
      return `\n${lines}\n\n`;
    }
    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(node.children).filter((c) => c.tagName.toLowerCase() === 'li');
      const rendered = items
        .map((li, idx) => {
          const prefix = tag === 'ol' ? `${idx + 1}. ` : '- ';
          return `${prefix}${nodeToMarkdown(li).trim().replace(/\n+/g, '\n   ')}`;
        })
        .join('\n');
      return `\n${rendered}\n\n`;
    }
    if (tag === 'table') {
      const rows = Array.from(node.querySelectorAll('tr'));
      if (!rows.length) return '';
      const matrix = rows.map((tr) =>
        Array.from(tr.querySelectorAll('th, td')).map((cell) =>
          (cell.textContent || '').trim().replace(/\|/g, '\\|').replace(/\n+/g, ' ')
        )
      );
      const colCount = Math.max(...matrix.map((r) => r.length));
      if (!colCount) return '';
      const pad = (r) => [...r, ...Array(Math.max(0, colCount - r.length)).fill('')];
      const header = pad(matrix[0]);
      const sep = Array(colCount).fill('---');
      const body = matrix.slice(1).map(pad);
      const mdRows = [
        `| ${header.join(' | ')} |`,
        `| ${sep.join(' | ')} |`,
        ...body.map((r) => `| ${r.join(' | ')} |`)
      ];
      return `\n${mdRows.join('\n')}\n\n`;
    }

    return inner();
  }

  function sanitizePrintHtml(node) {
    const clean = cloneCleanNode(node);
    // Strip inline styles/classes that force dark-mode white text on white PDF pages
    clean.querySelectorAll('*').forEach((el) => {
      const tag = el.tagName.toLowerCase();
      const href = tag === 'a' ? el.getAttribute('href') : null;
      for (const attr of Array.from(el.attributes)) {
        el.removeAttribute(attr.name);
      }
      if (href && !href.startsWith('javascript:')) {
        el.setAttribute('href', href);
        el.setAttribute('target', '_blank');
      }
    });
    return clean.innerHTML.trim();
  }

  function makeMessage(id, role, node) {
    const clean = cloneCleanNode(node);
    const markdown = nodeToMarkdown(clean)
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    const text = (clean.innerText || clean.textContent || '').trim();
    const html = sanitizePrintHtml(node) || `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>`;
    if (!markdown && !text) return null;
    return {
      id,
      role,
      markdown: markdown || text,
      text: text || markdown,
      html
    };
  }

  function extractByPlatform(platform) {
    const messages = [];

    if (platform === 'ChatGPT') {
      const nodes = document.querySelectorAll('[data-message-author-role]');
      if (nodes.length > 0) {
        nodes.forEach((el, idx) => {
          const r = el.getAttribute('data-message-author-role');
          const role = r === 'user' ? 'user' : 'assistant';
          const content = el.querySelector('.markdown, .whitespace-pre-wrap') || el;
          const m = makeMessage(idx, role, content);
          if (m) messages.push(m);
        });
        return messages;
      }
      const turns = document.querySelectorAll('article[data-testid^="conversation-turn"]');
      turns.forEach((el, idx) => {
        const m = makeMessage(idx, idx % 2 === 0 ? 'user' : 'assistant', el);
        if (m) messages.push(m);
      });
      return messages;
    }

    if (platform === 'Claude') {
      const turns = document.querySelectorAll('[data-testid="user-message"], .font-claude-message, [data-testid="assistant-message"]');
      if (turns.length > 0) {
        turns.forEach((el, idx) => {
          const isUser = el.getAttribute('data-testid') === 'user-message';
          const m = makeMessage(idx, isUser ? 'user' : 'assistant', el);
          if (m) messages.push(m);
        });
        return messages;
      }
    }

    if (platform === 'Gemini') {
      const turns = document.querySelectorAll('user-query, model-response, .query-content, .response-content');
      if (turns.length > 0) {
        turns.forEach((el, idx) => {
          const tag = el.tagName.toLowerCase();
          const isUser = tag === 'user-query' || el.classList.contains('query-content');
          const content = el.querySelector('.markdown, .query-text, message-content') || el;
          const m = makeMessage(idx, isUser ? 'user' : 'assistant', content);
          if (m) messages.push(m);
        });
        return messages;
      }
    }

    if (platform === 'DeepSeek') {
      const turns = document.querySelectorAll('.ds-markdown, [class*="fbb737a4"], [class*="message"]');
      if (turns.length > 0) {
        turns.forEach((el, idx) => {
          const isAssistant = el.classList.contains('ds-markdown');
          const m = makeMessage(idx, isAssistant ? 'assistant' : 'user', el);
          if (m) messages.push(m);
        });
        return messages;
      }
    }

    if (platform === 'Perplexity') {
      const blocks = document.querySelectorAll('h1, .prose');
      if (blocks.length > 0) {
        blocks.forEach((el, idx) => {
          const isUser = el.tagName.toLowerCase() === 'h1';
          const m = makeMessage(idx, isUser ? 'user' : 'assistant', el);
          if (m) messages.push(m);
        });
        return messages;
      }
    }

    return messages;
  }

  const platform = detectPlatform();
  let messages = extractByPlatform(platform);

  // Universal fallback: user selection or main article content
  if (messages.length === 0) {
    const sel = window.getSelection()?.toString()?.trim();
    if (sel && sel.length > 20) {
      messages = [
        {
          id: 0,
          role: 'assistant',
          markdown: sel,
          text: sel,
          html: `<p>${escapeHtml(sel).replace(/\n/g, '<br>')}</p>`
        }
      ];
    } else {
      const mainEl = document.querySelector('main, article, [role="main"]') || document.body;
      const m = makeMessage(0, 'assistant', mainEl);
      if (m) messages = [m];
    }
  }

  return {
    platform,
    title: (document.title || `${platform} Conversation`).replace(/\s*[-|]\s*(ChatGPT|Claude|Gemini|DeepSeek|Perplexity).*$/i, '').trim() || `${platform} Conversation`,
    url: location.href,
    extractedAt: new Date().toISOString(),
    messages
  };
})();
