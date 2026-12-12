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
  let ctx = null, snapshot = null, tab = 'accounts', filter = {q: '', status: 'all', plan: 'all'}, tickets = null, openTicket = null, working = false;

  window.InvoiceyPlatformAdmin = {async load(panel, helpers) {
    ctx = {panel, ...helpers};
    panel.classList.add('ac-root');
    panel.innerHTML = '<div class="ac-loading"><span class="spinner"></span> Loading the control console…</div>';
    try { snapshot = await ctx.api('/api/admin/platform'); } catch (error) { panel.innerHTML = '<div class="empty-row">' + ctx.esc(error.message) + '</div>'; return; }
    if (tab === 'support') await loadTickets();
    draw();
  }};

  const esc = value => ctx.esc(value ?? '');
  const reload = async () => { snapshot = await ctx.api('/api/admin/platform'); if (tab === 'support') await loadTickets(); draw(); };
  const call = async (id, body, success) => {
    if (working) return; working = true;
    try { const result = await ctx.api('/api/admin/platform/companies/' + encodeURIComponent(id) + '/action', 'POST', body); await reload(); ctx.toast(success || result.message || 'Done.'); }
    finally { working = false; }
  };

  function chips(c) {
    const out = [];
    const add = (cls, text) => out.push('<span class="ac-chip ac-' + cls + '">' + text + '</span>');
    if (c.status === 'deleting') add('bad', 'Deletion scheduled');
    else if (c.status === 'banned') add('bad', 'Banned');
    else if (c.status === 'blocked') add('warn', 'Blocked');
    else add('good', 'Active');
    if (c.frozen) add('bad', 'On hold');
    if (c.plan === 'free') add('muted', 'Free · unlimited');
    else if (c.billingState === 'due') add('warn', 'Payment due');
    else add('good', 'Paid until ' + fmtDate(c.paidUntil));
    add('info', MODES[c.interface]?.[0] || 'Full access');
    return out.join('');
  }

  function stat(label, value, hint, cls = '') { return '<div class="ac-stat ' + cls + '"><span>' + label + '</span><strong>' + value + '</strong>' + (hint ? '<small>' + hint + '</small>' : '') + '</div>'; }

  function drawHeader() {
    const s = snapshot.stats, st = snapshot.settings;
    return '<div class="ac-head"><div><h2>Control console</h2><p>Packages, payments, account access, support messages and backups for every business on this site. Business records stay private.</p></div><div class="ac-head-actions"><button class="button" type="button" data-ac="refresh">Refresh</button><button class="button primary" type="button" data-action="new-business">Add business</button></div></div>'
      + '<div class="ac-stats">' + stat('Businesses', s.companies, s.users + ' active users')
      + stat('Paid package', s.paid, s.paid ? 'About ' + money(s.expectedMonthly, st.currency) + ' / month' : 'All accounts are on Free')
      + stat('Payment due', s.due, s.due ? 'Waiting for payment' : 'Nobody owes', s.due ? 'warn' : '')
      + stat('On hold', s.frozen, s.frozen ? 'Cannot work until approved' : 'No holds', s.frozen ? 'bad' : '')
      + stat('Blocked / banned', s.blocked + s.banned, s.deleting ? s.deleting + ' pending deletion' : 'None pending deletion')
      + stat('Messages', s.unreadTickets, s.openTickets + ' open', s.unreadTickets ? 'warn' : '') + '</div>'
      + '<div class="ac-tabs" role="tablist">' + [['accounts', 'Accounts'], ['support', 'Support messages' + (s.unreadTickets ? ' <b>' + s.unreadTickets + '</b>' : '')], ['settings', 'Package & contact settings'], ['backups', 'Backups']].map(([k, label]) => '<button type="button" role="tab" class="ac-tab ' + (tab === k ? 'active' : '') + '" data-ac-tab="' + k + '">' + label + '</button>').join('') + '</div>';
  }

  function matches(c) {
    const q = filter.q.trim().toLowerCase();
    if (q && ![c.name, c.accountNumber, c.phone, c.contactEmail, ...c.members.map(u => u.username + ' ' + u.displayName + ' ' + u.email)].join(' ').toLowerCase().includes(q)) return false;
    if (filter.status === 'attention' && !(c.frozen || c.billingState === 'due' || c.status !== 'active' || c.unreadTickets)) return false;
    if (['active', 'blocked', 'banned', 'deleting'].includes(filter.status) && c.status !== filter.status) return false;
    if (filter.status === 'frozen' && !c.frozen) return false;
    if (filter.status === 'due' && c.billingState !== 'due') return false;
    if (filter.plan !== 'all' && c.plan !== filter.plan) return false;
    return true;
  }

  function accountCard(c) {
    const members = c.members.map(u => '<li><strong>' + esc(u.displayName || u.username) + '</strong> <span>' + esc(u.username) + ' · ' + esc(u.role.replaceAll('_', ' ')) + (u.active && u.membershipActive ? '' : ' · inactive') + '</span>' + (u.email ? '<small>' + esc(u.email) + (u.emailVerified ? '' : ' (not verified)') + '</small>' : '') + '</li>').join('') || '<li>No linked users.</li>';
    const pays = c.payments.length ? '<table class="ac-mini"><thead><tr><th>Paid on</th><th>Amount</th><th>Covers until</th><th>By</th></tr></thead><tbody>' + c.payments.map(p => '<tr><td>' + fmtDate(p.paidOn) + '</td><td>' + money(p.amount, p.currency) + '</td><td>' + fmtDate(p.periodEnd) + '</td><td>' + esc(p.recordedBy) + '</td></tr>').join('') + '</tbody></table>' : '<p class="ac-muted">No payments recorded yet.</p>';
    const deleting = c.deletion ? '<div class="ac-alert"><strong>Permanent deletion ' + (c.deletion.state === 'scheduled' ? 'erases everything at ' + fmtTime(c.deletion.dueAt) : c.deletion.state === 'failed' ? 'will retry automatically' : c.deletion.state) + '</strong><p>The account is blocked. ' + (['scheduled', 'failed'].includes(c.deletion.state) ? 'You can still cancel.' : 'It can no longer be cancelled.') + (c.reason && c.deletion.state === 'failed' ? ' ' + esc(c.reason) : '') + '</p>' + (['scheduled', 'failed'].includes(c.deletion.state) ? '<button class="button" type="button" data-ac="cancel-delete" data-id="' + esc(c.id) + '">Cancel deletion</button>' : '') + '</div>' : '';
    const buttons = c.deletion ? '' : '<div class="ac-actions">'
      + '<button class="button" type="button" data-ac="plan" data-id="' + esc(c.id) + '">Package</button>'
      + (c.plan === 'paid' ? '<button class="button primary" type="button" data-ac="paid" data-id="' + esc(c.id) + '">Record payment</button>' : '')
      + (c.frozen ? '<button class="button primary" type="button" data-ac="unfreeze" data-id="' + esc(c.id) + '">Approve & unfreeze</button>' : '<button class="button" type="button" data-ac="freeze" data-id="' + esc(c.id) + '">Put on hold</button>')
      + '<button class="button" type="button" data-ac="interface" data-id="' + esc(c.id) + '">Interface</button>'
      + '<button class="button" type="button" data-ac="backup" data-id="' + esc(c.id) + '">Back up now</button>'
      + '<details class="ac-more"><summary class="button">More</summary><div class="ac-more-menu">'
      + (c.status === 'banned' ? '<button type="button" data-ac="unban" data-id="' + esc(c.id) + '">Remove ban</button>' : c.status === 'blocked' ? '<button type="button" data-ac="unblock" data-id="' + esc(c.id) + '">Unblock account</button>' : '<button type="button" data-ac="block" data-id="' + esc(c.id) + '">Block account</button>')
      + (c.status !== 'banned' ? '<button type="button" data-ac="ban" data-id="' + esc(c.id) + '">Ban account…</button>' : '')
      + '<button type="button" data-ac="limits" data-id="' + esc(c.id) + '">Users & features…</button><button type="button" data-ac="note" data-id="' + esc(c.id) + '">Private note…</button>'
      + '<button type="button" class="danger" data-ac="delete" data-id="' + esc(c.id) + '">Delete account…</button></div></details></div>';
    return '<article class="ac-card" data-id="' + esc(c.id) + '"><header><div class="ac-title"><h3>' + esc(c.name) + '</h3><span class="ac-number" title="Account number the client quotes when paying">' + esc(c.accountNumber) + '</span></div><div class="ac-chips">' + chips(c) + '</div></header>'
      + '<div class="ac-contact"><span>📞 ' + (c.phone ? '<a href="tel:' + esc(c.phone.replace(/[^+\d]/g, '')) + '">' + esc(c.phone) + '</a>' : '<em>No phone number saved</em>') + '</span><span>✉ ' + (c.contactEmail ? esc(c.contactEmail) : '<em>No company email</em>') + '</span><span>👥 ' + c.userCount + ' / ' + c.userLimit + ' users</span><span>🕑 Last active ' + ago(c.lastActiveAt) + '</span><span>🗄 ' + (c.backups.count ? c.backups.count + ' backups · latest ' + ago(c.backups.latestAt) : 'No backups yet') + '</span><span>Joined ' + fmtDate(c.createdAt) + '</span></div>'
      + (c.reason && c.frozen ? '<p class="ac-reason">Hold reason: ' + esc(c.reason) + '</p>' : '') + (c.note ? '<p class="ac-note">📝 ' + esc(c.note) + '</p>' : '') + deleting + buttons
      + '<details class="ac-details"><summary>Users, payments and history</summary><div class="ac-two"><div><h4>Users</h4><ul class="ac-users">' + members + '</ul></div><div><h4>Payments</h4>' + pays + '</div></div></details></article>';
  }

  function drawAccounts() {
    const list = snapshot.companies.filter(matches);
    return '<div class="ac-filters"><label>Find an account<input type="search" id="acSearch" value="' + esc(filter.q) + '" placeholder="Name, account number, phone, email or username" autocomplete="off"></label>'
      + '<label>Show<select id="acStatus">' + [['all', 'All accounts'], ['attention', 'Needs attention'], ['active', 'Active'], ['due', 'Payment due'], ['frozen', 'On hold'], ['blocked', 'Blocked'], ['banned', 'Banned'], ['deleting', 'Pending deletion']].map(([v, l]) => '<option value="' + v + '"' + (filter.status === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>'
      + '<label>Package<select id="acPlan">' + [['all', 'Free and paid'], ['free', 'Free'], ['paid', 'Paid']].map(([v, l]) => '<option value="' + v + '"' + (filter.plan === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label></div>'
      + '<p class="ac-count">' + list.length + ' of ' + snapshot.companies.length + ' accounts</p><div class="ac-list">' + (list.map(accountCard).join('') || '<div class="ac-empty">No account matches. Try a different search.</div>') + '</div>';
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
    const scroll = window.scrollY;
    ctx.panel.innerHTML = drawHeader() + '<div class="ac-body">' + (tab === 'accounts' ? drawAccounts() : tab === 'support' ? drawSupport() : tab === 'settings' ? drawSettings() : drawBackups()) + '</div>';
    wire(); window.scrollTo(0, scroll);
  }

  const byId = id => snapshot.companies.find(c => c.id === id);
  const passwordField = '<label>Your administrator password<input name="password" type="password" required autocomplete="current-password"></label>';

  function wire() {
    const panel = ctx.panel;
    const search = panel.querySelector('#acSearch');
    if (search) { search.oninput = () => { filter.q = search.value; const pos = search.selectionStart; draw(); const again = panel.querySelector('#acSearch'); again.focus(); again.setSelectionRange(pos, pos); }; }
    panel.querySelector('#acStatus')?.addEventListener('change', e => { filter.status = e.target.value; draw(); });
    panel.querySelector('#acPlan')?.addEventListener('change', e => { filter.plan = e.target.value; draw(); });
    panel.querySelectorAll('[data-ac-form]').forEach(form => form.addEventListener('submit', async event => {
      event.preventDefault(); const data = Object.fromEntries(new FormData(form)), kind = form.dataset.acForm, button = form.querySelector('[type=submit]');
      button.disabled = true;
      try {
        if (kind === 'settings') { snapshot = await ctx.api('/api/admin/platform/settings', 'PUT', data); draw(); ctx.toast('Settings saved.'); }
        if (kind === 'reply') { await ctx.api('/api/admin/platform/tickets/' + form.dataset.id + '/reply', 'POST', {message: data.message}); openTicket = await ctx.api('/api/admin/platform/tickets/' + form.dataset.id); await loadTickets(); draw(); ctx.toast('Reply sent.'); }
      } catch (error) { ctx.toast(error.message, true); button.disabled = false; }
    }));
    panel.onclick = async event => {
      const tabButton = event.target.closest('[data-ac-tab]');
      if (tabButton) { tab = tabButton.dataset.acTab; if (tab === 'support') { try { await loadTickets(); } catch (error) { ctx.toast(error.message, true); } } draw(); return; }
      const button = event.target.closest('[data-ac]'); if (!button || button.disabled) return;
      const action = button.dataset.ac, id = button.dataset.id, c = id ? byId(id) : null;
      try {
        if (action === 'refresh') { button.disabled = true; await reload(); return; }
        if (action === 'platform-backup') { button.disabled = true; const r = await ctx.api('/api/admin/platform/backup', 'POST', {}); await reload(); ctx.toast('Saved ' + r.fileName); return; }
        if (action === 'ticket') { openTicket = await ctx.api('/api/admin/platform/tickets/' + id); await loadTickets(); snapshot = await ctx.api('/api/admin/platform'); draw(); return; }
        if (action === 'ticket-status') { await ctx.api('/api/admin/platform/tickets/' + id + '/status', 'POST', {status: button.dataset.status}); openTicket = await ctx.api('/api/admin/platform/tickets/' + id); await loadTickets(); draw(); return; }
        if (!c) return;
        if (action === 'backup') { button.disabled = true; await call(id, {action: 'backup'}); return; }
        if (action === 'unfreeze') { button.disabled = true; await call(id, {action: 'unfreeze'}); return; }
        if (action === 'block') { button.disabled = true; await call(id, {action: 'block'}); return; }
        if (action === 'unblock') { button.disabled = true; await call(id, {action: 'unblock'}); return; }
        if (action === 'plan') return ctx.showForm('Package for ' + c.name, 'Account number ' + c.accountNumber, '<div class="ac-choices"><label class="ac-choice"><input type="radio" name="plan" value="free" ' + (c.plan === 'free' ? 'checked' : '') + '><span><strong>Free</strong><small>Unlimited use. No payment messages. This is the default for every new account.</small></span></label><label class="ac-choice"><input type="radio" name="plan" value="paid" ' + (c.plan === 'paid' ? 'checked' : '') + '><span><strong>Paid · ' + money(snapshot.settings.fee, snapshot.settings.currency) + ' per month</strong><small>The client sees a large payment reminder every ' + snapshot.settings.reminderMinutes + ' minutes (they can skip it) until you record their payment.</small></span></label></div>', async form => { await call(id, {action: 'set-plan', plan: form.plan}); }, {submit: 'Save package'});
        if (action === 'paid') return ctx.showForm('Record a payment', c.name + ' · ' + c.accountNumber, '<div class="form-grid two-column"><label>Months paid<input name="months" type="number" min="1" max="24" value="1" required></label><label>Amount received (' + snapshot.settings.currency + ')<input name="amount" type="number" min="0" step="0.01" value="' + snapshot.settings.fee + '" required></label></div><label>Note (optional)<input name="note" maxlength="200" placeholder="Bank slip reference"></label><p class="ac-muted">This approves the account, removes any hold and covers the months you enter' + (c.paidUntil && c.billingState === 'paid' ? ' after the current paid-until date (' + fmtDate(c.paidUntil) + ')' : ' starting today') + '.</p>', async form => { await call(id, {action: 'mark-paid', months: form.months, amount: form.amount, note: form.note}); }, {submit: 'Approve & record'});
        if (action === 'freeze') return ctx.showForm('Put ' + c.name + ' on hold', 'The users cannot work until you approve the account again.', '<p class="ac-muted">They will see a screen with your WhatsApp number, their account number ' + esc(c.accountNumber) + ' and the payment instructions from your settings.</p><label>Reason shown internally (optional)<input name="reason" maxlength="300" placeholder="Payment for December not received"></label>', async form => { await call(id, {action: 'freeze', reason: form.reason}); }, {submit: 'Put on hold'});
        if (action === 'interface') return ctx.showForm('Interface for ' + c.name, 'Choose what the users of this business can see.', '<div class="ac-choices">' + Object.entries(MODES).map(([key, [name, text]]) => '<label class="ac-choice"><input type="radio" name="interface" value="' + key + '" ' + (c.interface === key ? 'checked' : '') + '><span><strong>' + name + '</strong><small>' + text + '</small></span></label>').join('') + '</div><p class="ac-muted">Features outside the chosen interface are also blocked on the server, not only hidden.</p>', async form => { await call(id, {action: 'set-interface', interface: form.interface}); }, {submit: 'Save interface'});
        if (action === 'note') return ctx.showForm('Private note', c.name, '<label>Only you can see this note<textarea name="note" rows="4" maxlength="500">' + esc(c.note) + '</textarea></label>', async form => { await call(id, {action: 'note', note: form.note}); }, {submit: 'Save note'});
        if (action === 'limits') return ctx.showForm('Users & features', c.name, '<label>Maximum users<input name="userLimit" type="number" min="1" max="500" value="' + c.userLimit + '" required></label><fieldset class="ac-modules"><legend>Features</legend>' + Object.keys(c.modules).map(m => '<label><input type="checkbox" name="mod_' + esc(m) + '" ' + (c.modules[m] ? 'checked' : '') + '> ' + esc(m.replaceAll('_', ' ')) + '</label>').join('') + '</fieldset>', async form => { const modules = {}; for (const m of Object.keys(c.modules)) modules[m] = !!document.querySelector('#modalForm [name="mod_' + m + '"]')?.checked; await call(id, {action: 'set-limits', userLimit: form.userLimit, modules}); }, {submit: 'Save'});
        if (action === 'ban') return ctx.showForm('Ban ' + c.name, 'Users are signed out immediately and cannot sign in until the ban is removed.', '<label>Reason<input name="reason" maxlength="300" required></label>' + passwordField, async form => { await call(id, {action: 'ban', reason: form.reason, password: form.password}); }, {submit: 'Ban account'});
        if (action === 'unban') return ctx.showForm('Remove the ban', c.name, '<p>The account becomes active again.</p>' + passwordField, async form => { await call(id, {action: 'unban', password: form.password}); }, {submit: 'Remove ban'});
        if (action === 'delete') return ctx.showForm('Delete ' + c.name, 'Everything is erased from the server at the deadline to free cloud space.', '<div class="ac-alert"><strong>Blocked now, erased automatically at the deadline.</strong><p>' + esc(snapshot.deletionNote) + '</p></div><label>Erase everything after<select name="delay"><option value="48h">48 hours (maximum) — recommended</option><option value="24h">24 hours</option><option value="12h">12 hours</option><option value="6h">6 hours</option><option value="1h">1 hour</option><option value="20m">20 minutes</option><option value="10m">10 minutes</option><option value="5m">5 minutes — urgent</option></select></label><label>Type the exact business name to confirm<input name="confirmName" required autocomplete="off" placeholder="' + esc(c.name) + '"></label>' + passwordField, async form => { await call(id, {action: 'schedule-delete', delay: form.delay, confirmName: form.confirmName, password: form.password}); }, {submit: 'Schedule deletion'});
        if (action === 'cancel-delete') return ctx.showForm('Cancel the deletion', c.name, '<p>The account returns to the state it had before deletion was scheduled.</p>' + passwordField, async form => { await call(id, {action: 'cancel-delete', password: form.password}); }, {submit: 'Cancel deletion'});
      } catch (error) { ctx.toast(error.message, true); button.disabled = false; }
    };
  }
})();
