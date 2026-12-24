// Free Cloudflare Worker proxy for Creem.io License Key activation & validation.
// Keeps your CREEM_API_KEY 100% secret on the server while your Chrome extension stays $0/mo serverless.
// Deploy: `npx wrangler secret put CREEM_API_KEY` then `npx wrangler deploy`

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== 'POST') {
      return json({ ok: false, error: 'Method not allowed' }, 405);
    }

    const url = new URL(request.url);
    const apiBase = env.CREEM_TEST_MODE === 'true' ? 'https://test-api.creem.io/v1' : 'https://api.creem.io/v1';

    let payload;
    try {
      payload = await request.json();
    } catch {
      return json({ ok: false, error: 'Invalid JSON body' }, 400);
    }

    const key = String(payload.key || '').trim();
    if (!key) return json({ ok: false, error: 'Missing license key' }, 400);

    if (url.pathname === '/activate') {
      const creemRes = await fetch(`${apiBase}/licenses/activate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.CREEM_API_KEY
        },
        body: JSON.stringify({
          key,
          instance_name: String(payload.instance_name || 'Chrome-Extension').slice(0, 64)
        })
      });
      const data = await creemRes.json().catch(() => ({}));
      if (!creemRes.ok) {
        return json({ ok: false, error: data.message || 'License activation failed' }, creemRes.status);
      }
      return json({
        ok: true,
        status: data.status || 'active',
        instance_id: data.instance?.id || data.id || null
      });
    }

    if (url.pathname === '/validate') {
      const creemRes = await fetch(`${apiBase}/licenses/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.CREEM_API_KEY
        },
        body: JSON.stringify({
          key,
          instance_id: payload.instance_id
        })
      });
      const data = await creemRes.json().catch(() => ({}));
      return json({ ok: creemRes.ok && data.status === 'active', status: data.status || 'invalid' });
    }

    return json({ ok: false, error: 'Not found' }, 404);
  }
};
