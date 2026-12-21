const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const open = require('./db'), auth = require('./auth'), api = require('./api');
const TYPES = { '/': ['index.html', 'text/html'], '/charts.js': ['charts.js', 'text/javascript'], '/views.js': ['views.js', 'text/javascript'], '/ui.js': ['ui.js', 'text/javascript'], '/app.js': ['app.js', 'text/javascript'], '/styles.css': ['styles.css', 'text/css'] };
function create(file = process.env.DB_PATH || path.join(__dirname, '../data/kpi.db')) {
  const db = open(file), tries = new Map();
  const server = http.createServer(async (req, res) => {
    const send = (code, body, headers = {}) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }); res.end(JSON.stringify(body)); };
    try {
      const url = new URL(req.url, 'http://x').pathname;
      if (TYPES[url]) { res.writeHead(200, { 'Content-Type': TYPES[url][1] + '; charset=utf-8' }); return res.end(fs.readFileSync(path.join(__dirname, '../public', TYPES[url][0]))); }
      api.need(url.startsWith('/api/'), 'پیدا نشد', 404);
      let raw = '';
      for await (const chunk of req) { raw += chunk; api.need(raw.length < 1e5, 'درخواست بزرگ است', 413); }
      if (req.method !== 'GET') api.need(req.headers['content-type'] === 'application/json', 'نوع درخواست نامعتبر', 415);
      let body; try { body = JSON.parse(raw || '{}') || {}; } catch { throw new api.Fail(400, 'JSON نامعتبر'); }
      const token = /(?:^|; )sid=(\w+)/.exec(req.headers.cookie)?.[1];
      const cookie = (v, age) => ({ 'Set-Cookie': `sid=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${process.env.SECURE_COOKIE ? '; Secure' : ''}` });
      const login = id => send(200, {}, cookie(auth.start(db, id), 604800));
      if (req.method === 'POST' && url === '/api/register') {
        const org = Number(db.prepare('INSERT INTO orgs(name) VALUES(?)').run(api.text(body.org, 'نام کسب‌وکار')).lastInsertRowid);
        try { return login(api.newUser(db, org, body, 'manager')); }
        catch (e) { db.prepare('DELETE FROM orgs WHERE id=?').run(org); throw e; }
      }
      if (req.method === 'POST' && url === '/api/login') {
        const key = req.socket.remoteAddress + String(body.email).toLowerCase(), t = tries.get(key);
        api.need(!t || t.n < 8 || Date.now() - t.at > 9e5, 'تلاش زیاد؛ ۱۵ دقیقه بعد امتحان کنید', 429);
        const u = db.prepare('SELECT * FROM users WHERE email=?').get(String(body.email || '').toLowerCase());
        if (!u || !auth.verify(String(body.password || ''), u.pass)) { tries.set(key, { n: (t?.n || 0) + 1, at: Date.now() }); throw new api.Fail(401, 'ایمیل یا رمز درست نیست'); }
        tries.delete(key); return login(u.id);
      }
      const user = auth.current(db, token);
      api.need(user, 'وارد شوید', 401);
      if (url === '/api/logout') { auth.end(db, token); return send(200, {}, cookie('', 0)); }
      send(200, api.route(db, user, req.method, url.slice(5).split('/'), body));
    } catch (e) {
      if (!e.code || typeof e.code !== 'number') console.error(e);
      send(typeof e.code === 'number' ? e.code : 500, { error: typeof e.code === 'number' ? e.message : 'خطای سرور' });
    }
  });
  server.on('close', () => db.close());
  return server;
}
module.exports = create;
if (require.main === module) { const port = process.env.PORT || 3000; create().listen(port, () => console.log(`http://localhost:${port}`)); }
