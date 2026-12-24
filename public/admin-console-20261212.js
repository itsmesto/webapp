/* Administrator control console: packages, payments, account control, support messages and backups.
   Every action is checked and recorded by the server; this file only draws the screens. */
(() => {
  'use strict';
  const fmtDate = value => value ? new Intl.DateTimeFormat('en-LK', {dateStyle: 'medium', timeZone: 'Asia/Colombo'}).format(new Date(value.length === 10 ? value + 'T00:00:00' : value)) : '—';
  const fmtTime = value => value ? new Intl.DateTimeFormat('en-LK', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Colombo'}).format(new Date(value)) : 'Never';
  const ago = value => {
    if (!value) return 'Never';
    const minutes = Math.max(0, Math.round((Date.now() - Date.parse(value)) / 60000));
    if (minutes < 2) return 'Just now'; if (minutes < 60) return minutes + ' min ago';
    if (minutes < 1440) return Math.round(minutes / 60) + ' h ago';
    if (minutes < 43200) return Math.round(minutes / 1440) + ' days ago'; return fmtDate(value);
  };
  const money = (value, currency) => (currency || 'LKR') + ' ' + Number(value || 0).toLocaleString('en-LK', {maximumFractionDigits: 2});
  const MODES = {full: ['Full access', 'Every feature: stock, purchases, expenses, reports, projects.'], basic: ['Basic invoicing', 'Customers, products, quotations, invoices, payments and reports only.'], senior: ['Senior simple', 'Very large text and only invoices, customers, products and payments.']};
  let ctx = null, snapshot = null, tab = 'home', filter = {q: '', show: 'all'}, tickets = null, openTicket = null, openClient = null, working = false;
  const TABS = [['home', 'Home'], ['clients', 'Clients'], ['payments', 'Payments'], ['support', 'Messages'], ['settings', 'Settings'], ['backups', 'Backups']];

  window.InvoiceyPlatformAdmin = {tabs: TABS, async load(panel, helpers, wanted) {
    ctx = {panel, ...helpers};
    if (TABS.some(([key]) => key === wanted)) { if (wanted !== tab || wanted === 'clients') openClient = null; tab = wanted; }
    panel.classList.add('ac-root');
    panel.innerHTML = '<div class="ac-loading"><span class="spinner"></span> Loading…</div>';
    try { snapshot = await ctx.api('/api/admin/platform'); if (tab === 'support') await loadTickets(); } catch (error) { panel.innerHTML = '<div class="empty-row">' + ctx.esc(error.message) + '</div>'; return; }
    draw();
  }};

  const esc = value => ctx.esc(value ?? '');
  const reload = async () => { snapshot = await ctx.api('/api/admin/platform'); if (tab === 'support') await loadTickets(); draw(); };
  const call = async (id, body, success) => {
    if (working) return; working = true;
    try { const result = await ctx.api('/api/admin/platform/companies/' + encodeURIComponent(id) + '/action', 'POST', body); await reload(); ctx.toast(success || result.message || 'Done.'); }
    finally { working = false; }
  };

  const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
  const quotes = c => c.documents ? c.documents.quotations + c.documents.estimates : null;
  const count = value => value === null || value === undefined ? '—' : Number(value).toLocaleString('en-LK');
  const inTime = value => {
    const minutes = Math.round((Date.parse(value) - Date.now()) / 60000);
    if (minutes <= 1) return 'in about a minute'; if (minutes < 60) return 'in ' + minutes + ' minutes';
    if (minutes < 2880) return 'in ' + plural(Math.round(minutes / 60), 'hour'); return 'in ' + plural(Math.round(minutes / 1440), 'day');
  };

  // One word for how the account stands now, worst news first.
  function standing(c) {
    if (c.status === 'deleting') return ['bad', 'Being deleted'];
    if (c.status === 'banned') return ['bad', 'Banned'];
    if (c.status === 'blocked') return ['bad', 'Blocked'];
    if (c.frozen) return ['bad', 'On hold'];
    if (c.billingState === 'due') return ['warn', 'Payment due'];
    if (c.billingState === 'paid') return c.daysLeft <= 5 ? ['warn', 'Ends soon'] : ['good', 'Paid'];
    return ['plain', 'Free'];
  }
  const badge = c => { const [cls, text] = standing(c); return '<span class="ac-badge ac-is-' + cls + '">' + text + '</span>'; };

  // Thirty small bars, one for each paid day. Filled bars are the days still left.
  function dayStrip(c, big) {
    if (c.plan !== 'paid') return '';
    const left = c.billingState === 'paid' ? Math.max(0, c.daysLeft) : 0, shown = Math.min(30, left);
    const words = c.billingState === 'due' ? (c.paidUntil ? 'Ended ' + fmtDate(c.paidUntil) : 'Waiting for the first payment') : left === 0 ? 'Last day today' : plural(left, 'day') + ' left, until ' + fmtDate(c.paidUntil);
    return '<div class="ac-days' + (big ? ' big' : '') + (left <= 5 ? ' low' : '') + '"><div class="ac-bars" aria-hidden="true">' + Array.from({length: 30}, (_, i) => '<i' + (i < shown ? ' class="on"' : '') + '></i>').join('') + '</div><span>' + words + '</span></div>';
  }

  function drawHome() {
    const s = snapshot.stats, currency = snapshot.settings.currency, todo = [];
    const row = (cls, title, text, button) => todo.push('<li class="ac-todo ac-is-' + cls + '"><div><strong>' + title + '</strong><span>' + text + '</span></div>' + button + '</li>');
    const go = (label, action, c, primary) => '<button class="button' + (primary ? ' primary' : '') + '" type="button" data-ac="' + action + '" data-id="' + esc(c.id) + '">' + label + '</button>';
    for (const c of snapshot.companies) {
      const name = esc(c.name);
      if (c.deletion) { row('bad', name + ' will be deleted', c.deletion.state === 'scheduled' ? 'Everything is erased ' + inTime(c.deletion.dueAt) + '.' : 'Deletion is running.', go('Open', 'open', c)); continue; }
      if (c.billingState === 'due') row('warn', name + ' has a payment due', c.paidUntil ? 'The paid time ended on ' + fmtDate(c.paidUntil) + '.' : 'No payment has been recorded yet.', go('Record payment', 'paid', c, true));
      else if (c.billingState === 'paid' && c.daysLeft <= 5) row('warn', name + ' ends soon', c.daysLeft ? plural(c.daysLeft, 'day') + ' left.' : 'Today is the last day.', go('Record payment', 'paid', c, true));
      if (c.schedule) row('warn', name + ' will be ' + (c.schedule.action === 'block' ? 'blocked' : 'put on hold'), 'This happens ' + inTime(c.schedule.at) + '.', go('Cancel', 'cancel-schedule', c));
      if (c.unreadTickets) row('info', name + ' sent you a message', plural(c.unreadTickets, 'unread message') + '.', '<button class="button" type="button" data-ac-tab="support">Read</button>');
    }
    const fact = (value, label) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>';
    const top = [...snapshot.companies].sort((a, b) => String(b.lastActiveAt || '').localeCompare(String(a.lastActiveAt || ''))).slice(0, 6);
    return '<section class="ac-section"><h2>' + (todo.length ? plural(todo.length, 'thing') + ' to look at' : 'Nothing needs you right now') + '</h2>' + (todo.length ? '<ul class="ac-todos">' + todo.join('') + '</ul>' : '<p class="ac-soft">Payments due, new messages and timed changes will be listed here.</p>') + '</section>'
      + '<dl class="ac-facts">' + fact(count(s.companies), 'Clients') + fact(count(s.paid), 'On the paid package') + fact(count(s.quotations), 'Quotations made') + fact(count(s.invoices), 'Invoices made') + fact(money(s.expectedMonthly, currency), 'Expected each month') + '</dl>'
      + '<section class="ac-section"><div class="ac-line"><h2>Recently active</h2><button class="button" type="button" data-ac-tab="clients">See all clients</button></div>' + clientRows(top) + '</section>';
  }

  function clientRows(list) {
    if (!list.length) return '<div class="ac-empty">No client matches. Try another word or choose All.</div>';
    return '<ul class="ac-clients">' + list.map(c => '<li><button type="button" class="ac-client" data-ac="open" data-id="' + esc(c.id) + '"><span class="ac-who"><strong>' + esc(c.name) + '</strong><small>' + esc(c.accountNumber) + (c.phone ? ', ' + esc(c.phone) : '') + '</small></span><span class="ac-num"><b>' + count(quotes(c)) + '</b><small>quotations</small></span><span class="ac-num"><b>' + count(c.documents?.invoices) + '</b><small>invoices</small></span><span class="ac-pack">' + (dayStrip(c) || '<small>Last active ' + ago(c.lastActiveAt).toLowerCase() + '</small>') + '</span>' + badge(c) + '</button></li>').join('') + '</ul>';
  }

  const SHOW = {all: ['All', () => true], due: ['Payment due', c => c.billingState === 'due'], paid: ['Paid', c => c.billingState === 'paid'], free: ['Free', c => c.plan === 'free'], stopped: ['Stopped', c => c.frozen || c.status !== 'active']};
  function drawClients() {
    const q = filter.q.trim().toLowerCase();
    const found = snapshot.companies.filter(c => !q || [c.name, c.accountNumber, c.phone, c.contactEmail, ...c.members.map(u => u.username + ' ' + u.displayName + ' ' + u.email)].join(' ').toLowerCase().includes(q));
    return '<div class="ac-line"><label class="ac-find">Find a client<input type="search" id="acSearch" value="' + esc(filter.q) + '" placeholder="Name, phone, email or account number" autocomplete="off"></label><button class="button primary" type="button" data-action="new-business">Add a client</button></div>'
      + '<div class="ac-show" role="group" aria-label="Show">' + Object.entries(SHOW).map(([key, [label, test]]) => '<button type="button" aria-pressed="' + (filter.show === key) + '" data-ac-show="' + key + '">' + label + ' <b>' + found.filter(test).length + '</b></button>').join('') + '</div>'
      + clientRows(found.filter(SHOW[filter.show][1]));
  }

  function limitLine(c, kind, label) {
    const q = c.quota?.[kind];
    if (!q || q.limit === null) return '<li><strong>' + label + '</strong><span>' + (c.billingState === 'paid' ? 'No limit while paid' : 'No limit') + '</span></li>';
    return '<li><strong>' + label + '</strong><span>' + q.used + ' of ' + q.limit + ' used ' + (q.why === 'unpaid' ? 'since the payment became due' : 'this month') + '</span><progress max="' + Math.max(1, q.limit) + '" value="' + Math.min(q.limit || 1, q.limit ? q.used : 1) + '"></progress></li>';
  }

  function drawClient(c) {
    const id = ' data-id="' + esc(c.id) + '"', act = (action, label, cls = '') => '<button class="button ' + cls + '" type="button" data-ac="' + action + '"' + id + '>' + label + '</button>', d = c.documents;
    const canCancel = c.deletion && ['scheduled', 'failed'].includes(c.deletion.state);
    const notice = c.deletion ? '<div class="ac-notice ac-is-bad"><div><strong>' + (c.deletion.state === 'scheduled' ? 'Everything is erased ' + inTime(c.deletion.dueAt) : 'Deletion ' + (c.deletion.state === 'failed' ? 'will be tried again' : 'is running')) + '</strong><span>' + (canCancel ? 'The account is blocked now. You can still cancel.' : 'This can no longer be cancelled.') + '</span></div>' + (canCancel ? act('cancel-delete', 'Cancel deletion') : '') + '</div>'
      : c.schedule ? '<div class="ac-notice ac-is-warn"><div><strong>Will be ' + (c.schedule.action === 'block' ? 'blocked ' : 'put on hold ') + inTime(c.schedule.at) + '</strong><span>' + fmtTime(c.schedule.at) + '. Recording a payment cancels this.</span></div>' + act('cancel-schedule', 'Cancel') + '</div>' : '';
    const access = c.status === 'banned' ? 'Banned. Nobody in this business can sign in.' : c.status === 'blocked' ? 'Blocked. Nobody in this business can sign in.' : c.autoHeld ? 'On hold because the payment is late. Record a payment to open it.' : c.frozen ? 'On hold. They see the payment message and cannot work.' : 'Open. They can sign in and work.';
    const accessButtons = c.status === 'banned' ? act('unban', 'Remove the ban') : c.status === 'blocked' ? act('unblock', 'Unblock now', 'primary') : (c.frozen ? (c.autoHeld ? '' : act('unfreeze', 'Open now', 'primary')) : act('freeze', 'Put on hold')) + act('block', 'Block') + act('ban', 'Ban');
    const members = c.members.map(u => '<li><strong>' + esc(u.displayName || u.username) + '</strong><span>' + esc(u.role.replaceAll('_', ' ')) + (u.active && u.membershipActive ? '' : ', inactive') + '</span><small>' + esc(u.username) + (u.email ? ', ' + esc(u.email) : '') + '</small></li>').join('') || '<li>No users.</li>';
    const pays = c.payments.length ? '<table class="ac-mini"><thead><tr><th>Paid on</th><th>Amount</th><th>Active until</th></tr></thead><tbody>' + c.payments.map(p => '<tr><td>' + fmtDate(p.paidOn) + '</td><td>' + money(p.amount, p.currency) + (p.note ? '<small>' + esc(p.note) + '</small>' : '') + '</td><td>' + fmtDate(p.periodEnd) + '</td></tr>').join('') + '</tbody></table>' : '<p class="ac-soft">No payments recorded yet.</p>';
    return '<button class="ac-back" type="button" data-ac="back">Back to clients</button><header class="ac-client-head"><div><h2>' + esc(c.name) + '</h2><p>Account number <b>' + esc(c.accountNumber) + '</b></p></div>' + badge(c) + '</header>'
      + '<p class="ac-reach">' + (c.phone ? '<a href="tel:' + esc(c.phone.replace(/[^+\d]/g, '')) + '">' + esc(c.phone) + '</a>' : '<span>No phone number saved</span>') + (c.members[0]?.email ? '<a href="mailto:' + esc(c.members[0].email) + '">' + esc(c.members[0].email) + '</a>' : '') + '<span>Last active ' + ago(c.lastActiveAt).toLowerCase() + '</span><span>Joined ' + fmtDate(c.createdAt) + '</span></p>' + notice
      + '<div class="ac-cols"><section class="ac-box ac-wide"><h3>Package</h3>' + (c.plan === 'paid' ? dayStrip(c, true) : '<p>Free package. No payment messages are shown.</p>') + (c.deletion ? '' : '<div class="ac-buttons">' + act('paid', c.plan === 'paid' ? 'Record payment' : 'Activate with a payment', 'primary') + act('plan', 'Change package') + '</div>') + '</section>'
      + '<section class="ac-box"><h3>Documents made</h3>' + (d ? '<table class="ac-mini"><thead><tr><th></th><th>All time</th><th>This month</th></tr></thead><tbody><tr><td>Quotations and estimates</td><td><b>' + count(quotes(c)) + '</b></td><td>' + count(d.quotationsMonth) + '</td></tr><tr><td>Invoices</td><td><b>' + count(d.invoices) + '</b></td><td>' + count(d.invoicesMonth) + '</td></tr></tbody></table><p class="ac-soft">Last document ' + ago(d.lastAt).toLowerCase() + '. You see the numbers only, never what is inside.</p>' : '<p class="ac-soft">The numbers could not be read. Try again in a minute.</p>') + '</section>'
      + '<section class="ac-box"><h3>Limits</h3><ul class="ac-limits">' + limitLine(c, 'quotation', 'Quotations') + limitLine(c, 'invoice', 'Invoices') + '<li><strong>Users</strong><span>' + c.userCount + ' of ' + c.userLimit + ' used</span></li></ul>' + (c.deletion ? '' : '<div class="ac-buttons">' + act('quota', 'Set document limits') + act('limits', 'Users and features') + '</div>') + '</section>'
      + (c.deletion ? '' : '<section class="ac-box"><h3>Access</h3><p>' + access + '</p>' + (c.reason && c.frozen ? '<p class="ac-soft">Reason: ' + esc(c.reason) + '</p>' : '') + '<div class="ac-buttons">' + accessButtons + '</div></section>')
      + '<section class="ac-box"><h3>Payments</h3>' + pays + '</section><section class="ac-box"><h3>People</h3><ul class="ac-users">' + members + '</ul></section>'
      + '<section class="ac-box"><h3>Private note</h3><p' + (c.note ? '' : ' class="ac-soft"') + '>' + (c.note ? esc(c.note) : 'Only you can see this note.') + '</p>' + (c.deletion ? '' : '<div class="ac-buttons">' + act('note', c.note ? 'Edit note' : 'Write a note') + '</div>') + '</section>'
      + (c.deletion ? '' : '<section class="ac-box ac-wide"><h3>More</h3><p class="ac-soft">Screen: ' + (MODES[c.interface]?.[0] || 'Full access') + '. ' + (c.backups.count ? plural(c.backups.count, 'backup') + ' kept, latest ' + ago(c.backups.latestAt).toLowerCase() + '.' : 'No backups yet.') + '</p><div class="ac-buttons">' + act('interface', 'Change screen') + act('backup', 'Back up now') + act('delete', 'Delete account', 'ac-danger') + '</div></section>') + '</div>';
  }

  function drawPayments() {
    const waiting = snapshot.companies.filter(c => c.plan === 'paid' && !c.deletion).sort((a, b) => (a.daysLeft ?? -9999) - (b.daysLeft ?? -9999)), s = snapshot.settings;
    const all = snapshot.companies.flatMap(c => c.payments.map(p => ({...p, name: c.name}))).sort((a, b) => b.paidOn.localeCompare(a.paidOn)).slice(0, 40), month = snapshot.today.slice(0, 7);
    const got = all.filter(p => p.paidOn.startsWith(month) && p.currency === s.currency).reduce((sum, p) => sum + Number(p.amount), 0);
    return '<section class="ac-section"><h2>Paid clients</h2><p class="ac-soft">' + money(got, s.currency) + ' received this month. One payment gives 30 days.</p>' + (waiting.length ? '<ul class="ac-todos">' + waiting.map(c => '<li class="ac-todo ac-is-' + standing(c)[0] + '"><div><strong>' + esc(c.name) + '</strong>' + dayStrip(c) + '</div><button class="button ' + (c.billingState === 'due' || c.daysLeft <= 5 ? 'primary' : '') + '" type="button" data-ac="paid" data-id="' + esc(c.id) + '">Record payment</button></li>').join('') + '</ul>' : '<div class="ac-empty">Nobody is on the paid package yet. Open a client and choose Activate with a payment.</div>') + '</section>'
      + '<section class="ac-section"><h2>Payments received</h2>' + (all.length ? '<table class="ac-mini"><thead><tr><th>Paid on</th><th>Client</th><th>Amount</th><th>Active until</th></tr></thead><tbody>' + all.map(p => '<tr><td>' + fmtDate(p.paidOn) + '</td><td>' + esc(p.name) + '</td><td>' + money(p.amount, p.currency) + '</td><td>' + fmtDate(p.periodEnd) + '</td></tr>').join('') + '</tbody></table>' : '<p class="ac-soft">Payments you record will be listed here.</p>') + '</section>';
  }

  async function loadTickets() { tickets = (await ctx.api('/api/admin/platform/tickets')).tickets; }

  function drawSupport() {
    if (!tickets) return '<div class="ac-loading"><span class="spinner"></span></div>';
    const rows = tickets.map(t => '<button type="button" class="ac-ticket ' + (t.unread ? 'unread' : '') + (openTicket?.id === t.id ? ' active' : '') + '" data-ac="ticket" data-id="' + esc(t.id) + '"><strong>' + esc(t.subject) + '</strong><span>' + esc(t.companyName) + ' · ' + esc(t.displayName) + '</span><small>' + (t.phone ? '📞 ' + esc(t.phone) + ' · ' : '') + ago(t.updatedAt) + ' · ' + (t.status === 'open' ? 'Open' : 'Closed') + '</small></button>').join('');
    const detail = !openTicket ? '<div class="ac-empty">Pick a message on the left to read it and reply. New messages are also emailed to ' + esc(snapshot.settings.supportEmail) + '.</div>'
      : '<div class="ac-thread"><header><div><h3>' + esc(openTicket.subject) + '</h3><p>' + esc(openTicket.companyName) + ' · ' + esc(openTicket.displayName) + ' (' + esc(openTicket.username) + ')' + (openTicket.phone ? ' · <a href="tel:' + esc(openTicket.phone.replace(/[^+\d]/g, '')) + '">' + esc(openTicket.phone) + '</a>' : '') + (openTicket.email ? ' · ' + esc(openTicket.email) : '') + '</p>' + (openTicket.page ? '<small>Reported from ' + esc(openTicket.page) + '</small>' : '') + '</div><button class="button" type="button" data-ac="ticket-status" data-id="' + esc(openTicket.id) + '" data-status="' + (openTicket.status === 'open' ? 'closed' : 'open') + '">' + (openTicket.status === 'open' ? 'Mark as solved' : 'Reopen') + '</button></header>'
        + '<div class="ac-msgs">' + openTicket.messages.map(m => '<div class="ac-msg ' + m.sender + '"><b>' + esc(m.senderName) + '</b><span>' + fmtTime(m.createdAt) + '</span><p>' + esc(m.body) + '</p>' + (m.image ? '<a href="' + m.image + '" target="_blank" rel="noopener"><img src="' + m.image + '" alt="Screenshot sent with the message"></a>' : '') + '</div>').join('') + '</div>'
        + '<form class="ac-reply" data-ac-form="reply" data-id="' + esc(openTicket.id) + '"><label>Your reply<textarea name="message" rows="3" maxlength="4000" required placeholder="Write your answer to the client…"></textarea></label><button class="button primary" type="submit">Send reply</button></form></div>';
    return '<div class="ac-support"><div class="ac-tickets">' + (rows || '<div class="ac-empty">No messages yet. When a client reports a problem it appears here and is emailed to you.</div>') + '</div><div class="ac-ticket-detail">' + detail + '</div></div>';
  }

  function drawSettings() {
    const s = snapshot.settings;
    return '<form class="ac-settings" data-ac-form="settings"><div class="ac-box"><h3>Paid package</h3><p class="ac-muted">Shown to clients whose account is on the Paid package. Free accounts never see any payment message.</p><div class="ac-grid"><label>Monthly fee<input name="fee" type="number" min="0" step="0.01" value="' + esc(s.fee) + '" required></label><label>Currency<input name="currency" value="' + esc(s.currency) + '" maxlength="3" required></label><label>Remind again every (minutes)<input name="reminderMinutes" type="number" min="1" max="1440" value="' + esc(s.reminderMinutes) + '" required></label></div></div>'
      + '<div class="ac-box"><h3>When 30 days are over</h3><p class="ac-muted">The payment message appears by itself. The client can still make a few documents, then new ones stop until you record a payment. Saved records are never touched.</p><div class="ac-grid"><label>Quotations still allowed<input name="dueQuoteLimit" type="number" min="0" max="100000" value="' + esc(s.dueQuoteLimit) + '" required></label><label>Invoices still allowed<input name="dueInvoiceLimit" type="number" min="0" max="100000" value="' + esc(s.dueInvoiceLimit) + '" required></label><label>Put on hold after this many unpaid days (0 = never)<input name="autoHoldDays" type="number" min="0" max="365" value="' + esc(s.autoHoldDays) + '" required></label></div></div>'
      + '<div class="ac-box"><h3>Where clients pay</h3><div class="ac-grid"><label>Bank name<input name="bankName" value="' + esc(s.bankName) + '" maxlength="80"></label><label>Branch<input name="bankBranch" value="' + esc(s.bankBranch) + '" maxlength="80"></label><label>Account number<input name="bankAccountNumber" value="' + esc(s.bankAccountNumber) + '" maxlength="40"></label><label>Account holder<input name="bankAccountHolder" value="' + esc(s.bankAccountHolder) + '" maxlength="100"></label></div><label>Extra message (optional)<textarea name="payMessage" rows="2" maxlength="400" placeholder="e.g. Please send the bank slip on WhatsApp after paying.">' + esc(s.payMessage) + '</textarea></label></div>'
      + '<div class="ac-box"><h3>Your contact details</h3><div class="ac-grid"><label>WhatsApp number (with country code)<input name="whatsapp" inputmode="tel" value="' + esc(s.whatsapp) + '" placeholder="94771234567" maxlength="20"></label><label>Email for support messages<input name="supportEmail" type="email" value="' + esc(s.supportEmail) + '" required maxlength="120"></label></div><p class="ac-muted">The WhatsApp number appears on the payment reminder and on the “account on hold” screen. New support messages are emailed to the address above.</p></div>'
      + '<div class="ac-box"><h3>Festive sign-in page</h3><p class="ac-muted">Decorates only the sign-in page: Christmas shows snow, Santa and a hat on the logo; New Year shows fireworks and the new year number; Sinhala &amp; Tamil New Year shows the sun, flowers and an oil lamp; Vesak shows lanterns. “Follow the calendar” switches automatically (Christmas 1–26 Dec, New Year 27 Dec–7 Jan, Avurudu 8–20 Apr).</p><div class="ac-grid"><label>Theme<select name="themeMode">' + [['auto','Follow the calendar'],['off','Off – plain sign-in page'],['christmas','Christmas'],['newyear','New Year (shows next year in December)'],['avurudu','Sinhala &amp; Tamil New Year'],['vesak','Vesak']].map(o => '<option value="' + o[0] + '"' + (s.themeMode === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label><label>Stop showing after (optional)<input name="themeUntil" type="date" value="' + esc(s.themeUntil) + '"></label><label>Own greeting (optional)<input name="themeGreeting" maxlength="90" value="' + esc(s.themeGreeting) + '" placeholder="Leave empty for the standard greeting"></label></div><p class="ac-muted">Preview without changing anything: open <b>/?theme=christmas</b>, <b>/?theme=newyear</b>, <b>/?theme=avurudu</b> or <b>/?theme=vesak</b> while signed out.</p></div>'
      + '<div class="ac-box"><h3>App download links</h3><p class="ac-muted">Shown on the Download page. The Android link can be your Google Play test link. Add an iPhone link (TestFlight or App Store) when you have one; until then iPhone users see the “Add to Home Screen” steps.</p><div class="ac-grid"><label>Android (Google Play) link<input name="playUrl" type="url" maxlength="300" value="' + esc(s.playUrl) + '" placeholder="https://play.google.com/…"></label><label>iPhone (TestFlight / App Store) link<input name="iosUrl" type="url" maxlength="300" value="' + esc(s.iosUrl) + '" placeholder="https://testflight.apple.com/…"></label></div></div>'
      + '<button class="button primary" type="submit">Save settings</button></form>';
  }

  function drawBackups() {
    const pb = snapshot.platformBackups;
    return '<div class="ac-box"><h3>Platform accounts backup</h3><p class="ac-muted">A copy of the list of businesses, users and settings (not their invoices). ' + (pb.count ? pb.count + ' saved · latest ' + fmtTime(pb.latestAt) + '.' : 'No copy saved yet.') + ' The last 30 are kept in private server storage.</p><button class="button primary" type="button" data-ac="platform-backup">Back up platform accounts now</button></div>'
      + '<div class="ac-box"><h3>Company backups</h3><p class="ac-muted">Each business is backed up automatically after changes. Use “Back up now” to take an extra copy of one business. The data itself is never downloaded or opened here.</p><table class="ac-mini"><thead><tr><th>Business</th><th>Copies kept</th><th>Latest</th><th></th></tr></thead><tbody>' + snapshot.companies.map(c => '<tr><td>' + esc(c.name) + '</td><td>' + c.backups.count + '</td><td>' + (c.backups.latestAt ? fmtTime(c.backups.latestAt) : 'Never') + '</td><td><button class="button small" type="button" data-ac="backup" data-id="' + esc(c.id) + '">Back up now</button></td></tr>').join('') + '</tbody></table></div>'
      + '<div class="ac-box"><h3>Deleting accounts</h3><p class="ac-muted">' + esc(snapshot.deletionNote) + '</p></div>';
  }

  function draw() {
    const scroll = window.scrollY, c = tab === 'clients' && openClient ? byId(openClient) : null;
    if (tab === 'clients' && openClient && !c) openClient = null;
    document.querySelectorAll('.admin-tabs [data-tab]').forEach(b => { const on = b.dataset.tab === 'ac-' + tab; b.classList.toggle('active', on); if (b.dataset.tab === 'ac-support') b.innerHTML = 'Messages' + (snapshot.stats.unreadTickets ? ' <b>' + snapshot.stats.unreadTickets + '</b>' : ''); });
    ctx.panel.innerHTML = c ? drawClient(c) : tab === 'home' ? drawHome() : tab === 'clients' ? drawClients() : tab === 'payments' ? drawPayments() : tab === 'support' ? drawSupport() : tab === 'settings' ? drawSettings() : drawBackups();
    wire(); window.scrollTo(0, scroll);
  }

  const byId = id => snapshot.companies.find(c => c.id === id);
  const whenField = (label, choices, chosen = choices[0][0], name = 'when') => '<fieldset class="ac-when"><legend>' + label + '</legend>' + choices.map(([value, text]) => '<label><input type="radio" name="' + name + '" value="' + value + '"' + (value === chosen ? ' checked' : '') + '><span>' + text + '</span></label>').join('') + '</fieldset>';
  const passwordField = '<label>Your administrator password<input name="password" type="password" required autocomplete="current-password"></label>';

  function wire() {
    const panel = ctx.panel;
    const search = panel.querySelector('#acSearch');
    if (search) { search.oninput = () => { filter.q = search.value; const pos = search.selectionStart; draw(); const again = panel.querySelector('#acSearch'); again.focus(); again.setSelectionRange(pos, pos); }; }
    panel.querySelectorAll('[data-ac-form]').forEach(form => form.addEventListener('submit', async event => {
      event.preventDefault(); const data = Object.fromEntries(new FormData(form)), kind = form.dataset.acForm, button = form.querySelector('[type=submit]');
      button.disabled = true;
      try {
        if (kind === 'settings') { snapshot = await ctx.api('/api/admin/platform/settings', 'PUT', data); draw(); ctx.toast('Settings saved.'); }
        if (kind === 'reply') { await ctx.api('/api/admin/platform/tickets/' + form.dataset.id + '/reply', 'POST', {message: data.message}); openTicket = await ctx.api('/api/admin/platform/tickets/' + form.dataset.id); await loadTickets(); draw(); ctx.toast('Reply sent.'); }
      } catch (error) { ctx.toast(error.message, true); button.disabled = false; }
    }));
    panel.onclick = async event => {
      const showButton = event.target.closest('[data-ac-show]');
      if (showButton) { filter.show = showButton.dataset.acShow; draw(); return; }
      const tabButton = event.target.closest('[data-ac-tab]');
      if (tabButton) { tab = tabButton.dataset.acTab; openClient = null; if (tab === 'support') { try { await loadTickets(); } catch (error) { ctx.toast(error.message, true); } } draw(); return; }
      const button = event.target.closest('[data-ac]'); if (!button || button.disabled) return;
      const action = button.dataset.ac, id = button.dataset.id, c = id ? byId(id) : null;
      try {
        if (action === 'open') { tab = 'clients'; openClient = id; draw(); window.scrollTo(0, 0); return; }
        if (action === 'back') { openClient = null; draw(); window.scrollTo(0, 0); return; }
        if (action === 'platform-backup') { button.disabled = true; const r = await ctx.api('/api/admin/platform/backup', 'POST', {}); await reload(); ctx.toast('Saved ' + r.fileName); return; }
        if (action === 'ticket') { openTicket = await ctx.api('/api/admin/platform/tickets/' + id); await loadTickets(); snapshot = await ctx.api('/api/admin/platform'); draw(); return; }
        if (action === 'ticket-status') { await ctx.api('/api/admin/platform/tickets/' + id + '/status', 'POST', {status: button.dataset.status}); openTicket = await ctx.api('/api/admin/platform/tickets/' + id); await loadTickets(); draw(); return; }
        if (!c) return;
        if (action === 'backup') { button.disabled = true; await call(id, {action: 'backup'}); return; }
        if (action === 'unfreeze') { button.disabled = true; await call(id, {action: 'unfreeze'}); return; }
        if (action === 'cancel-schedule') { button.disabled = true; await call(id, {action: 'cancel-schedule'}); return; }
        if (action === 'unblock') { button.disabled = true; await call(id, {action: 'unblock'}); return; }
        if (action === 'plan') return ctx.showForm('Package for ' + c.name, 'Account number ' + c.accountNumber, '<div class="ac-choices"><label class="ac-choice"><input type="radio" name="plan" value="free" ' + (c.plan === 'free' ? 'checked' : '') + '><span><strong>Free</strong><small>No payment messages. Every new account starts here.</small></span></label><label class="ac-choice"><input type="radio" name="plan" value="paid" ' + (c.plan === 'paid' ? 'checked' : '') + '><span><strong>Paid, ' + money(snapshot.settings.fee, snapshot.settings.currency) + ' for 30 days</strong><small>The client sees a large payment reminder every ' + snapshot.settings.reminderMinutes + ' minutes (they can skip it) until you record their payment.</small></span></label></div>', async form => { await call(id, {action: 'set-plan', plan: form.plan}); }, {submit: 'Save package'});
        if (action === 'paid') return ctx.showForm('Record a payment', c.name + ', account number ' + c.accountNumber, '<div class="form-grid two-column"><label>Months paid (30 days each)<input name="months" type="number" min="1" max="24" value="1" required></label><label>Amount received (' + snapshot.settings.currency + ')<input name="amount" type="number" min="0" step="0.01" value="' + snapshot.settings.fee + '" required></label></div><label>Note (optional)<input name="note" maxlength="200" placeholder="Bank slip reference"></label><p class="ac-muted">The account becomes active straight away. Any hold, block or timed change is removed. ' + (c.billingState === 'paid' ? 'The new days are added after ' + fmtDate(c.paidUntil) : 'The 30 days start today') + '.</p>', async form => { await call(id, {action: 'mark-paid', months: form.months, amount: form.amount, note: form.note}); }, {submit: 'Record payment'});
        if (action === 'freeze' || action === 'block') return ctx.showForm((action === 'block' ? 'Block ' : 'Put on hold: ') + c.name, action === 'block' ? 'Everyone in this business is signed out and cannot sign in.' : 'They see your payment details and cannot work until you open the account again.', whenField('When should this happen?', [['0', 'Now'], ['60', 'In 1 hour'], ['1440', 'In 24 hours'], ['2880', 'In 48 hours'], ['10080', 'In 7 days'], ['date', 'On a date']]) + '<label class="ac-date">Date and time<input name="at" type="datetime-local"></label><label>Reason, only you see it (optional)<input name="reason" maxlength="300" placeholder="Payment for December not received"></label>', async form => {
          if (form.when === '0') return call(id, {action, reason: form.reason});
          if (form.when === 'date' && !form.at) throw new Error('Choose the date and time.');
          await call(id, {action: 'schedule', what: action, reason: form.reason, ...(form.when === 'date' ? {at: new Date(form.at).toISOString()} : {minutes: form.when})});
        }, {submit: action === 'block' ? 'Block account' : 'Put on hold'});
        if (action === 'quota') return ctx.showForm('Document limits', c.name, '<p class="ac-muted">For clients who have not paid. A recorded payment lifts these limits for its 30 days. Leave a box empty for no limit. The count starts again on the 1st of each month.</p><div class="form-grid two-column"><label>Quotations and estimates each month<input name="quoteLimit" type="number" min="0" max="100000" value="' + (c.quoteLimit ?? '') + '" placeholder="No limit"></label><label>Invoices each month<input name="invoiceLimit" type="number" min="0" max="100000" value="' + (c.invoiceLimit ?? '') + '" placeholder="No limit"></label></div>', async form => { await call(id, {action: 'set-quota', quoteLimit: form.quoteLimit, invoiceLimit: form.invoiceLimit}); }, {submit: 'Save limits'});
        if (action === 'interface') return ctx.showForm('Interface for ' + c.name, 'Choose what the users of this business can see.', '<div class="ac-choices">' + Object.entries(MODES).map(([key, [name, text]]) => '<label class="ac-choice"><input type="radio" name="interface" value="' + key + '" ' + (c.interface === key ? 'checked' : '') + '><span><strong>' + name + '</strong><small>' + text + '</small></span></label>').join('') + '</div><p class="ac-muted">Features outside the chosen interface are also blocked on the server, not only hidden.</p>', async form => { await call(id, {action: 'set-interface', interface: form.interface}); }, {submit: 'Save interface'});
        if (action === 'note') return ctx.showForm('Private note', c.name, '<label>Only you can see this note<textarea name="note" rows="4" maxlength="500">' + esc(c.note) + '</textarea></label>', async form => { await call(id, {action: 'note', note: form.note}); }, {submit: 'Save note'});
        if (action === 'limits') return ctx.showForm('Users & features', c.name, '<label>Maximum users<input name="userLimit" type="number" min="1" max="500" value="' + c.userLimit + '" required></label><fieldset class="ac-modules"><legend>Features</legend>' + Object.keys(c.modules).map(m => '<label><input type="checkbox" name="mod_' + esc(m) + '" ' + (c.modules[m] ? 'checked' : '') + '> ' + esc(m.replaceAll('_', ' ')) + '</label>').join('') + '</fieldset>', async form => { const modules = {}; for (const m of Object.keys(c.modules)) modules[m] = !!document.querySelector('#modalForm [name="mod_' + m + '"]')?.checked; await call(id, {action: 'set-limits', userLimit: form.userLimit, modules}); }, {submit: 'Save'});
        if (action === 'ban') return ctx.showForm('Ban ' + c.name, 'Users are signed out immediately and cannot sign in until the ban is removed.', '<label>Reason<input name="reason" maxlength="300" required></label>' + passwordField, async form => { await call(id, {action: 'ban', reason: form.reason, password: form.password}); }, {submit: 'Ban account'});
        if (action === 'unban') return ctx.showForm('Remove the ban', c.name, '<p>The account becomes active again.</p>' + passwordField, async form => { await call(id, {action: 'unban', password: form.password}); }, {submit: 'Remove ban'});
        if (action === 'delete') return ctx.showForm('Delete ' + c.name, 'Everything is erased from the server at the deadline to free cloud space.', '<div class="ac-alert"><strong>Blocked now, erased automatically at the deadline.</strong><p>' + esc(snapshot.deletionNote) + '</p></div>' + whenField('Erase everything after', [['5m', '5 minutes'], ['1h', '1 hour'], ['24h', '24 hours'], ['48h', '48 hours']], '48h', 'delay') + '<label>Type the exact business name to confirm<input name="confirmName" required autocomplete="off" placeholder="' + esc(c.name) + '"></label>' + passwordField, async form => { await call(id, {action: 'schedule-delete', delay: form.delay, confirmName: form.confirmName, password: form.password}); }, {submit: 'Schedule deletion'});
        if (action === 'cancel-delete') return ctx.showForm('Cancel the deletion', c.name, '<p>The account returns to the state it had before deletion was scheduled.</p>' + passwordField, async form => { await call(id, {action: 'cancel-delete', password: form.password}); }, {submit: 'Cancel deletion'});
      } catch (error) { ctx.toast(error.message, true); button.disabled = false; }
    };
  }
})();
