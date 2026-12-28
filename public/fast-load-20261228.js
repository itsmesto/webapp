// Logos and signatures are large and hardly ever change, yet they came down with every load of the workspace.
// The browser now keeps them, tells the server which ones it has, and puts them back before the app sees the data.
(() => {
  if (!window.caches || !window.crypto?.subtle || window.INVOICEY_API_BASE_URL) return;
  const NAME = 'invoicey-images-1', IMAGE = /"(data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]{4000,})"/g, REF = /"invoicey-image:([0-9a-f]{64})"/g;
  const original = window.fetch.bind(window), address = hash => location.origin + '/kept-image/' + hash;
  const sha = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
  let kept = new Map();
  const ready = (async () => {
    const box = await caches.open(NAME);
    for (const key of await box.keys()) kept.set(key.url.split('/').pop(), await (await box.match(key)).text());
  })().catch(() => { kept = new Map(); });
  async function remember(text) {
    const now = new Map();
    for (const [, image] of text.matchAll(IMAGE)) now.set(await sha(image), image);
    const old = kept; kept = now;
    const box = await caches.open(NAME);
    for (const [hash, image] of now) if (!old.has(hash)) await box.put(address(hash), new Response(image));
    for (const hash of old.keys()) if (!now.has(hash)) await box.delete(address(hash));
  }
  // Nothing of the business stays in the browser after signing out.
  const forget = () => { kept = new Map(); return caches.delete(NAME).catch(() => {}); };
  window.fetch = async function (input, options = {}) {
    const method = (options.method || 'GET').toUpperCase(), url = typeof input === 'string' ? new URL(input, location.href) : null;
    if (url?.origin !== location.origin) return original(input, options);
    if (url.pathname === '/api/auth/logout') { await forget(); return original(input, options); }
    if (url.pathname !== '/api/bootstrap' || method !== 'GET') return original(input, options);
    await ready;
    const have = new Map(kept), ask = extra => original(input, { ...options, headers: { ...Object.fromEntries(new Headers(options.headers)), ...extra } });
    let answer = await ask(have.size ? { 'x-invoicey-have': [...have.keys()].slice(0, 40).join(',') } : {});
    if (!answer.ok) return answer;
    let text = await answer.text(), missing = false;
    if (answer.headers.get('x-invoicey-kept')) {
      text = text.replace(REF, (whole, hash) => have.has(hash) ? '"' + have.get(hash) + '"' : (missing = true, whole));
      if (missing) { answer = await original(input, options); if (!answer.ok) return answer; text = await answer.text(); }
    }
    remember(text).catch(() => {});
    return new Response(text, { status: answer.status, headers: { 'content-type': answer.headers.get('content-type') || 'application/json' } });
  };
})();
