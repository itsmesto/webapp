// Runs one request of a connected user through Invoicey's own request handler, inside this process.
// Numbers, stock, totals, roles, package limits and the audit log therefore always follow the app.
import { AsyncLocalStorage } from 'node:async_hooks';

const current = new AsyncLocalStorage();

// Called by the backend around every change (see server.mjs). In a preview the change is really made,
// its answer is kept, and then everything is undone before anyone else can see it.
export function runMutation(dryRun, fn) {
  const store = current.getStore();
  if (!store?.dry) return fn();
  store.result = dryRun(fn);
  store.hasResult = true;
  throw Object.assign(new Error('Preview only.'), { status: 409 });
}

function fakeResponse() {
  const headers = new Map();
  let finish;
  const done = new Promise(resolve => { finish = resolve; });
  const res = {
    statusCode: 200, headersSent: false,
    setHeader(name, value) { headers.set(String(name).toLowerCase(), value); },
    getHeader(name) { return headers.get(String(name).toLowerCase()); },
    removeHeader(name) { headers.delete(String(name).toLowerCase()); },
    writeHead(status, ...rest) {
      res.statusCode = status; res.headersSent = true;
      for (const item of rest) if (item && typeof item === 'object') for (const [key, value] of Object.entries(item)) res.setHeader(key, value);
      return res;
    },
    end(chunk) { finish({ status: res.statusCode, headers, text: chunk === undefined || chunk === null ? '' : Buffer.from(chunk).toString('utf8') }); return res; },
    on() { return res; }, once() { return res; }
  };
  return { res, done };
}

export function createDispatch({ getHandler, getAccess, origin }) {
  const host = new URL(origin).host;

  async function send({ method, path, body, cookie = '', remoteAddress = 'ai-connector', userAgent = 'Invoicey AI connector', dry = false }) {
    const bytes = body === undefined ? [] : [Buffer.from(JSON.stringify(body))];
    const req = {
      method, url: path, socket: { remoteAddress },
      headers: { host, cookie, 'content-type': 'application/json', 'user-agent': userAgent },
      async *[Symbol.asyncIterator]() { yield* bytes; }
    };
    const store = { dry, hasResult: false, result: undefined };
    const { res, done } = fakeResponse();
    const answer = await current.run(store, async () => { await getHandler()(req, res); return done; });
    if (store.hasResult) return { status: 200, data: store.result, headers: answer.headers };
    let data = null;
    try { data = JSON.parse(answer.text); } catch { data = { error: 'The answer could not be read.' }; }
    return { status: answer.status, data, headers: answer.headers };
  }

  // The session exists only while this one request runs.
  async function call({ userId, companyId, method = 'GET', path, body, dry = false }) {
    const access = getAccess();
    const session = access.createSession(userId, companyId, { headers: { 'user-agent': 'Invoicey AI connector' }, socket: {} });
    try { return await send({ method, path, body, dry, cookie: 'invoicey_session=' + encodeURIComponent(session.token) }); }
    finally { access.run('DELETE FROM sessions WHERE token_hash=?', session.hash); }
  }
  return { send, call };
}
