import { CONFIG } from './config.js';
import { getLicenseState, activateLicense, deactivateLicense } from './license.js';
import { toMarkdown, toPlainText, toJson, toPrintHtml, toWordDocHtml, sanitizeSlug } from './formatters.js';

const platformBadge = document.getElementById('platformBadge');
const planPill = document.getElementById('planPill');
const docTitleInput = document.getElementById('docTitleInput');
const optMeta = document.getElementById('optMeta');
const optAiOnly = document.getElementById('optAiOnly');
const optFrontmatter = document.getElementById('optFrontmatter');
const messageList = document.getElementById('messageList');
const selectedCount = document.getElementById('selectedCount');
const totalCount = document.getElementById('totalCount');
const previewFrame = document.getElementById('previewFrame');
const emptyState = document.getElementById('emptyState');
const upsellCard = document.getElementById('upsellCard');
const sidebarBuyLink = document.getElementById('sidebarBuyLink');
const sidebarActivateBtn = document.getElementById('sidebarActivateBtn');
const toast = document.getElementById('toast');

// Modal
const licenseModal = document.getElementById('licenseModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const licenseActiveView = document.getElementById('licenseActiveView');
const licenseFormView = document.getElementById('licenseFormView');
const activeKey = document.getElementById('activeKey');
const deactivateBtn = document.getElementById('deactivateBtn');
const licenseKeyInput = document.getElementById('licenseKeyInput');
const licenseError = document.getElementById('licenseError');
const activateSubmitBtn = document.getElementById('activateSubmitBtn');
const modalBuyLink = document.getElementById('modalBuyLink');
const demoHint = document.getElementById('demoHint');

sidebarBuyLink.href = CONFIG.CHECKOUT_URL;
modalBuyLink.href = CONFIG.CHECKOUT_URL;
if (CONFIG.ALLOW_DEMO_KEY) {
  demoHint.textContent = `Local test key: ${CONFIG.DEMO_KEY}`;
}

let thread = null;
let licenseState = { isPro: false };
let selectedIds = new Set();
let activeTheme = 'technical';

let toastTimer = null;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 2400);
}

function currentOptions() {
  return {
    title: docTitleInput.value || thread?.title || 'AI Conversation',
    theme: activeTheme,
    includeMetadata: optMeta.checked,
    hideUserPrompts: optAiOnly.checked,
    frontmatter: optFrontmatter.checked,
    selectedIds: Array.from(selectedIds)
  };
}

function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function updatePreview() {
  if (!thread) return;
  selectedCount.textContent = selectedIds.size;
  totalCount.textContent = thread.messages.length;
  previewFrame.srcdoc = toPrintHtml(thread, currentOptions());
}

function renderMessageList() {
  if (!thread) return;
  messageList.innerHTML = thread.messages
    .map((m, idx) => {
      const id = m.id ?? idx;
      const checked = selectedIds.has(id) ? 'checked' : '';
      const roleClass = m.role === 'user' ? 'user' : 'assistant';
      const roleName = m.role === 'user' ? 'You' : thread.platform;
      const snippet = (m.text || m.markdown || '').slice(0, 120).replace(/</g, '&lt;');
      return `
        <label class="msg-item">
          <input type="checkbox" data-msg-id="${id}" ${checked} />
          <div>
            <span class="msg-role ${roleClass}">${roleName}</span>
            <div class="msg-snippet">${snippet}</div>
          </div>
        </label>`;
    })
    .join('');

  messageList.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = Number(cb.dataset.msgId);
      if (cb.checked) selectedIds.add(id);
      else selectedIds.delete(id);
      updatePreview();
    });
  });
}

function applyLicenseUI() {
  if (licenseState.isPro) {
    planPill.textContent = 'PRO';
    planPill.className = 'plan-pill pro';
    document.body.classList.add('pro-unlocked');
    upsellCard.classList.add('hidden');
  } else {
    planPill.textContent = 'FREE';
    planPill.className = 'plan-pill free';
    document.body.classList.remove('pro-unlocked');
    upsellCard.classList.remove('hidden');
  }
}

function openLicenseModal() {
  licenseError.classList.add('hidden');
  if (licenseState.isPro) {
    licenseActiveView.classList.remove('hidden');
    licenseFormView.classList.add('hidden');
    activeKey.textContent = licenseState.licenseKey || '';
  } else {
    licenseActiveView.classList.add('hidden');
    licenseFormView.classList.remove('hidden');
  }
  licenseModal.classList.remove('hidden');
}

function requirePro() {
  if (licenseState.isPro) return true;
  openLicenseModal();
  return false;
}

// Controls bindings
docTitleInput.addEventListener('input', updatePreview);
optMeta.addEventListener('change', updatePreview);
optAiOnly.addEventListener('change', () => {
  if (optAiOnly.checked && !requirePro()) {
    optAiOnly.checked = false;
    return;
  }
  updatePreview();
});
optFrontmatter.addEventListener('change', () => {
  if (optFrontmatter.checked && !requirePro()) {
    optFrontmatter.checked = false;
  }
});

document.querySelectorAll('.theme-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const t = btn.dataset.theme;
    document.querySelectorAll('.theme-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeTheme = t;
    updatePreview();
  });
});

