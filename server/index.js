const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const open = require('./db');
const auth = require('./auth');
const api = require('./api');

const PUBLIC = path.resolve(__dirname, '../public');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2'
};

function create(file = process.env.DB_PATH || path.join(__dirname, '../data/kpi.db')) {
  const db = open(file), tries = new Map();
  const server = http.createServer(async (req, res) => {
    const send = (code, body, headers = {}) => {
      res.writeHead(code, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin', ...headers
      });
      res.end(JSON.stringify(body));
    };
    try {
      const url = new URL(req.url, 'http://localhost');
      let pathname;
      try { pathname = decodeURIComponent(url.pathname); }
      catch { throw new api.Fail(400, 'مسیر نامعتبر است'); }

      if (req.method === 'GET' || req.method === 'HEAD') {
        const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const target = path.resolve(PUBLIC, rel);
        api.need(target === PUBLIC || target.startsWith(PUBLIC + path.sep), 'پیدا نشد', 404);
        if (fs.existsSync(target) && fs.statSync(target).isFile()) {
          res.writeHead(200, {
            'Content-Type': MIME[path.extname(target)] || 'application/octet-stream',
            'Cache-Control': path.basename(target) === 'index.html' ? 'no-store' : 'public, max-age=300',
            'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin'
          });
          return req.method === 'HEAD' ? res.end() : res.end(fs.readFileSync(target));
        }
      }

      api.need(pathname.startsWith('/api/'), 'پیدا نشد', 404);
      let raw = '';
      for await (const chunk of req) {
        raw += chunk;
        api.need(raw.length < 1e5, 'درخواست بزرگ است', 413);
      }
      if (req.method !== 'GET') api.need(req.headers['content-type']?.split(';')[0] === 'application/json', 'نوع درخواست نامعتبر', 415);
      api.need(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method), 'روش درخواست نامعتبر است', 405);
      let body;
      try { body = JSON.parse(raw || '{}') || {}; }
      catch { throw new api.Fail(400, 'JSON نامعتبر'); }
      const token = /(?:^|; )sid=([a-f0-9]+)/.exec(req.headers.cookie || '')?.[1];
      const cookie = (value, age) => ({
        'Set-Cookie': `sid=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${process.env.SECURE_COOKIE ? '; Secure' : ''}`
      });
      const login = id => send(200, {}, cookie(auth.start(db, id), 604800));

      if (req.method === 'POST' && pathname === '/api/register') {
        const org = Number(db.prepare('INSERT INTO orgs(name) VALUES(?)').run(api.text(body.org, 'نام کسب‌وکار')).lastInsertRowid);
        try { return login(api.newUser(db, org, body, 'owner', null)); }
        catch (error) { db.prepare('DELETE FROM orgs WHERE id=?').run(org); throw error; }
      }
      if (req.method === 'POST' && pathname === '/api/login') {
        const email = String(body.email || '').toLowerCase();
        const key = req.socket.remoteAddress + email;
        const attempt = tries.get(key);
        api.need(!attempt || attempt.n < 8 || Date.now() - attempt.at > 9e5, 'تلاش زیاد؛ ۱۵ دقیقه بعد امتحان کنید', 429);
        const user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
        if (!user || !auth.verify(String(body.password || ''), user.pass)) {
          tries.set(key, { n: (attempt?.n || 0) + 1, at: Date.now() });
          throw new api.Fail(401, 'ایمیل یا رمز درست نیست');
        }
        tries.delete(key);
        return login(user.id);
      }

      const user = auth.current(db, token);
      api.need(user, 'وارد شوید', 401);
      if (pathname === '/api/logout' && req.method === 'POST') {
        auth.end(db, token);
        return send(200, {}, cookie('', 0));
      }
      const parts = pathname.slice(5).split('/').filter(Boolean);
      send(200, api.route(db, user, req.method, parts, body));
    } catch (error) {
      if (!error.code || typeof error.code !== 'number') console.error(error);
      send(typeof error.code === 'number' ? error.code : 500, {
        error: typeof error.code === 'number' ? error.message : 'خطای سرور'
      });
    }
  });
  server.on('close', () => db.close());
  return server;
}
module.exports = create;
if (require.main === module) {
  const port = process.env.PORT || 3000;
  create().listen(port, () => console.log(`KPI Intelligence running at http://localhost:${port}`));
}
