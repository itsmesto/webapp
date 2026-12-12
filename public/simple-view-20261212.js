/* Simple view: one switch in the top bar for anyone who finds the full menu too busy.
   Bigger icons and text, only the everyday pages, and a plain picture of how the work flows.
   It is a personal choice saved on this device; it never changes company data or other users. */
(() => {
  'use strict';
  const KEY = 'invoicey.simple.view';
  const LANG_KEY = 'invoicey.language.preview';
  const si = () => { try { return localStorage.getItem(LANG_KEY) === 'si'; } catch (_) { return false; } };
  const T = {
    on: ['Simple view', 'සරල දසුන'], off: ['Full view', 'සම්පූර්ණ දසුන'],
    tipOn: ['Show only the everyday pages with bigger icons', 'එදිනෙදා පිටු පමණක් විශාල අයිකන සමඟ පෙන්වන්න'],
    tipOff: ['Show every page again', 'සියලු පිටු නැවත පෙන්වන්න'],
    title: ['How it all connects', 'සියල්ල සම්බන්ධ වන ආකාරය'],
    sub: ['Each step fills in the next one for you — you never type the same thing twice.', 'සෑම පියවරක්ම ඊළඟ පියවර ඔබ වෙනුවෙන් පුරවයි — එකම දේ දෙවරක් ටයිප් කිරීමට අවශ්‍ය නැත.'],
    s1: ['Quotation', 'මිල ගණන'], d1: ['Send a price', 'මිලක් යවන්න'],
    s2: ['Invoice', 'ඉන්වොයිසිය'], d2: ['One tap from the quote', 'මිල ගණනෙන් එක් ස්පර්ශයක්'],
    s3: ['Payment', 'ගෙවීම'], d3: ['Marks the invoice paid', 'ඉන්වොයිසිය ගෙවූ ලෙස සලකුණු කරයි'],
    s4: ['Stock', 'තොගය'], d4: ['Goes down by itself', 'ස්වයංක්‍රීයව අඩු වේ'],
    s5: ['Reports', 'වාර්තා'], d5: ['Profit is worked out', 'ලාභය ගණනය වේ'],
    big: ['What would you like to do?', 'ඔබට කුමක් කිරීමට අවශ්‍යද?']
  };
  const t = k => T[k][si() ? 1 : 0];
  const STEPS = [['📝', 's1', 'd1', 'quotations'], ['🧾', 's2', 'd2', 'invoices'], ['💰', 's3', 'd3', 'payments'], ['📦', 's4', 'd4', 'inventory'], ['📊', 's5', 'd5', 'reports']];
  const ACTIONS = [['🧾', ['New invoice', 'නව ඉන්වොයිසිය'], 'invoices'], ['📝', ['New quotation', 'නව මිල ගණන'], 'quotations'], ['💰', ['Receive payment', 'ගෙවීම ලබාගන්න'], 'payments'], ['👥', ['Customers', 'පාරිභෝගිකයින්'], 'customers'], ['📦', ['Stock', 'තොගය'], 'inventory'], ['📊', ['Reports', 'වාර්තා'], 'reports']];
  const esc = v => String(v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  let on = false; try { on = localStorage.getItem(KEY) === '1'; } catch (_) {}

  const signedIn = () => document.getElementById('accessRoot')?.hidden === true && !document.body.classList.contains('access-locked');
  const allowed = () => signedIn() && !document.body.classList.contains('is-platform-admin') && (document.body.dataset.interface || 'full') === 'full';

  function button() {
    const bar = document.querySelector('.topbar-actions');
    let b = document.getElementById('simpleViewToggle');
    if (!allowed()) { b?.remove(); return; }
    if (!bar) return;
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'simpleViewToggle'; b.className = 'sv-toggle';
      b.addEventListener('click', () => { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (_) {} apply(); });
      bar.insertBefore(b, bar.firstChild);
    }
    const label = on ? t('off') : t('on');
    if (b.dataset.label !== label + si()) {
      b.dataset.label = label + si();
      b.innerHTML = '<span aria-hidden="true">' + (on ? '☰' : '◉') + '</span><span>' + esc(label) + '</span>';
      b.title = on ? t('tipOff') : t('tipOn');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  function panel() {
    const root = document.getElementById('pageContent');
    const old = root && root.querySelector('.sv-home');
    const view = (location.hash || '#dashboard').slice(1).split('?')[0] || 'dashboard';
    const want = on && allowed() && view === 'dashboard' && root && root.querySelector('.page-heading,.dashboard-grid,.stat-grid,.metric-grid,.hero,.quick-actions');
    if (!want) { old?.remove(); return; }
    const sig = String(si());
    if (old && old.dataset.sig === sig) return;
    old?.remove();
    const el = document.createElement('section'); el.className = 'sv-home'; el.dataset.sig = sig;
    el.innerHTML = '<h2>' + esc(t('big')) + '</h2><div class="sv-actions">' + ACTIONS.map(a => '<a href="#' + a[2] + '"><span class="sv-emoji" aria-hidden="true">' + a[0] + '</span><span>' + esc(a[1][si() ? 1 : 0]) + '</span></a>').join('') + '</div>'
      + '<h2>' + esc(t('title')) + '</h2><p class="sv-sub">' + esc(t('sub')) + '</p><ol class="sv-flow">' + STEPS.map(s => '<li><a href="#' + s[3] + '"><span class="sv-emoji" aria-hidden="true">' + s[0] + '</span><b>' + esc(t(s[1])) + '</b><small>' + esc(t(s[2])) + '</small></a></li>').join('') + '</ol>';
    root.insertBefore(el, root.firstChild);
  }
  function apply() {
    const active = on && allowed();
    document.body.classList.toggle('simple-view', active);
    button(); panel();
  }
  setInterval(apply, 1200);
  addEventListener('hashchange', () => setTimeout(apply, 150));
  addEventListener('storage', e => { if (e.key === LANG_KEY || e.key === KEY) { try { on = localStorage.getItem(KEY) === '1'; } catch (_) {} apply(); } });
  apply();
})();
