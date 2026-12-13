/* Tidier screens: long instruction lines are tucked behind a small "?" button.
   Point at it or click it to read. Status messages, errors, amounts and links always stay visible. */
(() => {
  'use strict';
  /* [instruction text, where its "?" goes] */
  const RULES = [
    ['#accessRoot .access-intro', el => el.parentElement.querySelector('h1')],
    ['#pageContent .page-heading > div > p', el => el.parentElement.querySelector('h1')],
    ['#pageContent #language-preview > .setup-help', el => el.parentElement.querySelector('label')],
    ['#pageContent .panel-header .panel-subtitle', el => el.parentElement.querySelector('.panel-title')],
    ['#pageContent .settings-section-heading > div > p', el => el.parentElement.querySelector('h2, h3')],
    ['#pageContent .settings-control-grid > div > p', el => el.parentElement.querySelector('h2, h3, h4, strong')],
    ['#pageContent .studio-card > div > p', el => el.parentElement.querySelector('h2, h3')],
    ['#pageContent p.rws-section-intro', el => el.parentElement.querySelector('h2, h3')],
    ['#pageContent .table-meta > span:first-child', null],
    ['#pageContent .inline-note, #pageContent .help-note', el => document.querySelector('#pageContent .page-heading h1')],
    ['#modalRoot .modal-head > div > p', el => el.parentElement.querySelector('h2')],
    ['#modalRoot .modal-body .inline-note', el => el.closest('.modal').querySelector('.modal-head h2')],
    ['#modalRoot .quote-form-guide-title > span', el => el.parentElement.firstElementChild],
    ['#modalRoot .ux-section-title > span', el => el.parentElement.firstElementChild]
  ];
  /* Things that must stay on screen: live status, links and controls, money, years, email addresses. */
  const keep = el => !!el.querySelector('a, button, input, select, textarea') || el.closest('.print-document, [data-keep-note]') ||
    /status|error/i.test(el.id) || el.hasAttribute('aria-live') || el.getAttribute('role') === 'status' || el.getAttribute('role') === 'alert' ||
    /LKR|@|\b20\d\d\b/.test(el.textContent) || el.textContent.replace(/\s+/g, ' ').trim().length < 30;

  const sources = new WeakMap();   // button -> instruction elements it shows
  let pop = null, owner = null, pinned = false, timer = null, hideTimer = null;

  function makeButton() {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'help-tip';
    b.setAttribute('aria-label', 'Help'); b.setAttribute('aria-expanded', 'false');
    b.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) show(b, false); });
    b.addEventListener('mouseleave', () => { if (!pinned) hideSoon(); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(b, false); });
    b.addEventListener('blur', () => { if (!pinned) hideSoon(); });
    b.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      if (owner === b && pinned) hide(); else show(b, true);
    });
    return b;
  }

  function attach(el, anchorFor) {
    let button;
    if (anchorFor) {
      const anchor = anchorFor(el);
      if (!anchor) return;
      button = anchor.querySelector(':scope > .help-tip');
      if (!button) { button = makeButton(); anchor.appendChild(button); }
    } else {
      button = makeButton(); el.parentElement.insertBefore(button, el);
    }
    const list = (sources.get(button) || []).filter(x => x.isConnected);
    list.push(el); sources.set(button, list);
    el.classList.add('tip-source');
  }

  function scan() {
    timer = null;
    for (const [selector, anchorFor] of RULES) {
      document.querySelectorAll(selector).forEach(el => {
        if (!el.classList.contains('tip-source') && !keep(el)) attach(el, anchorFor);
      });
    }
    if (owner && !owner.isConnected) hide();
  }

  function show(button, pin) {
    clearTimeout(hideTimer);
    const texts = [...new Set((sources.get(button) || []).filter(x => x.isConnected).map(x => x.textContent.replace(/\s+/g, ' ').trim()))];
    if (!texts.length) return;
    if (owner && owner !== button) owner.setAttribute('aria-expanded', 'false');
    if (!pop) {
      pop = document.createElement('div'); pop.className = 'help-pop'; pop.id = 'helpPop'; pop.setAttribute('role', 'tooltip'); pop.dataset.noTranslate = '1';
      pop.addEventListener('mouseenter', () => clearTimeout(hideTimer));
      pop.addEventListener('mouseleave', () => { if (!pinned) hideSoon(); });
      document.body.appendChild(pop);
    }
    pop.replaceChildren(...texts.map(t => { const p = document.createElement('p'); p.textContent = t; return p; }));
    owner = button; pinned = pin;
    button.setAttribute('aria-expanded', 'true'); button.setAttribute('aria-describedby', 'helpPop');
    pop.classList.add('open');
    const r = button.getBoundingClientRect(), gap = 8, w = pop.offsetWidth, h = pop.offsetHeight;
    const left = Math.max(10, Math.min(r.left + r.width / 2 - w / 2, document.documentElement.clientWidth - w - 10));
    const top = r.bottom + gap + h > innerHeight && r.top - gap - h > 0 ? r.top - gap - h : r.bottom + gap;
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
  }
  function hide() {
    clearTimeout(hideTimer);
    if (owner) { owner.setAttribute('aria-expanded', 'false'); owner.removeAttribute('aria-describedby'); }
    owner = null; pinned = false;
    if (pop) pop.classList.remove('open');
  }
  function hideSoon() { clearTimeout(hideTimer); hideTimer = setTimeout(hide, 180); }

  document.addEventListener('click', e => { if (owner && !e.target.closest('.help-pop, .help-tip')) hide(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && owner) { e.stopImmediatePropagation(); hide(); } }, true);
  addEventListener('scroll', () => { if (owner) hide(); }, true);
  addEventListener('resize', () => { if (owner) hide(); });
  addEventListener('hashchange', hide);
  new MutationObserver(() => { if (!timer) timer = setTimeout(scan, 60); }).observe(document.body, {childList: true, subtree: true});
  scan();
})();
