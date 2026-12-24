import { CONFIG } from './config.js';

const STORAGE_KEY = 'threadprintLicense';

export async function getLicenseState() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  const lic = data[STORAGE_KEY];
  if (!lic || !lic.isPro) {
    return { isPro: false, licenseKey: null, instanceId: null, isDemo: false };
  }
  return lic;
}

export async function activateLicense(rawKey) {
  const key = String(rawKey || '').trim();
  if (!key) {
    return { ok: false, error: 'Please enter a license key.' };
  }

  if (CONFIG.ALLOW_DEMO_KEY && key.toUpperCase() === CONFIG.DEMO_KEY) {
    const state = {
      isPro: true,
      isDemo: true,
      licenseKey: key.toUpperCase(),
      instanceId: 'demo-local',
      activatedAt: new Date().toISOString()
    };
    await chrome.storage.local.set({ [STORAGE_KEY]: state });
    return { ok: true, state };
  }

  if (!CONFIG.LICENSE_PROXY_URL) {
    return {
      ok: false,
      error: 'License server not configured yet. Use the Early Bird link or local demo key.'
    };
  }

  try {
    const res = await fetch(`${CONFIG.LICENSE_PROXY_URL.replace(/\/$/, '')}/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key,
        instance_name: `ThreadPrint-Chrome-${navigator.platform || 'Web'}`
      })
    });

    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Invalid or maxed-out license key.' };
    }

    const state = {
      isPro: true,
      isDemo: false,
      licenseKey: key,
      instanceId: data.instance_id || null,
      activatedAt: new Date().toISOString()
    };
    await chrome.storage.local.set({ [STORAGE_KEY]: state });
    return { ok: true, state };
  } catch (err) {
    return { ok: false, error: `Network error verifying license: ${err.message}` };
  }
}

export async function deactivateLicense() {
  await chrome.storage.local.remove(STORAGE_KEY);
  return { ok: true };
}
