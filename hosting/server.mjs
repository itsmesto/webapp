import path from 'node:path';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { scryptSync, createHash } from 'node:crypto';
import { deflateRawSync, inflateRawSync, gzip } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as nodeHttp from 'node:http';
import nodemailer from 'nodemailer';
import { createHttpGuard } from './http-security.mjs';
import { createAiConnector } from './ai-connector/index.mjs';
import { runMutation } from './ai-connector/dispatch.mjs';

// The tested Android bundle contains the complete API, SQLite tenancy model,
// authentication, backup/restore and business rules. This wrapper starts the
// same backend for a shared HTTPS host instead of maintaining a second server.
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const physicalDataRoot = path.resolve(process.env.LEDGER_DATA_DIR || path.join(projectRoot, 'data'));
// The bundled runtime uses /app and /data virtual roots. The bridge below
// maps them to the real hosting filesystem paths, avoiding Windows path
// semantics leaking into the portable runtime.
process.env.INVOICEY_ROOT = '/app';
process.env.LEDGER_DATA_DIR = '/data';
process.env.LEDGER_DB = '/data/ledgerly.sqlite';
process.env.INVOICEY_HOSTED = '1';

const dataRoot = physicalDataRoot;
const appRoot = projectRoot;
const preferences = new Map();
const connections = new Map();
let nextHandle = 1;
let emailTransporter;
const smtpPort = Number(process.env.SMTP_PORT || 465);
const testEmailOutbox = process.env.NODE_ENV === 'test' ? process.env.INVOICEY_TEST_EMAIL_OUTBOX : '';
const smtpReady = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD && (process.env.SMTP_FROM || process.env.SMTP_USER));
globalThis.INVOICEY_EMAIL_READY = Boolean(testEmailOutbox || smtpReady);
const deliverEmail = async message => {
  if (testEmailOutbox) {
    fs.appendFileSync(testEmailOutbox, JSON.stringify({...message, attachments: (message.attachments || []).map(file => ({filename: file.filename, contentType: file.contentType, bytes: String(file.content || '').length}))}) + '\n', {encoding:'utf8'});
    return;
  }
  if (!smtpReady) throw new Error('Email sending is not configured.');
  if (!emailTransporter) {
    const secure = process.env.SMTP_SECURE === 'true' || (process.env.SMTP_SECURE !== 'false' && smtpPort === 465);
    emailTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: smtpPort,
      secure,
      auth: {user:process.env.SMTP_USER, pass:process.env.SMTP_PASSWORD},
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 20000
    });
  }
  try {
    const info = await emailTransporter.sendMail({from:process.env.SMTP_FROM || process.env.SMTP_USER, ...message});
    console.log(`[email] sent to ${String(message.to).replace(/^(.).*(@.*)$/, '$1***$2')} response=${String(info?.response || '').slice(0, 120)}`);
  } catch (error) {
    // Never log the password or the code: only what the mail server said.
    console.error(`[email] FAILED to ${String(message.to).replace(/^(.).*(@.*)$/, '$1***$2')} host=${process.env.SMTP_HOST} port=${smtpPort} code=${error?.code || ''} command=${error?.command || ''} responseCode=${error?.responseCode || ''} response=${String(error?.response || error?.message || '').replace(/\s+/g, ' ').slice(0, 300)}`);
    emailTransporter = undefined; // reconnect next time (e.g. after a password change)
    throw error;
  }
};
globalThis.INVOICEY_SEND_EMAIL = async ({to, code, purpose}) => {
  const message = {
    to,
    subject: purpose === 'password-reset' ? 'itsme invoicey password reset code' : purpose === 'email-change' ? 'Verify your itsme invoicey email address' : purpose === 'bank-change' ? 'Approve bank detail changes in itsme invoicey' : purpose === 'admin-login' || purpose === 'admin-setup' ? 'itsme invoicey administrator sign-in code' : 'Verify your itsme invoicey account',
    text: `Your itsme invoicey verification code is ${code}. It expires in 5 minutes. If you did not request this, you can ignore this email.`,
    html: `<p>Your itsme invoicey verification code is:</p><p style="font-size:24px;font-weight:700;letter-spacing:5px">${code}</p><p>It expires in 5 minutes. If you did not request this, you can ignore this email.</p>`
  };
  await deliverEmail(message);
};
// General notifications (support messages, with an optional screenshot attachment).
globalThis.INVOICEY_SEND_MAIL = async ({to, subject, text, html, replyTo, attachments}) => {
  const address = String(to || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(address)) throw new Error('A valid recipient is required.');
  await deliverEmail({to: address, subject: String(subject || 'itsme invoicey').slice(0, 200), text: String(text || ''), html: html ? String(html) : undefined, replyTo: replyTo || undefined, attachments: Array.isArray(attachments) ? attachments.slice(0, 2) : undefined});
};
const nativePath = value => {
  const name = String(value || '');
  if (name === '/data' || name.startsWith('/data/')) return path.join(dataRoot, name.slice(5));
  if (name === '/app' || name.startsWith('/app/')) return path.join(appRoot, name.slice(5));
  return name;
};
// Permanent removal of one company's folder when the platform administrator's deletion deadline passes.
// Only a direct child of <data>/companies may be removed, and never through a symbolic link.
globalThis.INVOICEY_REMOVE_COMPANY_FILES = virtualDir => {
  const target = path.resolve(nativePath(virtualDir));
  const root = path.resolve(dataRoot, 'companies');
  const relative = path.relative(root, target);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative) || relative.includes(path.sep)) throw new Error('Refusing to erase anything outside a company folder.');
  if (!fs.existsSync(target)) return false;
  if (fs.lstatSync(target).isSymbolicLink()) throw new Error('Refusing to erase a symbolic link.');
  fs.rmSync(target, {recursive: true, force: true, maxRetries: 3, retryDelay: 200});
  if (fs.existsSync(target)) throw new Error('The company files could not be fully erased.');
  return true;
};
globalThis.INVOICEY_VALIDATE_BACKUP_PATH = virtualPath => {
  const target = path.resolve(nativePath(virtualPath));
  const relative = path.relative(dataRoot, target);
  if (relative.startsWith('..') || path.isAbsolute(relative)) throw Object.assign(new Error('Hosted backups must remain inside private app storage.'), {status:400});
  let current = dataRoot;
  for (const segment of relative.split(path.sep)) {
    current = path.join(current, segment);
    if (fs.existsSync(current) && fs.lstatSync(current).isSymbolicLink()) throw Object.assign(new Error('Symbolic links cannot be used for hosted company backup folders.'), {status:400});
  }
};
// Previews for connected AI apps (2026-12-28): the change is made inside a savepoint on every database it
// touches and then undone. The work is synchronous, so no other request can run in between.
let previewing = null;
function dryRun(fn) {
  previewing = new Set();
  try { return fn(); }
  finally {
    const touched = previewing; previewing = null;
    for (const handle of touched) connections.get(handle).exec('ROLLBACK TO ai_preview; RELEASE ai_preview');
  }
}
function previewSql(sql) {
  if (/^\s*BEGIN\b/i.test(sql)) return 'SAVEPOINT ai_inner';
  if (/^\s*COMMIT\b/i.test(sql)) return 'RELEASE ai_inner';
  if (/^\s*ROLLBACK\s*;?\s*$/i.test(sql)) return 'ROLLBACK TO ai_inner; RELEASE ai_inner';
  return sql;
}
const decode = value => value && value.__bytes ? Buffer.from(value.__bytes, 'base64') : value;
function nativeCall(operation, argsJson) {
  const args = JSON.parse(argsJson);
  try {
    let value;
    const db = connections.get(args.handle);
    if (previewing) {
      if (['fs.write', 'fs.rename', 'fs.unlink', 'fs.copy', 'fs.mkdir', 'sqlite.open', 'sqlite.close'].includes(operation)) throw new Error('Files cannot change during a preview.');
      if (operation.startsWith('sqlite.') && !previewing.has(args.handle)) { db.exec('SAVEPOINT ai_preview'); previewing.add(args.handle); }
      if (operation === 'sqlite.exec') args.sql = previewSql(String(args.sql));
    }
    switch (operation) {
      case 'env': value = {dataRoot:'/data', assetRoot:'/app', appVersion:'3.1.5'}; break;
      case 'prefs.get': value = preferences.get(args.key) || ''; break;
      case 'prefs.set': preferences.set(args.key, args.value); value = null; break;
      case 'sqlite.open': { const handle=nextHandle++; connections.set(handle, new DatabaseSync(nativePath(args.path))); value=handle; break; }
      case 'sqlite.exec': {
        // The portable backend uses /data paths. SQLite's VACUUM INTO receives
        // the path inside SQL, so translate that one filesystem operation too.
        let sql = String(args.sql).replace(/(VACUUM\s+INTO\s+['"])(\/data\/[^'"]+)(['"])/gi, (_, prefix, virtualPath, suffix) => {
          const physicalPath = nativePath(virtualPath).replaceAll("'", "''");
          return prefix + physicalPath + suffix;
        });
        sql = sql.replace(/(ATTACH\s+DATABASE\s+['"])(\/data\/[^'"]+)(['"])/gi, (_, prefix, virtualPath, suffix) => {
          const physicalPath = nativePath(virtualPath).replaceAll("'", "''");
          return prefix + physicalPath + suffix;
        });
        db.exec(sql); value=null; break;
      }
      case 'sqlite.all': value=db.prepare(args.sql).all(...args.params.map(decode)).map(row=>Object.fromEntries(Object.entries(row).map(([key,item])=>[key,item instanceof Uint8Array?{__bytes:Buffer.from(item).toString('base64')}:item]))); break;
      case 'sqlite.run': { const result=db.prepare(args.sql).run(...args.params.map(decode)); value={changes:Number(result.changes),lastInsertRowid:Number(result.lastInsertRowid)}; break; }
      case 'sqlite.close': try {db.close();} catch {} connections.delete(args.handle); value=null; break;
      case 'fs.exists': value=fs.existsSync(nativePath(args.path)); break;
      case 'fs.mkdir': fs.mkdirSync(nativePath(args.path),{recursive:args.recursive}); value=null; break;
      case 'fs.read': value=process.env.NODE_ENV==='test'&&process.env.INVOICEY_TEST_BROWSER==='1'&&args.path==='/app/public/api-config.js'?Buffer.from("globalThis.INVOICEY_API_BASE_URL = '';\n").toString('base64'):fs.readFileSync(nativePath(args.path)).toString('base64'); break;
      case 'fs.write': fs.mkdirSync(path.dirname(nativePath(args.path)),{recursive:true}); fs.writeFileSync(nativePath(args.path),Buffer.from(args.data,'base64'),{flag:args.flag}); value=null; break;
      case 'fs.rename': fs.renameSync(nativePath(args.from),nativePath(args.to)); value=null; break;
      case 'fs.unlink': fs.unlinkSync(nativePath(args.path)); value=null; break;
      case 'fs.copy': fs.copyFileSync(nativePath(args.from),nativePath(args.to)); value=null; break;
      case 'fs.readdir': value=fs.readdirSync(nativePath(args.path)); break;
      case 'fs.stat': { const stat=fs.statSync(nativePath(args.path)); value={size:stat.size,isDirectory:stat.isDirectory(),modifiedAt:stat.mtimeMs}; break; }
      case 'fs.realpath': fs.realpathSync(nativePath(args.path)); value=args.path; break;
      case 'fs.access': fs.accessSync(nativePath(args.path),fs.constants.W_OK); value=null; break;
      case 'crypto.scrypt': value=scryptSync(Buffer.from(args.password,'base64'),Buffer.from(args.salt,'base64'),args.length).toString('base64'); break;
      case 'zlib.deflate': value=deflateRawSync(Buffer.from(args.data,'base64'),{level:args.level}).toString('base64'); break;
      case 'zlib.inflate': value=inflateRawSync(Buffer.from(args.data,'base64'),{maxOutputLength:args.maxOutputLength}).toString('base64'); break;
      default: throw new Error('Unsupported native operation: '+operation);
    }
    return JSON.stringify({ok:true,value});
  } catch (error) { return JSON.stringify({ok:false,error:error.message}); }
}
globalThis.InvoiceyNative = {call:nativeCall};
// Speed stage 1 (2026-12-15): compress text replies and let browsers reuse unchanged files.
// Only how bytes travel changes; the backend's answers are the same.
const COMPRESSIBLE = /^(?:text\/|application\/(?:json|javascript|xml|manifest\+json)|image\/svg\+xml)/i;
// Large pictures the browser already keeps (see public/fast-load-20261228.js) are sent as a short mark.
// Only pictures that are in this user's own answer are ever compared.
function leaveOutKept(body, have, res) {
  let used = false;
  const text = body.toString('utf8').replace(/"(data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]{4000,})"/g, (whole, image) => {
    const hash = createHash('sha256').update(image).digest('hex');
    if (!have.has(hash)) return whole;
    used = true; return '"invoicey-image:' + hash + '"';
  });
  if (!used) return body;
  res.setHeader('x-invoicey-kept', '1');
  return Buffer.from(text);
}
function speedResponse(req, res) {
  const accepts = /\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''));
  const isApi = String(req.url || '').startsWith('/api/');
  let status = null, headers = {}, headersObject = null;
  const have = req.method === 'GET' && /^\/api\/bootstrap(?:\?|$)/.test(String(req.url || '')) ? new Set(String(req.headers['x-invoicey-have'] || '').split(',').slice(0, 40).filter(hash => /^[0-9a-f]{64}$/.test(hash))) : new Set();
  const writeHead = res.writeHead.bind(res), end = res.end.bind(res);
  res.writeHead = (code, ...rest) => { status = code; for (const item of rest) if (item && typeof item === 'object') headersObject = item; return res; };
  res.end = (chunk, ...rest) => {
    if (typeof chunk === 'function') { rest.unshift(chunk); chunk = undefined; }
    let body = chunk === undefined || chunk === null ? Buffer.alloc(0) : Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    if (status === null) status = res.statusCode || 200;
    if (status === 200 && have.size) body = leaveOutKept(body, have, res);
    headers = {...(headersObject || {})};
    const lower = key => Object.keys(headers).find(name => name.toLowerCase() === key) || key;
    const type = String(headers[lower('content-type')] || res.getHeader('content-type') || '');
    const finish = (code, payload) => { writeHead(code, headers); end(payload, ...rest); };
    if (req.method === 'GET' && !isApi && status === 200) {
      const tag = '"' + createHash('sha1').update(body).digest('base64url').slice(0, 20) + '"';
      headers[lower('etag')] = tag;
      const versioned = /[?&]v=/.test(String(req.url || '')) && /\.(?:js|css)(?:\?|$)/i.test(String(req.url || ''));
      if (versioned) headers[lower('cache-control')] = 'public, max-age=86400';
      if (String(req.headers['if-none-match'] || '') === tag) { delete headers[lower('content-type')]; return finish(304, undefined); }
    }
    if (!accepts || status === 304 || status === 204 || body.length < 1024 || !COMPRESSIBLE.test(type) || headers[lower('content-encoding')] || res.getHeader('content-encoding')) return finish(status, body);
    gzip(body, {level: 6}, (error, packed) => {
      if (error) return finish(status, body);
      delete headers[lower('content-length')]; res.removeHeader('content-length');
      headers['content-encoding'] = 'gzip'; headers['vary'] = headers['vary'] ? headers['vary'] + ', Accept-Encoding' : 'Accept-Encoding';
      finish(status, packed);
    });
    return res;
  };
}
let appHandler;
const speedHttp = {...nodeHttp, createServer(handler) { appHandler = handler; return nodeHttp.createServer((req, res) => { speedResponse(req, res); return handler(req, res); }); }};
globalThis.INVOICEY_NODE_HTTP = speedHttp;
globalThis.INVOICEY_NODE_DATA_DIR = '/data';
globalThis.INVOICEY_NODE_DB = '/data/ledgerly.sqlite';
globalThis.INVOICEY_NODE_ROOT = '/app';
globalThis.INVOICEY_NODE_HOST = process.env.HOST || '0.0.0.0';
globalThis.INVOICEY_NODE_PORT = process.env.PORT || '8080';
globalThis.INVOICEY_NODE_HOSTED = '1';
// Android WebView uses the packaged asset origin. Keep an explicit override for
// production, while making a fresh shared-host install usable before its panel
// environment variables have been configured.
globalThis.INVOICEY_NODE_CORS = (process.env.INVOICEY_CORS_ORIGIN || 'https://appassets.androidplatform.net').split(',').map(value => value.trim()).filter(value => {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && url.origin === value && !url.username && !url.password; }
  catch { return false; }
}).join(',');
globalThis.INVOICEY_NODE_COOKIE_SECURE = process.env.INVOICEY_COOKIE_SECURE || '';
const httpGuard = createHttpGuard({
  publicOrigin: process.env.INVOICEY_PUBLIC_ORIGIN || 'https://api.primeenergy.lk',
  corsOrigins: String(globalThis.INVOICEY_NODE_CORS).split(',').map(value => value.trim()).filter(Boolean)
});
// Pages opened on www.<site> move to <site>: the guard rejects sign-in from the www address.
// Search engines (2026-12-24): one address per page. Links ending in "/" and the
// .html copies move to the clean page; unknown page addresses get a real 404.
const CLEAN_PAGES = new Set(['/privacy-policy', '/terms-of-service', '/delete-account', '/guide', '/download', '/features', '/pricing', '/invoice-software', '/how-to-make-an-invoice', '/how-to-make-a-quotation', '/how-to-make-a-proforma-invoice', '/inventory-management-system', '/customer-database-software']);
const publicRoot = path.join(projectRoot, 'public');
const NOT_FOUND_PAGE = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | itsme invoicey</title><link rel="icon" href="/assets/invoicey-badge.png"><style>body{margin:0;background:#f0f7f3;color:#20382e;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}main{width:min(620px,calc(100% - 30px));margin:40px auto;padding:30px;background:#fff;border:1px solid #d9e8df;border-radius:18px}h1{margin:0 0 8px;font-size:28px}a{color:#117e61}.button{display:inline-block;margin:10px 0 18px;background:#117e61;color:#fff;font-weight:700;text-decoration:none;padding:12px 18px;border-radius:10px}li{margin:6px 0}</style></head><body><main><h1>Page not found</h1><p>This page does not exist or has moved. පිටුව හමු නොවීය.</p><a class="button" href="/">Open itsme invoicey</a><ul><li><a href="/invoice-software">Invoice software</a></li><li><a href="/how-to-make-an-invoice">How to make an invoice</a></li><li><a href="/how-to-make-a-quotation">How to make a quotation</a></li><li><a href="/how-to-make-a-proforma-invoice">How to make a proforma invoice</a></li><li><a href="/inventory-management-system">Inventory management</a></li><li><a href="/customer-database-software">Customer and supplier database</a></li><li><a href="/guide">User guide</a></li><li><a href="/download">Download the app</a></li></ul></main></body></html>';
// Sinhala addresses (2026-12-24): /si/<page> serves the same page opened in Sinhala, and both
// language versions name each other (hreflang) so Google can show the right one.
const SI_PAGES = new Set(['/guide', '/download', '/features', '/pricing', '/invoice-software', '/how-to-make-an-invoice', '/how-to-make-a-quotation', '/how-to-make-a-proforma-invoice', '/inventory-management-system', '/customer-database-software']);
const SITE = 'https://itsmesto.lk';
const plainText = html => String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const attr = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function languagePage(req, res, page, si) {
  let html;
  try { html = fs.readFileSync(path.join(publicRoot, page.slice(1) + '.html'), 'utf8'); } catch { return false; }
  const enUrl = SITE + page, siUrl = SITE + '/si' + page;
  const alternates = `<link rel="alternate" hreflang="en" href="${enUrl}"><link rel="alternate" hreflang="si" href="${siUrl}"><link rel="alternate" hreflang="x-default" href="${enUrl}">`;
  if (si) {
    const block = (html.match(/<div data-l="si">([\s\S]*?)<\/div>/) || [])[1] || '';
    const h1 = plainText((block.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]);
    let lead = plainText((block.match(/<p[^>]*>([\s\S]*?)<\/p>/) || [])[1]);
    if (lead.length > 155) lead = lead.slice(0, 152).replace(/\s+\S*$/, '') + '…';
    html = html.replace(/<html[^>]*>/, '<html lang="si" data-lang="si">');
    if (h1) html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${attr(h1)} | itsme invoicey</title>`).replace(/(<meta property="og:title" content=")[^"]*"/, `$1${attr(h1)} | itsme invoicey"`);
    if (lead) html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${attr(lead)}">`).replace(/(<meta property="og:description" content=")[^"]*"/, `$1${attr(lead)}"`);
    html = html.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${siUrl}">`).replace(/(<meta property="og:url" content=")[^"]*"/, `$1${siUrl}"`);
    html = html.replace(/(src|href)="\.\//g, '$1="/').replace(/(src|href)="(guide-img|assets)\//g, '$1="/$2/');
    html = html.replace(/href="(?:\.)?(\/[a-z0-9-]+)"/g, (all, p) => SI_PAGES.has(p) ? `href="/si${p}"` : all);
  }
  html = html.replace(/(<link rel="canonical" href="[^"]*">)/, `$1\n${alternates}`);
  res.writeHead(200, {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'content-language': si ? 'si' : 'en'});
  res.end(req.method === 'HEAD' ? undefined : html);
  return true;
}
function pageAddressGuard(req, res, url) {
  if (!['GET', 'HEAD'].includes(req.method)) return false;
  const p = url.pathname;
  if (p === '/' || p.startsWith('/api/') || p.startsWith('/.well-known/')) return false;
  if (p.startsWith('/si/')) {
    const page = p.slice(3).replace(/\/+$/, '');
    if (SI_PAGES.has(page)) { if (p.endsWith('/')) { res.writeHead(301, {location: '/si' + page + url.search, 'cache-control': 'public, max-age=3600'}); res.end(); return true; } if (languagePage(req, res, page, true)) return true; }
  }
  if (SI_PAGES.has(p) && languagePage(req, res, p, false)) return true;
  const move = target => { res.writeHead(301, {location: target + url.search, 'cache-control': 'public, max-age=3600'}); res.end(); return true; };
  if (p.length > 1 && p.endsWith('/')) {
    const clean = p.replace(/\/+$/, '');
    if (clean === '' || clean === '/index.html') return move('/');
    if (CLEAN_PAGES.has(clean)) return move(clean);
  }
  if (p === '/index.html') return move('/');
  const html = p.match(/^(\/[a-z0-9-]+)\.html$/);
  if (html && CLEAN_PAGES.has(html[1])) return move(html[1]);
  if (CLEAN_PAGES.has(p) || /\.[a-z0-9]{1,8}$/i.test(p)) return false;
  let exists = false;
  try { const file = path.resolve(publicRoot, '.' + decodeURIComponent(p)); exists = file.startsWith(publicRoot + path.sep) && fs.existsSync(file); } catch { exists = false; }
  if (exists) return false;
  res.writeHead(404, {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache'});
  res.end(req.method === 'HEAD' ? undefined : NOT_FOUND_PAGE);
  return true;
}
// Claude and ChatGPT connections (2026-12-28). The backend hands over its access control through this hook.
let accessControl;
globalThis.INVOICEY_CREATE_PLATFORM_ADMIN = ({access}) => {
  accessControl = access;
  return {handle: () => null, guardCompanyEdit() {}, invalidateUsage() {}, runDocumentMutation: (_company, _method, _url, fn) => runMutation(dryRun, fn)};
};
const aiConnector = createAiConnector({
  origin: new URL(process.env.INVOICEY_PUBLIC_ORIGIN || 'https://itsmesto.lk').origin,
  getAccess: () => accessControl, getHandler: () => appHandler, guard: httpGuard,
  usersFile: path.join(dataRoot, 'ai-connector-users.txt')
});
globalThis.INVOICEY_HTTP_GUARD = (req, res, url) => {
  const host = String(req.headers.host || '').toLowerCase();
  if (host === 'www.itsmesto.lk' && ['GET', 'HEAD'].includes(req.method) && !url.pathname.startsWith('/api/')) {
    res.writeHead(301, {location: 'https://itsmesto.lk' + url.pathname + url.search, 'cache-control': 'no-cache'});
    res.end();
    return true;
  }
  if (aiConnector(req, res, url)) return true;
  if (pageAddressGuard(req, res, url)) return true;
  return httpGuard(req, res, url);
};
await import('../android/app/src/main/assets/business/backend.js');

