/* Client care: subscription reminder and account-hold screen, "Help & messages" with screenshots,
   and the Senior / Basic interface modes chosen by the administrator. The server enforces every rule;
   this file only shows the messages. English and Sinhala. */
(() => {
  'use strict';
  const LANG_KEY = 'invoicey.language.preview';
  const lang = () => { try { return localStorage.getItem(LANG_KEY) === 'si' ? 'si' : 'en'; } catch (_) { return 'en'; } };
  const TEXT = {
    help: ['Help', 'Help'],
    helpTitle: ['Help & messages', 'Help සහ Messages'],
    tabSend: ['Send a message', 'Message එකක් යවන්න'],
    tabMine: ['My messages', 'මගේ Messages'],
    intro: ['Something not working? Tell us here. You can add a picture of the screen. The administrator is told straight away.', 'මොකක් හරි වැඩ කරන්නේ නැද්ද? මෙතනින් අපිට කියන්න. Screen එකේ photo එකක් (screenshot) දාන්නත් පුළුවන්. Admin ට එවෙලෙම message එක යනවා.'],
    subject: ['Short title (optional)', 'කෙටි මාතෘකාවක් (ඕන නම්)'],
    message: ['What is the problem?', 'ප්‍රශ්නේ මොකක්ද?'],
    messagePh: ['Write what you were doing and what happened…', 'ඔයා කළේ මොකක්ද, වුණේ මොකක්ද කියලා ලියන්න…'],
    phone: ['Your phone number', 'ඔයාගේ Phone Number'],
    phonePh: ['So we can call you if needed', 'ඕන වුණොත් call කරන්න'],
    shot: ['Add a picture of the screen (optional)', 'Screen එකේ photo එකක් දාන්න (ඕන නම්)'],
    remove: ['Remove picture', 'Photo එක අයින් කරන්න'],
    send: ['Send message', 'Message එක යවන්න'],
    sending: ['Sending…', 'යවනවා…'],
    sent: ['Message sent. The administrator has been told.', 'Message එක යැව්වා. Admin ට කිව්වා.'],
    none: ['You have not sent any messages yet.', 'ඔයා තාම Messages යවලා නෑ.'],
    back: ['← Back', '← ආපහු'],
    reply: ['Your reply', 'ඔයාගේ Reply එක'],
    replySend: ['Send reply', 'Reply එක යවන්න'],
    you: ['You', 'ඔයා'],
    support: ['Support', 'Support'],
    solved: ['Solved', 'විසඳලා ඉවරයි'],
    open: ['Open', 'Open'],
    close: ['Close', 'Close කරන්න'],
    imgBad: ['Please choose a picture (PNG or JPG).', 'Photo එකක් (PNG හෝ JPG) Select කරන්න.'],
    payTitle: ['Subscription payment due', 'Subscription එක ගෙවන්න තියෙනවා'],
    payIntro: ['Please pay {amount} for this month to keep using itsme invoicey.', 'itsme invoicey දිගටම use කරන්න මේ මාසෙට {amount} ගෙවන්න.'],
    unpaidLeft: ['Your 30 days are over. Until you pay you can still make {quotes} quotations and {invoices} invoices.', 'ඔයාගේ දවස් 30 ඉවරයි. ගෙවනකම් තව Quotations {quotes} කුයි Invoices {invoices} කුයි හදන්න පුළුවන්.'],
    unpaidStop: ['Your 30 days are over and new {what} have stopped. Your saved records are safe. Everything opens again as soon as the payment is approved.', 'ඔයාගේ දවස් 30 ඉවරයි. අලුත් {what} හදන එක නැවතිලා. Save කරපු ඒවා පරිස්සමට තියෙනවා. Payment එක Approve කරපු ගමන් ඔක්කොම ආයෙත් වැඩ කරනවා.'],
    limitTitle: ['You have reached this month\u2019s limit', 'මේ මාසේ limit එක ඉවරයි'],
    limitIntro: ['Your account can make {limit} {what} a month. Pay {amount} to continue. Your saved records are safe.', 'ඔයාගේ Account එකෙන් මාසෙකට {what} {limit} ක් හදන්න පුළුවන්. දිගටම හදන්න {amount} ගෙවන්න. Save කරපු ඒවා පරිස්සමට තියෙනවා.'],
    quotations: ['quotations', 'Quotations'], invoicesWord: ['invoices', 'Invoices'],
    endsSoon: ['Your package ends in {days} days. Pay {amount} to keep going without a break.', 'ඔයාගේ Package එක තව දවස් {days} කින් ඉවර වෙනවා. නවතින්නේ නැතුව use කරන්න {amount} ගෙවන්න.'],
    endsToday: ['Today is the last day of your package. Pay {amount} to keep going without a break.', 'අද ඔයාගේ Package එකේ අන්තිම දවස. නවතින්නේ නැතුව use කරන්න {amount} ගෙවන්න.'],
    howPay: ['How to pay', 'ගෙවන හැටි'],
    yourNumber: ['Your account number', 'ඔයාගේ Account Number'],
    payTo: ['Pay to this bank account', 'මේ Bank Account එකට ගෙවන්න'],
    bank: ['Bank', 'Bank'], branch: ['Branch', 'Branch'], accNo: ['Account number', 'Account Number'], accName: ['Account name', 'Account නම'],
    afterPay: ['After paying, send the bank slip and your account number on WhatsApp.', 'ගෙව්වට පස්සේ Bank Slip එකයි ඔයාගේ Account Number එකයි WhatsApp කරන්න.'],
    wa: ['Send on WhatsApp', 'WhatsApp එකෙන් යවන්න'],
    later: ['Remind me later', 'පස්සේ මතක් කරන්න'],
    paid: ['I have paid — check again', 'මම ගෙව්වා — ආයෙත් Check කරන්න'],
    notYet: ['Not approved yet. It will be approved as soon as the payment is confirmed.', 'තාම Approve කරලා නෑ. Payment එක check කරපු ගමන් Approve කරනවා.'],
    holdTitle: ['Your account is on hold', 'ඔයාගේ Account එක නවත්තලා (On hold)'],
    holdIntro: ['Please complete the payment and message the administrator on WhatsApp. Your account opens again as soon as the payment is approved.', 'Payment එක කරලා Admin ට WhatsApp message එකක් යවන්න. Payment එක Approve කරපු ගමන් Account එක ආයෙත් Open වෙනවා.'],
    holdAdmin: ['Administrator WhatsApp', 'Admin ගේ WhatsApp'],
    approved: ['Approved. Welcome back!', 'Approve වුණා. Welcome back!'],
    logout: ['Log out', 'Log out'],
    askHelp: ['Send the administrator a message', 'Admin ට Message එකක් යවන්න'],
    senior1: ['Make an invoice', 'Invoice එකක් හදන්න'],
    senior2: ['My customers', 'මගේ Customers'],
    senior3: ['Receive a payment', 'Payment එකක් ගන්න'],
    seniorWelcome: ['What would you like to do?', 'ඔයාට මොකක්ද කරන්න ඕන?']
  };
  const t = (key, vars = {}) => { const row = TEXT[key]; let s = row ? row[lang() === 'si' ? 1 : 0] : key; for (const [k, v] of Object.entries(vars)) s = s.replace('{' + k + '}', v); return s; };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const money = (v, c) => (c || 'LKR') + ' ' + Number(v || 0).toLocaleString('en-LK', {maximumFractionDigits: 2});
  const apiGet = async url => { const r = await fetch(url, {credentials: 'same-origin'}); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Request failed'), {status: r.status}); return j; };
  const apiSend = async (url, method, body) => { const r = await fetch(url, {method, credentials: 'same-origin', headers: {'content-type': 'application/json'}, body: JSON.stringify(body || {})}); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Request failed'), {status: r.status}); return j; };

  // ----- Interface modes -----
  const VIEWS = {
    senior: ['dashboard', 'invoices', 'customers', 'inventory', 'services', 'payments', 'settings', 'backup', 'about'],
    platform: ['admin'],
    basic: ['dashboard', 'quotations', 'invoices', 'payments', 'customers', 'inventory', 'services', 'reports', 'settings', 'backup', 'about']
  };
  let mode = 'full';
  function applyMode(next) {
    mode = ['senior', 'basic', 'platform'].includes(next) ? next : 'full';
    document.body.classList.toggle('iface-senior', mode === 'senior');
    document.body.classList.toggle('iface-basic', mode === 'basic');
    document.body.dataset.interface = mode;
    pruneNav();
  }
  function pruneNav() {
    const allowed = VIEWS[mode];
    document.querySelectorAll('.nav-item[data-view]').forEach(item => { item.hidden = !!allowed && !allowed.includes(item.dataset.view); });
    document.querySelectorAll('.nav-group,.nav-section').forEach(group => { const any = [...group.querySelectorAll('.nav-item[data-view]')].some(i => !i.hidden); group.hidden = !!allowed && !any; });
    if (allowed) { const view = (location.hash || '#dashboard').slice(1).split('?')[0]; if (view && document.querySelector('.nav-item[data-view="' + view + '"]') && !allowed.includes(view)) location.hash = mode === 'platform' ? '#admin' : '#dashboard'; }
  }
  function seniorHome() {
    if (mode !== 'senior') return;
    const root = document.getElementById('pageContent'); if (!root || (location.hash || '#dashboard') !== '#dashboard' && location.hash !== '') return;
    if (root.querySelector('.cc-senior-home')) return;
    if (!root.querySelector('.dashboard-grid,.quick-actions,.stat-grid,.metric-grid,.page-heading,.hero')) return;
    const home = document.createElement('section'); home.className = 'cc-senior-home';
    home.innerHTML = '<h2>' + esc(t('seniorWelcome')) + '</h2><div class="cc-big-actions"><button type="button" data-cc-go="invoice">🧾<span>' + esc(t('senior1')) + '</span></button><button type="button" data-cc-go="customers">👥<span>' + esc(t('senior2')) + '</span></button><button type="button" data-cc-go="payments">💰<span>' + esc(t('senior3')) + '</span></button></div>';
    root.insertBefore(home, root.firstChild);
  }
  document.addEventListener('click', event => {
    const go = event.target.closest('[data-cc-go]'); if (!go) return;
    const target = go.dataset.ccGo;
    if (target === 'invoice') { const button = [...document.querySelectorAll('#pageContent button,#pageContent [data-action]')].find(b => /create invoice/i.test(b.textContent) || b.dataset.action === 'new-invoice'); if (button) { button.click(); return; } location.hash = '#invoices'; }
    else location.hash = '#' + target;
  });

  // ----- Subscription reminder and account hold -----
  let billing = null, payTimer = null, holdPoll = null;
  const SKIP_KEY = 'invoicey.pay.skip';
  const waLink = b => { const text = 'Hello, I have paid ' + money(b.amount, b.currency) + ' for itsme invoicey. My account number is ' + b.accountNumber + '.'; return 'https://wa.me/' + encodeURIComponent(b.whatsapp) + '?text=' + encodeURIComponent(text); };
  const bankBlock = b => { const bank = b.bank || {}; const rows = [[t('bank'), bank.name], [t('branch'), bank.branch], [t('accNo'), bank.accountNumber], [t('accName'), bank.holder]].filter(r => r[1]); return rows.length ? '<div class="cc-bank"><strong>' + esc(t('payTo')) + '</strong>' + rows.map(r => '<div><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>').join('') + '</div>' : ''; };
  function removeOverlay() { document.getElementById('ccPay')?.remove(); document.body.classList.remove('cc-locked'); }
  let blockedKind = '';
  function leadText(b, frozen) {
    const amount = money(b.amount, b.currency), q = blockedKind && b.quota?.[blockedKind], what = t(blockedKind === 'invoice' ? 'invoicesWord' : 'quotations');
    if (frozen) return t('holdIntro');
    if (q && q.left === 0) return q.why === 'unpaid' ? t('unpaidStop', {what}) : t('limitIntro', {limit: q.limit, what, amount});
    const intro = t('payIntro', {amount});
    return b.state === 'due' && b.paidUntil && b.quota ? intro + ' ' + t('unpaidLeft', {quotes: b.quota.quotation.left ?? 0, invoices: b.quota.invoice.left ?? 0}) : intro;
  }
  function endingNotice(b) {
    document.getElementById('ccEnds')?.remove();
    if (b.state !== 'paid' || b.daysLeft === null || b.daysLeft === undefined || b.daysLeft > 3) return;
    const key = 'invoicey.ends.' + b.paidUntil + '.' + b.daysLeft; try { if (localStorage.getItem(key)) return; } catch (_) {}
    const el = document.createElement('div'); el.id = 'ccEnds'; el.className = 'cc-ends'; el.setAttribute('role', 'status');
    el.innerHTML = '<span>' + esc(t(b.daysLeft ? 'endsSoon' : 'endsToday', {days: b.daysLeft, amount: money(b.amount, b.currency)})) + '</span><button type="button" data-cc="how-pay">' + esc(t('howPay')) + '</button><button type="button" data-cc="close-ends" aria-label="' + esc(t('close')) + '">✕</button>';
    el.dataset.key = key; document.body.appendChild(el);
  }
  function showOverlay(b, frozen) {
    removeOverlay();
    const el = document.createElement('div'); el.id = 'ccPay'; el.className = 'cc-overlay ' + (frozen ? 'cc-frozen' : 'cc-due'); el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'ccPayTitle');
    el.innerHTML = '<div class="cc-card"><div class="cc-icon" aria-hidden="true">' + (frozen ? '⏸' : '💳') + '</div><h2 id="ccPayTitle">' + esc(t(frozen ? 'holdTitle' : blockedKind && b.quota?.[blockedKind]?.why === 'month' ? 'limitTitle' : 'payTitle')) + '</h2>'
      + '<p class="cc-lead">' + esc(leadText(b, frozen)) + '</p>'
      + (frozen && b.reason ? '' : '')
      + '<div class="cc-number"><span>' + esc(t('yourNumber')) + '</span><strong>' + esc(b.accountNumber) + '</strong></div>'
      + (frozen ? '<div class="cc-amount">' + esc(money(b.amount, b.currency)) + '</div>' : '') + bankBlock(b)
      + (b.payMessage ? '<p class="cc-extra">' + esc(b.payMessage) + '</p>' : '') + '<p class="cc-extra">' + esc(t('afterPay')) + '</p>'
      + (b.whatsapp ? '<a class="cc-btn cc-whatsapp" target="_blank" rel="noopener noreferrer" href="' + esc(waLink(b)) + '">' + esc(t('wa')) + (frozen ? ' · +' + esc(b.whatsapp) : '') + '</a>' : '')
      + '<button type="button" class="cc-btn cc-primary" data-cc="recheck">' + esc(t('paid')) + '</button>'
      + '<p class="cc-status" id="ccPayStatus" role="status"></p>'
      + (frozen ? '<div class="cc-row"><button type="button" class="cc-link" data-cc="help">' + esc(t('askHelp')) + '</button><button type="button" class="cc-link" data-cc="logout">' + esc(t('logout')) + '</button></div>' : '<button type="button" class="cc-btn cc-ghost" data-cc="skip">' + esc(t('later')) + '</button>')
      + '</div>';
    document.body.appendChild(el); document.body.classList.add('cc-locked');
    el.querySelector('.cc-btn.cc-primary').focus();
  }
  function scheduleReminder(b) {
    clearTimeout(payTimer);
    let last = 0; try { last = Number(localStorage.getItem(SKIP_KEY) || 0); } catch (_) {}
    const wait = Math.max(0, last + b.reminderMinutes * 60000 - Date.now());
    payTimer = setTimeout(() => { if (billing && billing.state === 'due' && !document.getElementById('ccPay')) showOverlay(billing, false); }, wait);
  }
  function handle(b) {
    billing = b; if (!b) return;
    document.body.classList.toggle('is-platform-admin', !!b.platformAdmin); document.body.classList.toggle('is-company', !b.platformAdmin);
    if (b.platformAdmin) { applyMode('platform'); document.getElementById('ccHelpButton')?.remove(); clearTimeout(payTimer); clearInterval(holdPoll); return; }
    applyMode(b.interface);
    if (b.frozen || b.state === 'frozen') { clearTimeout(payTimer); showOverlay(b, true); clearInterval(holdPoll); holdPoll = setInterval(check, 20000); return; }
    clearInterval(holdPoll); holdPoll = null;
    if (document.getElementById('ccPay')?.classList.contains('cc-frozen')) { removeOverlay(); toast(t('approved')); setTimeout(() => location.reload(), 700); return; }
    endingNotice(b);
    if (blockedKind) { if (b.quota?.[blockedKind]?.left === 0) { showOverlay(b, false); return; } blockedKind = ''; }
    if (b.state === 'due') { let last = 0; try { last = Number(localStorage.getItem(SKIP_KEY) || 0); } catch (_) {} if (Date.now() - last >= b.reminderMinutes * 60000 && !document.getElementById('ccPay')) showOverlay(b, false); else scheduleReminder(b); }
    else { clearTimeout(payTimer); if (document.getElementById('ccPay')) removeOverlay(); }
  }
  async function check(manual) {
    try { const b = await apiGet('/api/billing/status'); const before = billing; handle(b); if (manual) { const note = document.getElementById('ccPayStatus'); if (!b.frozen && b.state !== 'due' && !blockedKind) removeOverlay(); if (b.state === 'due' || b.frozen || blockedKind) { if (note) note.textContent = t('notYet'); } else { toast(t('approved')); } } return b; }
    catch (error) { if (error.status === 401) { billing = null; clearInterval(holdPoll); removeOverlay(); } }
  }
  function toast(message) { const el = document.createElement('div'); el.className = 'cc-toast'; el.textContent = message; document.body.appendChild(el); setTimeout(() => el.remove(), 4500); }

  // ----- Help & messages -----
  let helpOpen = false, shot = '', unread = 0;
  async function compress(file) {
    if (!/^image\//.test(file.type)) throw new Error(t('imgBad'));
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => reject(new Error(t('imgBad'))); i.src = url; });
      let width = Math.min(1400, img.naturalWidth), quality = 0.82, data = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = Math.round(img.naturalHeight * width / img.naturalWidth);
        const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        data = canvas.toDataURL('image/jpeg', quality); if (data.length < 1_300_000) break; width = Math.round(width * 0.75); quality = Math.max(0.5, quality - 0.08);
      }
      return data;
    } finally { URL.revokeObjectURL(url); }
  }
  function helpButton() {
    if (document.getElementById('ccHelpButton')) return;
    const button = document.createElement('button'); button.id = 'ccHelpButton'; button.type = 'button'; button.className = 'cc-help-button';
    button.innerHTML = '<span aria-hidden="true">💬</span><b>' + esc(t('help')) + '</b><i hidden></i>'; button.addEventListener('click', () => openHelp());
    document.body.appendChild(button);
  }
  function refreshButton() {
    const button = document.getElementById('ccHelpButton'); if (!button) return;
    button.querySelector('b').textContent = t('help'); button.querySelector('i').hidden = !unread; button.querySelector('i').textContent = unread || '';
  }
  async function pollUnread() { if (!billing || billing.platformAdmin) return; try { const r = await apiGet('/api/support/tickets'); unread = r.tickets.filter(x => x.unread).length; refreshButton(); } catch (_) {} }
  function closeHelp() { document.getElementById('ccHelp')?.remove(); helpOpen = false; shot = ''; pollUnread(); }
  async function openHelp(tab = 'send') {
    document.getElementById('ccHelp')?.remove(); helpOpen = true;
    const wrap = document.createElement('div'); wrap.id = 'ccHelp'; wrap.className = 'cc-help'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-labelledby', 'ccHelpTitle');
    wrap.innerHTML = '<div class="cc-help-card"><header><h2 id="ccHelpTitle">' + esc(t('helpTitle')) + '</h2><button type="button" class="cc-x" data-cc="close-help" aria-label="' + esc(t('close')) + '">✕</button></header><nav class="cc-help-tabs"><button type="button" data-cc-tab="send">' + esc(t('tabSend')) + '</button><button type="button" data-cc-tab="mine">' + esc(t('tabMine')) + (unread ? ' <b>' + unread + '</b>' : '') + '</button></nav><div class="cc-help-body"></div></div>';
    document.body.appendChild(wrap); await showTab(tab);
  }
  async function showTab(tab, ticketId) {
    const wrap = document.getElementById('ccHelp'); if (!wrap) return;
    wrap.querySelectorAll('[data-cc-tab]').forEach(b => b.classList.toggle('active', b.dataset.ccTab === tab));
    const body = wrap.querySelector('.cc-help-body');
    if (tab === 'send') {
      shot = '';
      body.innerHTML = '<form class="cc-form" id="ccSendForm"><p class="cc-muted">' + esc(t('intro')) + '</p><label>' + esc(t('subject')) + '<input name="subject" maxlength="120"></label><label>' + esc(t('message')) + '<textarea name="message" rows="5" maxlength="4000" required placeholder="' + esc(t('messagePh')) + '"></textarea></label><label>' + esc(t('phone')) + '<input name="phone" inputmode="tel" maxlength="40" placeholder="' + esc(t('phonePh')) + '" value="' + esc(localStorage.getItem('invoicey.support.phone') || '') + '"></label><div class="cc-shot"><label class="cc-file">' + esc(t('shot')) + '<input type="file" name="file" accept="image/*"></label><div id="ccShotPreview"></div></div><p class="cc-error" id="ccSendError" role="alert"></p><button class="cc-btn cc-primary" type="submit">' + esc(t('send')) + '</button></form>';
    } else if (tab === 'mine' && !ticketId) {
      body.innerHTML = '<div class="cc-muted">…</div>';
      try {
        const r = await apiGet('/api/support/tickets'); unread = r.tickets.filter(x => x.unread).length; refreshButton();
        body.innerHTML = r.tickets.length ? '<div class="cc-tickets">' + r.tickets.map(x => '<button type="button" class="cc-ticket ' + (x.unread ? 'unread' : '') + '" data-cc-ticket="' + esc(x.id) + '"><strong>' + esc(x.subject) + '</strong><small>' + new Date(x.updatedAt).toLocaleString() + ' · ' + esc(t(x.status === 'open' ? 'open' : 'solved')) + '</small></button>').join('') + '</div>' : '<p class="cc-muted">' + esc(t('none')) + '</p>';
      } catch (error) { body.innerHTML = '<p class="cc-error">' + esc(error.message) + '</p>'; }
    } else {
      body.innerHTML = '<div class="cc-muted">…</div>';
      try {
        const d = await apiGet('/api/support/tickets/' + encodeURIComponent(ticketId));
        body.innerHTML = '<button type="button" class="cc-link" data-cc-tab="mine">' + esc(t('back')) + '</button><h3>' + esc(d.subject) + '</h3><div class="cc-msgs">' + d.messages.map(m => '<div class="cc-msg ' + m.sender + '"><b>' + esc(m.sender === 'admin' ? t('support') : t('you')) + '</b><small>' + new Date(m.createdAt).toLocaleString() + '</small><p>' + esc(m.body) + '</p>' + (m.hasImage ? '<small>📎</small>' : '') + '</div>').join('') + '</div><form class="cc-form" id="ccReplyForm" data-id="' + esc(d.id) + '"><label>' + esc(t('reply')) + '<textarea name="message" rows="3" maxlength="4000" required></textarea></label><p class="cc-error" id="ccSendError" role="alert"></p><button class="cc-btn cc-primary" type="submit">' + esc(t('replySend')) + '</button></form>';
        const list = body.querySelector('.cc-msgs'); list.scrollTop = list.scrollHeight;
      } catch (error) { body.innerHTML = '<p class="cc-error">' + esc(error.message) + '</p>'; }
    }
  }
  document.addEventListener('change', async event => {
    const input = event.target.closest('#ccSendForm [name=file]'); if (!input) return;
    const preview = document.getElementById('ccShotPreview'), error = document.getElementById('ccSendError'); error.textContent = '';
    const file = input.files[0]; if (!file) { shot = ''; preview.innerHTML = ''; return; }
    try { shot = await compress(file); preview.innerHTML = '<img src="' + shot + '" alt=""><button type="button" class="cc-link" data-cc="drop-shot">' + esc(t('remove')) + '</button>'; }
    catch (e) { shot = ''; preview.innerHTML = ''; input.value = ''; error.textContent = e.message; }
  });
  document.addEventListener('submit', async event => {
    const form = event.target.closest('#ccSendForm,#ccReplyForm'); if (!form) return;
    event.preventDefault(); const data = Object.fromEntries(new FormData(form)), button = form.querySelector('[type=submit]'), error = document.getElementById('ccSendError'); error.textContent = ''; button.disabled = true; const label = button.textContent; button.textContent = t('sending');
    try {
      if (form.id === 'ccSendForm') { try { localStorage.setItem('invoicey.support.phone', data.phone || ''); } catch (_) {} await apiSend('/api/support/tickets', 'POST', {subject: data.subject, message: data.message, phone: data.phone, screenshot: shot, page: location.hash || '#dashboard'}); toast(t('sent')); shot = ''; await showTab('mine'); }
      else { await apiSend('/api/support/tickets/' + encodeURIComponent(form.dataset.id) + '/messages', 'POST', {message: data.message}); toast(t('sent')); await showTab('mine', form.dataset.id); }
    } catch (e) { error.textContent = e.message; button.disabled = false; button.textContent = label; }
  });
  document.addEventListener('click', async event => {
    const tabBtn = event.target.closest('[data-cc-tab]'); if (tabBtn) { await showTab(tabBtn.dataset.ccTab); return; }
    const ticket = event.target.closest('[data-cc-ticket]'); if (ticket) { await showTab('mine', ticket.dataset.ccTicket); return; }
    const action = event.target.closest('[data-cc]')?.dataset.cc; if (!action) return;
    if (action === 'close-help') closeHelp();
    if (action === 'drop-shot') { shot = ''; document.getElementById('ccShotPreview').innerHTML = ''; const f = document.querySelector('#ccSendForm [name=file]'); if (f) f.value = ''; }
    if (action === 'skip') { blockedKind = ''; try { localStorage.setItem(SKIP_KEY, String(Date.now())); } catch (_) {} removeOverlay(); if (billing) scheduleReminder(billing); }
    if (action === 'close-ends' || action === 'how-pay') { const el = document.getElementById('ccEnds'); try { localStorage.setItem(el.dataset.key, '1'); } catch (_) {} el?.remove(); if (action === 'how-pay' && billing) showOverlay(billing, false); }
    if (action === 'recheck') await check(true);
    if (action === 'help') openHelp('send');
    if (action === 'logout') { try { await apiSend('/api/auth/logout', 'POST', {}); } catch (_) {} location.reload(); }
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && helpOpen) closeHelp(); });

  // Any "account on hold" answer from the server brings the hold screen up straight away.
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (...args) => { const response = await nativeFetch(...args); if (response.status === 402) response.clone().json().catch(() => ({})).then(info => { blockedKind = info.limitReached || ''; check(); }); return response; };

  // ----- Start-up and watching -----
  let started = false;
  function tick() {
    const ready = document.getElementById('accessRoot')?.hidden === true && !document.body.classList.contains('access-locked');
    if (!ready) { if (started) { started = false; billing = null; clearTimeout(payTimer); clearInterval(holdPoll); removeOverlay(); document.getElementById('ccHelpButton')?.remove(); applyMode('full'); } return; }
    if (!started) { started = true; check().then(() => { if (billing && !billing.platformAdmin) { helpButton(); pollUnread(); } }); }
    if (mode === 'senior') seniorHome();
    pruneNav();
  }
  setInterval(tick, 1200);
  setInterval(() => { if (started) { pollUnread(); if (billing?.state !== 'frozen') check(); } }, 90000);
  window.addEventListener('hashchange', () => setTimeout(tick, 120));
  window.addEventListener('storage', event => { if (event.key === LANG_KEY) { refreshButton(); if (billing) handle(billing); } });
  window.InvoiceyCare = {refresh: () => { refreshButton(); if (billing) { const frozen = billing.frozen || billing.state === 'frozen'; if (document.getElementById('ccPay')) showOverlay(billing, frozen); } }};
})();
