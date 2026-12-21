const auth = require('./auth');
const { evaluate } = require('./kpi');
class Fail extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const need = (ok, msg, code = 400) => { if (!ok) throw new Fail(code, msg); };
const text = (v, label) => { v = String(v ?? '').trim(); need(v && v.length <= 200, `${label} را درست وارد کنید`); return v; };
const date = (v, label) => { need(/^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)), `${label}: تاریخ نامعتبر`); return v; };
const number = (v, label) => { need(v !== '' && v != null && Number.isFinite(+v), `${label} باید عدد باشد`); return +v; };
const one = list => (v, label) => { need(list.includes(v), `${label} نامعتبر است`); return v; };
const ref = table => (v, label, db, u) => {
  if (!v) return null;
  need(db.prepare(`SELECT 1 FROM ${table} WHERE id=? AND org_id=?`).get(+v, u.org_id), `${label} پیدا نشد`);
  return +v;
};
const R = {
  projects: { title: [text, 'نام پروژه'], due: [date, 'مهلت'], state: [one(['planned', 'active', 'done']), 'وضعیت'], owner_id: [ref('users'), 'مسئول'] },
  goals: { title: [text, 'عنوان'], due: [date, 'مهلت'], owner_id: [ref('users'), 'مسئول'] },
  kpis: { title: [text, 'نام شاخص'], category: [text, 'دسته'], unit: [text, 'واحد'], target: [number, 'هدف'], direction: [one(['up', 'down']), 'جهت'], warn: [number, 'آستانه'],
    start: [date, 'شروع'], due: [date, 'پایان'], owner_id: [ref('users'), 'مسئول'], goal_id: [ref('goals'), 'هدف'] },
  tasks: { title: [text, 'عنوان'], due: [date, 'مهلت'], priority: [one(['high', 'mid', 'low']), 'اولویت'], status: [one(['todo', 'doing', 'done']), 'وضعیت'],
    owner_id: [ref('users'), 'مسئول'], goal_id: [ref('goals'), 'هدف'], kpi_id: [ref('kpis'), 'شاخص'], project_id: [ref('projects'), 'پروژه'] },
};
function newUser(db, org, b, role) {
  const email = text(b.email, 'ایمیل').toLowerCase();
  need(/^\S+@\S+\.\S+$/.test(email), 'ایمیل نامعتبر است');
  need(String(b.password || '').length >= 8, 'رمز باید حداقل ۸ نویسه باشد');
  need(!db.prepare('SELECT 1 FROM users WHERE email=?').get(email), 'این ایمیل قبلاً ثبت شده', 409);
  return Number(db.prepare('INSERT INTO users(org_id,name,email,pass,role) VALUES(?,?,?,?,?)').run(org, text(b.name, 'نام'), email, auth.hash(String(b.password)), role).lastInsertRowid);
}
// Every read is scoped to the organisation; members see only what is assigned to them.
function state(db, u) {
  const all = t => db.prepare(`SELECT * FROM ${t} WHERE org_id=? ORDER BY due,id`).all(u.org_id);
  const mine = r => u.role === 'manager' || r.owner_id === u.id;
  const everyTask = all('tasks'), tasks = everyTask.filter(mine);
  const kpis = all('kpis').filter(mine).map(k => {
    const history = db.prepare('SELECT date,value FROM measurements WHERE kpi_id=? ORDER BY date').all(k.id).filter(m => m.date >= k.start && m.date <= k.due);
    return { ...k, history, ...evaluate(k, history.at(-1)?.value) };
  });
  const goals = all('goals').filter(g => mine(g) || [...tasks, ...kpis].some(x => x.goal_id === g.id)).map(g => {
    const linked = (u.role === 'manager' ? everyTask : tasks).filter(t => t.goal_id === g.id);
    return { ...g, total: linked.length, done: linked.filter(t => t.status === 'done').length };
  });
  const projects = all('projects').filter(p => mine(p) || tasks.some(t => t.project_id === p.id)).map(p => {
    const linked = (u.role === 'manager' ? everyTask : tasks).filter(t => t.project_id === p.id);
    return { ...p, total: linked.length, done: linked.filter(t => t.status === 'done').length };
  });
  const users = u.role === 'manager' ? db.prepare('SELECT id,name,email,role FROM users WHERE org_id=?').all(u.org_id) : [u];
  return { me: u, users, goals, kpis, tasks, projects,
    org: db.prepare('SELECT name FROM orgs WHERE id=?').get(u.org_id).name,
    activity: db.prepare('SELECT user,text,at FROM activity WHERE org_id=? AND (? OR user_id=?) ORDER BY id DESC LIMIT 20').all(u.org_id, +(u.role === 'manager'), u.id) };
}
function handle(db, u, method, [res, id, sub], b) {
  if (method === 'GET' && res === 'state') return state(db, u);
  const manager = u.role === 'manager';
  if (res === 'org' && method === 'PUT') { need(manager, 'فقط مدیر اجازه دارد', 403); db.prepare('UPDATE orgs SET name=? WHERE id=?').run(text(b.name, 'نام'), u.org_id); return {}; }
  if (res === 'kpis' && sub === 'measurements' && method === 'POST') {
    const k = db.prepare('SELECT * FROM kpis WHERE id=? AND org_id=?').get(+id, u.org_id);
    need(k && (manager || k.owner_id === u.id), 'پیدا نشد', 404);
    const d = date(b.date, 'تاریخ');
    need(d >= k.start && d <= k.due, 'تاریخ باید داخل بازه‌ی شاخص باشد');
    db.prepare('INSERT INTO measurements VALUES(?,?,?) ON CONFLICT DO UPDATE SET value=excluded.value').run(k.id, d, number(b.value, 'مقدار'));
    return {};
  }
  if (res === 'tasks' && method === 'PATCH') {
    const done = db.prepare('UPDATE tasks SET status=? WHERE id=? AND org_id=? AND (? OR owner_id=?)').run(R.tasks.status[0](b.status, 'وضعیت'), +id, u.org_id, +manager, u.id);
    need(done.changes, 'پیدا نشد', 404);
    return {};
  }
  if (res === 'password' && method === 'POST') {
    need(auth.verify(String(b.current || ''), db.prepare('SELECT pass FROM users WHERE id=?').get(u.id).pass), 'رمز فعلی درست نیست');
    need(String(b.password || '').length >= 8, 'رمز باید حداقل ۸ نویسه باشد');
    db.prepare('UPDATE users SET pass=? WHERE id=?').run(auth.hash(String(b.password)), u.id);
    return {};
  }
  need(manager, 'فقط مدیر اجازه دارد', 403);
  if (res === 'users' && method === 'POST') return { id: newUser(db, u.org_id, b, 'member') };
  if (res === 'users' && method === 'DELETE') {
    need(db.prepare("DELETE FROM users WHERE id=? AND org_id=? AND role='member'").run(+id, u.org_id).changes, 'پیدا نشد', 404);
    return {};
  }
  need(Object.hasOwn(R, res), 'پیدا نشد', 404);
  if (method === 'DELETE') {
    need(db.prepare(`DELETE FROM ${res} WHERE id=? AND org_id=?`).run(+id, u.org_id).changes, 'پیدا نشد', 404);
    return {};
  }
  const cols = Object.keys(R[res]), vals = cols.map(c => R[res][c][0](b[c], R[res][c][1], db, u));
  if (res === 'kpis') {
    need(+b.target > 0, 'هدف باید بزرگ‌تر از صفر باشد');
    need(+b.warn > 0 && +b.warn <= 100, 'آستانه باید بین ۱ تا ۱۰۰ باشد');
    need(b.start <= b.due, 'پایان باید بعد از شروع باشد');
  }
  if (method === 'POST' && !id) return { id: Number(db.prepare(`INSERT INTO ${res}(org_id,${cols}) VALUES(?${',?'.repeat(cols.length)})`).run(u.org_id, ...vals).lastInsertRowid) };
  need(method === 'PUT', 'درخواست نامعتبر', 405);
  need(db.prepare(`UPDATE ${res} SET ${cols.map(c => c + '=?')} WHERE id=? AND org_id=?`).run(...vals, +id, u.org_id).changes, 'پیدا نشد', 404);
  return {};
}
const NAMES = { goals: 'هدف', kpis: 'شاخص', tasks: 'وظیفه', projects: 'پروژه', users: 'عضو', org: 'کسب‌وکار', password: 'رمز' };
const VERBS = { POST: 'ساخت', PUT: 'ویرایش', PATCH: 'تغییر وضعیت', DELETE: 'حذف' };
// Every successful change is written to the activity log.
function route(db, u, method, parts, b) {
  const [res, id, sub] = parts, table = ['goals', 'kpis', 'tasks', 'projects'].includes(res);
  const old = method !== 'GET' && table && id ? db.prepare(`SELECT title FROM ${res} WHERE id=? AND org_id=?`).get(+id, u.org_id) : null;
  const out = handle(db, u, method, parts, b);
  if (method !== 'GET') { const title = old?.title || b.title || b.name; db.prepare('INSERT INTO activity(org_id,user_id,user,text,at) VALUES(?,?,?,?,?)').run(u.org_id, u.id, u.name || 'مدیر', `${sub ? 'ثبت مقدار' : VERBS[method]} ${NAMES[res]}${title ? ` «${String(title).slice(0, 80)}»` : ''}`, Date.now()); }
  return out;
}
module.exports = { route, newUser, Fail, need, text };
