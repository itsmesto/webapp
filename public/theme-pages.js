(() => {
  'use strict';

  const root = document.documentElement;
  const key = 'invoicey-theme';
  const readTheme = () => {
    try { return localStorage.getItem(key) === 'dark' ? 'dark' : 'light'; }
    catch (_) { return 'light'; }
  };
  const applyTheme = theme => {
    const dark = theme === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#111816' : '#f3f7f5';
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.textContent = dark ? '☀ Light mode' : '☾ Dark mode';
      button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      button.setAttribute('aria-pressed', String(dark));
    });
  };

  // Set the theme in the head so a saved dark page does not flash light.
  applyTheme(readTheme());
  document.addEventListener('DOMContentLoaded', () => applyTheme(readTheme()));
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-theme-toggle]')) return;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(key, next);
      localStorage.setItem('invoicey-theme-mode', next);
    } catch (_) {}
    applyTheme(next);
  });
  window.addEventListener('pageshow', () => applyTheme(readTheme()));
  window.addEventListener('storage', event => {
    if (event.key === key) applyTheme(readTheme());
  });
})();
