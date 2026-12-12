(() => {
  'use strict';
  const KEY = 'invoicey.language.preview';
  const root = document.documentElement;
  const pick = () => { try { const q = new URLSearchParams(location.search).get('lang'); if (q === 'si' || q === 'en') return q; const s = localStorage.getItem(KEY); if (s === 'si' || s === 'en') return s; } catch (_) {} return (navigator.language || '').toLowerCase().startsWith('si') ? 'si' : 'en'; };
  const apply = lang => { root.dataset.lang = lang; root.lang = lang; document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.go === lang)); };
  apply(pick());
  document.addEventListener('click', e => { const b = e.target.closest('.langs button'); if (!b) return; try { localStorage.setItem(KEY, b.dataset.go); } catch (_) {} apply(b.dataset.go); });
})();
