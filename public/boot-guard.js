/* Loaded first from <head>. Applies the saved theme before paint (the site's
   CSP blocks inline scripts) and replaces the startup spinner with a reload
   prompt if the workspace scripts never start, e.g. after a dropped download. */
(() => {
  'use strict';
  const root = document.documentElement;
  try { root.dataset.theme = localStorage.getItem('invoicey-theme') === 'dark' ? 'dark' : 'light'; }
  catch { root.dataset.theme = 'light'; }

  let scriptFailed = false;
  document.addEventListener('error', event => {
    if (event.target && event.target.tagName === 'SCRIPT') scriptFailed = true;
  }, true);

  const stillLoading = () => {
    const access = document.getElementById('accessRoot');
    const page = document.getElementById('pageContent');
    const accessWaiting = access && !access.hidden && /Opening the secure sign-in page/.test(access.textContent || '');
    const pageWaiting = page && page.querySelector('.loading-state') && !document.body.classList.contains('access-locked');
    return Boolean(accessWaiting || pageWaiting);
  };

  const showReload = () => {
    if (!stillLoading()) return;
    const box = document.createElement('section');
    box.className = 'access-card';
    box.setAttribute('role', 'alert');
    box.innerHTML = '<h1>itsme invoicey</h1><p><strong>The workspace did not finish loading.</strong></p>' +
      '<p>Check your internet connection, then reload. Your saved records are not affected.</p>' +
      '<button class="button primary" type="button" id="bootGuardReload">Reload</button>';
    const access = document.getElementById('accessRoot');
    const page = document.getElementById('pageContent');
    if (document.body.classList.contains('access-locked') && access) { access.hidden = false; access.replaceChildren(box); }
    else if (page) { page.replaceChildren(box); }
    document.getElementById('bootGuardReload')?.addEventListener('click', () => location.reload());
  };

  // Timers run even while a stalled script download blocks the parser.
  window.setTimeout(showReload, 30000);
  document.addEventListener('DOMContentLoaded', () => {
    if (scriptFailed) window.setTimeout(showReload, 4000);
  });
})();
