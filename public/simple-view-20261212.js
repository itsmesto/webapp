/* Simple view: one switch in the top bar for anyone who finds the full menu too busy.
   Bigger icons and text, only the everyday pages, and a plain picture of how the work flows.
   It is a personal choice saved on this device; it never changes company data or other users. */
(() => {
  'use strict';
  const KEY = 'invoicey.simple.view';
  const LANG_KEY = 'invoicey.language.preview';
  const si = () => { try { return localStorage.getItem(LANG_KEY) === 'si'; } catch (_) { return false; } };
  const T = {
    on: ['Simple view', 'Simple view'], off: ['Full view', 'Full view'],
    tipOn: ['Show only the everyday pages with bigger icons', 'හැමදාම ඕන pages විතරක් ලොකු icons එක්ක පෙන්නන්න'],
    tipOff: ['Show every page again', 'ආයෙත් ඔක්කොම pages පෙන්නන්න'],
    title: ['How it all connects', 'වැඩේ යන විදිහ'],
    sub: ['Each step fills in the next one for you — you never type the same thing twice.', 'එක step එකකින් ඊළඟ එක auto පිරෙනවා. එකම දේ දෙපාරක් type කරන්න ඕන නෑ.'],
    s1: ['Quotation', 'Quotation'], d1: ['Send a price', 'Price එකක් යවන්න'],
    s2: ['Invoice', 'Invoice'], d2: ['One tap from the quote', 'Quotation එකෙන් එක click එකයි'],
    s3: ['Payment', 'Payment'], d3: ['Marks the invoice paid', 'Invoice එක Paid වෙනවා'],
    s4: ['Stock', 'Stock'], d4: ['Goes down by itself', 'Auto අඩු වෙනවා'],
    s5: ['Reports', 'Reports'], d5: ['Profit is worked out', 'Profit එක හැදෙනවා'],
    big: ['What would you like to do?', 'ඔයාට මොකක්ද කරන්න ඕන?']
  };
  const t = k => T[k][si() ? 1 : 0];
  const STEPS = [['📝', 's1', 'd1', 'quotations'], ['🧾', 's2', 'd2', 'invoices'], ['💰', 's3', 'd3', 'payments'], ['📦', 's4', 'd4', 'inventory'], ['📊', 's5', 'd5', 'reports']];
  const ACTIONS = [['🧾', ['New invoice', 'අලුත් Invoice'], 'invoices'], ['📝', ['New quotation', 'අලුත් Quotation'], 'quotations'], ['💰', ['Receive payment', 'Payment ගන්න'], 'payments'], ['👥', ['Customers', 'Customers'], 'customers'], ['📦', ['Stock', 'Stock'], 'inventory'], ['📊', ['Reports', 'Reports'], 'reports']];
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
