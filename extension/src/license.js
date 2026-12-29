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

  try {
    const res = await fetch(`${CONFIG.CREEM_CLIENT_API}/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key,
        instance_name: `ThreadPrint-Chrome-${navigator.platform || 'Web'}`
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || (data.status && data.status !== 'active')) {
      return {
        ok: false,
        error: data.message || data.error || 'Invalid or maxed-out license key.'
      };
    }

    const returnedProductId = data.product_id || data.product?.id || null;
    if (CONFIG.EXPECTED_PRODUCT_ID && returnedProductId && returnedProductId !== CONFIG.EXPECTED_PRODUCT_ID) {
      return { ok: false, error: 'This license key belongs to a different product.' };
    }

    const state = {
      isPro: true,
      isDemo: false,
      licenseKey: key,
      instanceId: data.instance?.id || data.instance_id || null,
      activatedAt: new Date().toISOString()
    };
    await chrome.storage.local.set({ [STORAGE_KEY]: state });
    return { ok: true, state };
  } catch (err) {
    return { ok: false, error: `Network error verifying license: ${err.message}` };
  }
}

export async function deactivateLicense() {
  const current = await getLicenseState();
  if (current.licenseKey && current.instanceId && !current.isDemo) {
    try {
      await fetch(`${CONFIG.CREEM_CLIENT_API}/deactivate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: current.licenseKey,
          instance_id: current.instanceId
        })
      });
    } catch {
      // Best-effort remote deactivation; always clear local state
    }
  }
  await chrome.storage.local.remove(STORAGE_KEY);
  return { ok: true };
}
