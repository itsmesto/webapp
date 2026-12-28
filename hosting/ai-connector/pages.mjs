// The sign-in and Allow pages shown while a person connects Claude or ChatGPT. No scripts are used.
const h = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STYLE = `body{margin:0;background:#f0f7f3;color:#20382e;font:16px/1.6 system-ui,-apple-system,"Segoe UI","Noto Sans Sinhala",sans-serif}
main{width:min(480px,calc(100% - 28px));margin:32px auto;padding:26px;box-sizing:border-box;background:#fff;border:1px solid #d9e8df;border-radius:18px}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;margin-bottom:18px}.brand img{width:34px;height:34px;border-radius:8px}
h1{margin:0 0 8px;font-size:24px;line-height:1.25;overflow-wrap:anywhere}p{margin:0 0 12px}.si{color:#4a6257;font-size:15px}
label{display:block;font-weight:600;margin:14px 0 4px}input[type=text],input[type=password]{width:100%;box-sizing:border-box;font:inherit;padding:11px 12px;border:1px solid #8fae9f;border-radius:10px;background:#fff;color:inherit}
.choice{display:flex;gap:11px;align-items:flex-start;border:1px solid #c3d8cd;border-radius:12px;padding:12px 14px;margin:10px 0;font-weight:400}.choice input{margin:5px 0 0;width:18px;height:18px;flex:none;accent-color:#117e61}.choice strong{display:block}.choice small{display:block;color:#4a6257;font-size:14px}
.row{display:flex;gap:10px;margin-top:18px}button,.button{flex:1;font:inherit;font-weight:700;padding:12px 16px;border-radius:10px;border:1px solid #117e61;background:#117e61;color:#fff;cursor:pointer;text-align:center;text-decoration:none}button.quiet{background:#fff;color:#0d6a51}
button:focus-visible,input:focus-visible,a:focus-visible{outline:3px solid #f0a92e;outline-offset:2px}
.error{background:#fdecea;border:1px solid #e8a9a2;color:#8a1f14;border-radius:10px;padding:10px 12px}.note{font-size:14px;color:#4a6257;margin-top:16px}a{color:#0d6a51}ul{margin:0 0 12px;padding-left:20px}`;

const page = (title, body, head = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${h(title)} | itsme invoicey</title><link rel="icon" href="/assets/invoicey-badge.png"><style>${STYLE}</style>${head}</head><body><main><div class="brand"><img src="/assets/invoicey-badge.png" alt="">itsme invoicey</div>${body}</main></body></html>`;
const hidden = values => Object.entries(values).map(([key, value]) => `<input type="hidden" name="${h(key)}" value="${h(value)}">`).join('');

export const loginPage = ({ app, params, error = '', username = '' }) => page('Sign in', `<h1>Sign in to connect ${h(app)}</h1>
<p>Use your itsme invoicey username or email. ${h(app)} never sees your password.</p><p class="si" lang="si">ඔබේ itsme invoicey ගිණුමට පිවිසෙන්න. ඔබේ මුරපදය ${h(app)} වෙත නොපෙන්වයි.</p>
${error ? `<p class="error" role="alert">${h(error)}</p>` : ''}
<form method="post" action="/oauth/login">${hidden(params)}<label for="u">Username or email</label><input id="u" name="username" type="text" autocomplete="username" autocapitalize="none" required value="${h(username)}"><label for="p">Password</label><input id="p" name="password" type="password" autocomplete="current-password" required><div class="row"><button type="submit">Sign in</button></div></form>
<p class="note">No account, or forgot your password? <a href="/" target="_blank" rel="noopener">Open itsme invoicey</a>, then come back here.</p>`);

export const allowPage = ({ app, returnTo, company, user, params, csrf, switchUrl }) => page('Allow access', `<h1>Allow ${h(app)} to use ${h(company)}?</h1>
<p>You are signed in as <strong>${h(user)}</strong>. <a href="${h(switchUrl)}">Use another account</a></p><p class="si" lang="si">${h(app)} හට ඔබේ ව්‍යාපාරයේ වාර්තා භාවිත කිරීමට ඉඩ දෙනවාද?</p>
<form method="post" action="/oauth/allow">${hidden(params)}<input type="hidden" name="csrf" value="${h(csrf)}">
<label class="choice"><input type="radio" name="level" value="full" checked><span><strong>Full access</strong><small>See, add, edit and delete your records, and record payments. It can do what you can do in the app.</small></span></label>
<label class="choice"><input type="radio" name="level" value="basic"><span><strong>See and create only</strong><small>See your records and make new ones. No editing, deleting or payments.</small></span></label>
<p class="note">Always kept private: your password, bank details, staff users and backups. You can disconnect at any time in Company Settings, Connect AI.</p>
<p class="note">After you allow, you go back to <strong>${h(returnTo)}</strong>. Continue only if you started this yourself.</p>
<div class="row"><button class="quiet" type="submit" name="decision" value="cancel">Cancel</button><button type="submit" name="decision" value="allow">Allow</button></div></form>`);

export const returnPage = (app, address) => page('Going back', `<h1>Going back to ${h(app)}</h1><p>If nothing happens, press the button.</p><div class="row"><a class="button" href="${h(address)}">Continue</a></div>`, `<meta http-equiv="refresh" content="0;url=${h(address)}">`);

export const messagePage = (title, text) => page(title, `<h1>${h(title)}</h1><p>${h(text)}</p><div class="row"><a class="button" href="/">Open itsme invoicey</a></div>`);
