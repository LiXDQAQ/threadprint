import { CONFIG } from './config.js';
import { getLicenseState } from './license.js';
import { toMarkdown } from './formatters.js';

const openStudioBtn = document.getElementById('openStudioBtn');
const quickCopyMdBtn = document.getElementById('quickCopyMdBtn');
const platformTag = document.getElementById('platformTag');
const planBadge = document.getElementById('planBadge');
const statusMsg = document.getElementById('statusMsg');
const openLicenseBtn = document.getElementById('openLicenseBtn');
const upgradeLink = document.getElementById('upgradeLink');

upgradeLink.href = CONFIG.CHECKOUT_URL;

function showStatus(text, isOk = false) {
  statusMsg.textContent = text;
  statusMsg.classList.remove('hidden', 'ok');
  if (isOk) statusMsg.classList.add('ok');
}

async function init() {
  const lic = await getLicenseState();
  if (lic.isPro) {
    planBadge.textContent = 'PRO';
    planBadge.className = 'badge pro';
    openLicenseBtn.textContent = '✓ Pro Active';
    upgradeLink.style.display = 'none';
  }

  chrome.runtime.sendMessage({ type: 'GET_TAB_INFO' }, (res) => {
    if (!res?.ok) return;
    if (res.restricted) {
      platformTag.textContent = 'Open an AI chat tab';
      openStudioBtn.disabled = true;
      quickCopyMdBtn.disabled = true;
      return;
    }
    platformTag.textContent = `${res.platform} Detected`;
  });
}

openStudioBtn.addEventListener('click', () => {
  openStudioBtn.disabled = true;
  chrome.runtime.sendMessage({ type: 'EXTRACT_THREAD', openStudio: true }, (res) => {
    if (res?.ok) {
      window.close();
    } else {
      openStudioBtn.disabled = false;
      showStatus(res?.error || 'Could not extract conversation.');
    }
  });
});

quickCopyMdBtn.addEventListener('click', () => {
  quickCopyMdBtn.disabled = true;
  chrome.runtime.sendMessage({ type: 'EXTRACT_THREAD', openStudio: false }, async (res) => {
    quickCopyMdBtn.disabled = false;
    if (!res?.ok) {
      showStatus(res?.error || 'Could not extract conversation.');
      return;
    }
    const md = toMarkdown(res.thread, { includeMetadata: true });
    await navigator.clipboard.writeText(md);
    showStatus(`✓ Copied ${res.thread.messages.length} messages as Markdown!`, true);
  });
});

openLicenseBtn.addEventListener('click', async () => {
  await chrome.tabs.create({ url: chrome.runtime.getURL('src/studio.html?modal=license') });
  window.close();
});

init();
