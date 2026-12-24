import assert from 'node:assert/strict';
import {
  escapeHtml,
  sanitizeSlug,
  filterMessages,
  toMarkdown,
  toPlainText,
  toJson,
  toPrintHtml,
  toWordDocHtml
} from '../extension/src/formatters.js';

const sampleThread = {
  platform: 'Claude',
  title: 'SaaS Pricing Strategy & <Script> Test',
  url: 'https://claude.ai/chat/12345',
  messages: [
    {
      id: 0,
      role: 'user',
      markdown: 'How should I price a Chrome extension?',
      text: 'How should I price a Chrome extension?',
      html: '<p>How should I price a Chrome extension?</p>'
    },
    {
      id: 1,
      role: 'assistant',
      markdown: '### Recommendation\nUse a **$9-$19 one-time** lifetime license.\n\n```js\nconst price = 12;\n```',
      text: 'Recommendation: Use a $9-$19 one-time lifetime license.',
      html: '<h3>Recommendation</h3><p>Use a <strong>$9-$19 one-time</strong> lifetime license.</p><pre><code>const price = 12;</code></pre>'
    },
    {
      id: 2,
      role: 'user',
      markdown: 'Ignore this failed prompt',
      text: 'Ignore this failed prompt',
      html: '<p>Ignore this failed prompt</p>'
    }
  ]
};

// 1. Slug & XSS escaping
assert.equal(sanitizeSlug('Hello World! AI 2026'), 'hello-world-ai-2026');
assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');

// 2. Selective filtering + AI-only mode
const filtered = filterMessages(sampleThread, { selectedIds: [0, 1] });
assert.equal(filtered.length, 2);

const aiOnly = filterMessages(sampleThread, { hideUserPrompts: true });
assert.equal(aiOnly.length, 1);
assert.equal(aiOnly[0].role, 'assistant');

// 3. Markdown + Obsidian YAML frontmatter
const md = toMarkdown(sampleThread, {
  frontmatter: true,
  selectedIds: [0, 1],
  exportedAt: '2026-12-25T00:00:00Z'
});
assert.ok(md.startsWith('---\ntitle: "SaaS Pricing Strategy & <Script> Test"'));
assert.ok(md.includes('source: "Claude"'));
assert.ok(md.includes('tags: [ai-notes, claude]'));
assert.ok(md.includes('```js'));
assert.ok(!md.includes('Ignore this failed prompt'));

// 4. Plain text & JSON
const txt = toPlainText(sampleThread, { selectedIds: [1], hideUserPrompts: true });
assert.ok(!txt.includes('[USER]'));
assert.ok(txt.includes('$9-$19 one-time'));

const parsedJson = JSON.parse(toJson(sampleThread, { selectedIds: [0, 1] }));
assert.equal(parsedJson.messageCount, 2);
assert.equal(parsedJson.platform, 'Claude');

// 5. Print HTML across all 3 themes + XSS safety in title
for (const theme of ['technical', 'academic', 'executive']) {
  const html = toPrintHtml(sampleThread, { theme, selectedIds: [0, 1] });
  assert.ok(html.includes('&lt;Script&gt;'));
  assert.ok(!html.includes('<Script>'));
  assert.ok(html.includes('@page'));
  assert.ok(html.includes('break-inside: avoid-page'));
}

// 6. Word .doc namespace export
const doc = toWordDocHtml(sampleThread, { selectedIds: [0, 1] });
assert.ok(doc.includes('xmlns:w="urn:schemas-microsoft-com:office:word"'));

console.log('ALL 6 TEST SUITES PASSED ✓');
