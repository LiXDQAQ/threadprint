// ThreadPrint Configuration
// Replace CHECKOUT_URL and LICENSE_PROXY_URL after setting up Creem.io + Cloudflare Worker.
export const CONFIG = {
  APP_NAME: 'ThreadPrint',
  VERSION: '1.0.0',
  PRICE_LABEL: '$12 Lifetime',
  EARLY_BIRD_LABEL: '$9 Early Bird',
  // Replace with your live Creem.io Checkout URL:
  CHECKOUT_URL: 'https://github.com/LiXDQAQ/threadprint/issues/new?title=Early+Bird+Pro+License+Request&body=Hi!+I+would+like+to+claim+the+%249+Early+Bird+Lifetime+Pro+license+for+ThreadPrint.',
  // Replace with your deployed Cloudflare Worker URL (see cloudflare-worker/worker.js):
  LICENSE_PROXY_URL: '',
  // Local demo key for immediate testing before Creem.io is connected:
  ALLOW_DEMO_KEY: true,
  DEMO_KEY: 'THREADPRINT-PRO-DEMO-2026'
};
