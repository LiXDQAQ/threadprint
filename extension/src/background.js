// ThreadPrint Background Service Worker (Manifest V3)

function detectPlatformFromUrl(url = '') {
  const u = url.toLowerCase();
  if (u.includes('chatgpt.com') || u.includes('chat.openai.com')) return 'ChatGPT';
  if (u.includes('claude.ai')) return 'Claude';
  if (u.includes('gemini.google.com')) return 'Gemini';
  if (u.includes('deepseek.com')) return 'DeepSeek';
  if (u.includes('perplexity.ai')) return 'Perplexity';
  return 'Web Page';
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GET_TAB_INFO') {
    (async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.id) throw new Error('No active tab');
        const restricted = Boolean(tab.url?.startsWith('chrome://') || tab.url?.startsWith('chrome-extension://'));
        sendResponse({
          ok: true,
          restricted,
          platform: detectPlatformFromUrl(tab.url || ''),
          title: tab.title || ''
        });
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  }

  if (message.type === 'EXTRACT_THREAD') {
    (async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.id) throw new Error('No active tab found.');
        if (tab.url?.startsWith('chrome://') || tab.url?.startsWith('chrome-extension://')) {
          throw new Error('Open a ChatGPT, Claude, Gemini, DeepSeek, or Perplexity conversation first.');
        }

        const results = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['src/extractor.js']
        });

        const thread = results?.[0]?.result;
        if (!thread || !thread.messages?.length) {
          throw new Error('No conversation messages detected on this page.');
        }

        await chrome.storage.local.set({ latestThread: thread });

        if (message.openStudio !== false) {
          await chrome.tabs.create({ url: chrome.runtime.getURL('src/studio.html') });
        }

        sendResponse({ ok: true, thread });
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  }
});
