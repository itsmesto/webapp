(() => {
  'use strict';
  const KEY = 'invoicey.language.preview';
  const root = document.documentElement;
  // /si/<page> is the Sinhala address of a page: it always opens in Sinhala.
  const siPath = /^\/si\//.test(location.pathname);
  const counterpart = lang => {
    if (siPath && lang === 'en') return location.pathname.slice(3) + location.search + location.hash;
    const alt = !siPath && lang === 'si' && document.querySelector('link[rel="alternate"][hreflang="si"]');
    return alt ? new URL(alt.href).pathname + location.search + location.hash : '';
  };
  const pick = () => { if (siPath) return 'si'; try { const q = new URLSearchParams(location.search).get('lang'); if (q === 'si' || q === 'en') return q; const s = localStorage.getItem(KEY); if (s === 'si' || s === 'en') return s; } catch (_) {} return (navigator.language || '').toLowerCase().startsWith('si') ? 'si' : 'en'; };
  const apply = lang => { root.dataset.lang = lang; root.lang = lang; document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.go === lang)); };
  apply(pick());
  document.addEventListener('click', e => {
    const b = e.target.closest('.langs button'); if (!b) return;
    try { localStorage.setItem(KEY, b.dataset.go); } catch (_) {}
    const next = counterpart(b.dataset.go);
    if (next) { location.href = next; return; }
    apply(b.dataset.go);
  });
})();