document.getElementById('selAllBtn').addEventListener('click', () => {
  if (!thread) return;
  selectedIds = new Set(thread.messages.map((m, i) => m.id ?? i));
  renderMessageList();
  updatePreview();
});

document.getElementById('selAiBtn').addEventListener('click', () => {
  if (!thread) return;
  selectedIds = new Set(
    thread.messages
      .map((m, i) => ({ role: m.role, id: m.id ?? i }))
      .filter((item) => item.role !== 'user')
      .map((item) => item.id)
  );
  renderMessageList();
  updatePreview();
});

document.getElementById('selNoneBtn').addEventListener('click', () => {
  selectedIds = new Set();
  renderMessageList();
  updatePreview();
});

// Free exports
document.getElementById('copyMdBtn').addEventListener('click', async () => {
  if (!thread) return;
  await navigator.clipboard.writeText(toMarkdown(thread, currentOptions()));
  showToast('Copied Markdown to clipboard');
});

document.getElementById('dlMdBtn').addEventListener('click', () => {
  if (!thread) return;
  const slug = sanitizeSlug(docTitleInput.value || thread.title);
  downloadFile(toMarkdown(thread, currentOptions()), `${slug}.md`, 'text/markdown;charset=utf-8');
  showToast(`Downloaded ${slug}.md`);
});

document.getElementById('dlTxtBtn').addEventListener('click', () => {
  if (!thread) return;
  const slug = sanitizeSlug(docTitleInput.value || thread.title);
  downloadFile(toPlainText(thread, currentOptions()), `${slug}.txt`, 'text/plain;charset=utf-8');
  showToast(`Downloaded ${slug}.txt`);
});

document.getElementById('dlJsonBtn').addEventListener('click', () => {
  if (!thread) return;
  const slug = sanitizeSlug(docTitleInput.value || thread.title);
  downloadFile(toJson(thread, currentOptions()), `${slug}.json`, 'application/json;charset=utf-8');
  showToast(`Downloaded ${slug}.json`);
});

// Pro exports
document.getElementById('printPdfBtn').addEventListener('click', () => {
  if (!thread || !requirePro()) return;
  previewFrame.contentWindow?.focus();
  previewFrame.contentWindow?.print();
});

document.getElementById('dlDocBtn').addEventListener('click', () => {
  if (!thread || !requirePro()) return;
  const slug = sanitizeSlug(docTitleInput.value || thread.title);
  downloadFile(toWordDocHtml(thread, currentOptions()), `${slug}.doc`, 'application/msword;charset=utf-8');
  showToast(`Downloaded ${slug}.doc (Word & Google Docs ready)`);
});

document.getElementById('dlHtmlBtn').addEventListener('click', () => {
  if (!thread || !requirePro()) return;
  const slug = sanitizeSlug(docTitleInput.value || thread.title);
  downloadFile(toPrintHtml(thread, currentOptions()), `${slug}.html`, 'text/html;charset=utf-8');
  showToast(`Downloaded standalone ${slug}.html`);
});

document.getElementById('copyRichBtn').addEventListener('click', async () => {
  if (!thread || !requirePro()) return;
  try {
    const html = toPrintHtml(thread, currentOptions());
    const text = toPlainText(thread, currentOptions());
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([text], { type: 'text/plain' })
      })
    ]);
    showToast('Copied Rich Text (paste into Google Docs, Word, or Notion)');
  } catch (err) {
    showToast(`Rich copy failed: ${err.message}`);
  }
});

// License Modal events
planPill.addEventListener('click', openLicenseModal);
sidebarActivateBtn.addEventListener('click', openLicenseModal);
closeModalBtn.addEventListener('click', () => licenseModal.classList.add('hidden'));

activateSubmitBtn.addEventListener('click', async () => {
  activateSubmitBtn.disabled = true;
  activateSubmitBtn.textContent = 'Verifying...';
  licenseError.classList.add('hidden');
  const res = await activateLicense(licenseKeyInput.value);
  activateSubmitBtn.disabled = false;
  activateSubmitBtn.textContent = 'Activate';
  if (res.ok) {
    licenseState = res.state;
    applyLicenseUI();
    licenseModal.classList.add('hidden');
    showToast('ThreadPrint Pro activated!');
  } else {
    licenseError.textContent = res.error;
    licenseError.classList.remove('hidden');
  }
});

deactivateBtn.addEventListener('click', async () => {
  await deactivateLicense();
  licenseState = { isPro: false };
  applyLicenseUI();
  licenseModal.classList.add('hidden');
  showToast('License deactivated on this browser.');
});

async function init() {
  licenseState = await getLicenseState();
  applyLicenseUI();

  const params = new URLSearchParams(location.search);
  if (params.get('modal') === 'license') openLicenseModal();

  const data = await chrome.storage.local.get('latestThread');
  thread = data.latestThread || null;

  if (!thread || !thread.messages?.length) {
    emptyState.classList.remove('hidden');
    previewFrame.classList.add('hidden');
    return;
  }

  platformBadge.textContent = thread.platform || 'AI Chat';
  docTitleInput.value = thread.title || 'AI Conversation';
  selectedIds = new Set(thread.messages.map((m, i) => m.id ?? i));
  renderMessageList();
  updatePreview();
}

init();
