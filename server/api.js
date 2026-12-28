const auth = require('./auth');
const { evaluate, formulaValue } = require('./kpi');

class Fail extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const need = (ok, msg, code = 400) => { if (!ok) throw new Fail(code, msg); };
const text = (v, label, max = 200) => { max = Number.isFinite(max) ? max : 200; v = String(v ?? '').trim(); need(v && v.length <= max, `${label} را درست وارد کنید`); return v; };
const date = (v, label) => { need(typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)), `${label}: تاریخ نامعتبر`); return v; };
const optionalText = (v, label, max = 2000) => { max = Number.isFinite(max) ? max : 2000; const value = String(v ?? '').trim(); need(value.length <= max, `${label} بیش از حد طولانی است`); return value || null; };
const number = (v, label) => { need(v !== '' && v != null && Number.isFinite(+v), `${label} باید عدد باشد`); return +v; };
const optionalNumber = (v, label) => v == null || v === '' ? null : number(v, label);
const one = list => (v, label) => { need(list.includes(v), `${label} نامعتبر است`); return v; };
const isOwner = u => u.role === 'owner' || !!u.owner;
const isManager = u => u.role === 'manager';

function visibleUserIds(db, u) {
  if (isOwner(u)) return db.prepare('SELECT id FROM users WHERE org_id=?').all(u.org_id).map(x => x.id);
  if (isManager(u)) return [u.id, ...db.prepare('SELECT id FROM users WHERE org_id=? AND manager_id=?').all(u.org_id, u.id).map(x => x.id)];
  return [u.id];
}
function canSeeOwner(db, u, ownerId) {
  if (ownerId == null) return isOwner(u);
  return isOwner(u) || +ownerId === u.id || (isManager(u) && !!db.prepare('SELECT 1 FROM users WHERE id=? AND org_id=? AND manager_id=? AND role=\'employee\'').get(+ownerId, u.org_id, u.id));
}
function assertScopedOwner(db, u, ownerId, required = false) {
  if (required) need(ownerId != null && ownerId !== '', 'مسئول را انتخاب کنید');
  if (ownerId == null || ownerId === '') return null;
  const id = Number(ownerId);
  need(Number.isInteger(id) && db.prepare('SELECT 1 FROM users WHERE id=? AND org_id=?').get(id, u.org_id), 'مسئول پیدا نشد');
  need(canSeeOwner(db, u, id), 'این عضو خارج از محدوده‌ی دسترسی شماست', 403);
  return id;
}
const ref = table => (v, label, db, u) => {
  if (v == null || v === '') return null;
  const id = Number(v);
  const row = db.prepare(`SELECT * FROM ${table} WHERE id=? AND org_id=?`).get(id, u.org_id);
  need(Number.isInteger(id) && row, `${label} پیدا نشد`);
  if (table === 'users' || Object.hasOwn(row, 'owner_id')) need(canSeeOwner(db, u, table === 'users' ? id : row.owner_id), `${label} خارج از محدوده‌ی دسترسی شماست`, 403);
  return id;
};
const R = {
  projects: { title: [text, 'نام پروژه'], due: [date, 'مهلت'], state: [one(['planned', 'active', 'done']), 'وضعیت'], owner_id: [ref('users'), 'مسئول'] },
  goals: { title: [text, 'عنوان'], due: [date, 'مهلت'], owner_id: [ref('users'), 'مسئول'] },
  kpis: { title: [text, 'نام شاخص'], category: [text, 'دسته'], unit: [text, 'واحد'], target: [number, 'هدف'], direction: [one(['up', 'down']), 'جهت'], warn: [number, 'آستانه'],
    start: [date, 'شروع'], due: [date, 'پایان'], owner_id: [ref('users'), 'مسئول'], goal_id: [ref('goals'), 'هدف'], description: [optionalText, 'توضیحات'], weight: [optionalNumber, 'وزن'], formula: [(v, label) => optionalText(v, label, 500), 'فرمول'] },
  tasks: { title: [text, 'عنوان'], due: [date, 'مهلت'], priority: [one(['high', 'mid', 'low']), 'اولویت'], status: [one(['todo', 'doing', 'done']), 'وضعیت'],
    owner_id: [ref('users'), 'مسئول'], goal_id: [ref('goals'), 'هدف'], kpi_id: [ref('kpis'), 'شاخص'], project_id: [ref('projects'), 'پروژه'] },
};

function newUser(db, org, body, role = 'employee', managerId = null) {
  const email = text(body.email, 'ایمیل').toLowerCase();
  need(/^\S+@\S+\.\S+$/.test(email), 'ایمیل نامعتبر است');
  need(String(body.password || '').length >= 8, 'رمز باید حداقل ۸ نویسه باشد');
  need(['owner', 'manager', 'employee'].includes(role), 'نقش نامعتبر است');
  need(!db.prepare('SELECT 1 FROM users WHERE email=?').get(email), 'این ایمیل قبلاً ثبت شده', 409);
  return Number(db.prepare('INSERT INTO users(org_id,name,email,pass,role,owner,manager_id) VALUES(?,?,?,?,?,?,?)')
    .run(org, text(body.name, 'نام'), email, auth.hash(String(body.password)), role, +(role === 'owner'), managerId).lastInsertRowid);
}

function state(db, u) {
  const ids = visibleUserIds(db, u), set = new Set(ids);
  const all = table => db.prepare(`SELECT * FROM ${table} WHERE org_id=? ORDER BY due,id`).all(u.org_id);
  const scoped = row => isOwner(u) || (row.owner_id != null && set.has(row.owner_id));
  const everyTask = all('tasks'), tasks = everyTask.filter(scoped);
  const rawKpis = all('kpis').filter(scoped);
  const kpiById = new Map(rawKpis.map(k => [k.id, k]));
  const histories = new Map(rawKpis.map(k => [k.id,
    db.prepare('SELECT date,value FROM measurements WHERE kpi_id=? ORDER BY date').all(k.id).filter(m => m.date >= k.start && m.date <= k.due)
  ]));
  const calculated = new Map();
  const currentValue = (kpi, trail = new Set()) => {
    if (calculated.has(kpi.id)) return calculated.get(kpi.id);
    if (!kpi.formula) return histories.get(kpi.id)?.at(-1)?.value ?? null;
    need(!trail.has(kpi.id), 'چرخه‌ی ارجاع در فرمول شاخص وجود دارد');
    const nextTrail = new Set(trail); nextTrail.add(kpi.id);
    const value = formulaValue(kpi.formula, symbol => {
      const match = /^KPI_(\d+)$/i.exec(symbol);
      need(match, 'شناسه‌ی فرمول باید به شکل KPI_شناسه باشد');
      const source = kpiById.get(Number(match[1]));
      need(source && canSeeOwner(db, u, source.owner_id), 'شاخص مرجع در محدوده‌ی دسترسی نیست', 403);
      const result = currentValue(source, nextTrail);
      need(result != null && Number.isFinite(Number(result)), 'شاخص مرجع هنوز مقدار معتبری ندارد');
      return Number(result);
    });
    need(Number.isFinite(value), 'نتیجه‌ی فرمول عدد معتبر نیست');
    calculated.set(kpi.id, value);
    return value;
  };
  const kpis = rawKpis.map(k => {
    const history = histories.get(k.id) || [];
    let actual = history.at(-1)?.value ?? null, formula_error = null;
    if (k.formula) {
      try { actual = currentValue(k); }
      catch (error) { actual = null; formula_error = error instanceof Error ? error.message : 'فرمول قابل محاسبه نیست'; }
    }
    return { ...k, history, formula_error, ...evaluate(k, actual) };
  });
  const goals = all('goals').filter(g => scoped(g) || [...tasks, ...kpis].some(x => x.goal_id === g.id)).map(g => {
    const linked = tasks.filter(t => t.goal_id === g.id);
    return { ...g, total: linked.length, done: linked.filter(t => t.status === 'done').length };
  });
  const projects = all('projects').filter(p => scoped(p) || tasks.some(t => t.project_id === p.id)).map(p => {
    const linked = tasks.filter(t => t.project_id === p.id);
    return { ...p, total: linked.length, done: linked.filter(t => t.status === 'done').length };
  });
  const users = db.prepare(`SELECT id,name,email,role,owner,manager_id FROM users WHERE org_id=? AND id IN (${ids.map(() => '?').join(',')}) ORDER BY CASE role WHEN 'owner' THEN 0 WHEN 'manager' THEN 1 ELSE 2 END,id`).all(u.org_id, ...ids);
  const activity = db.prepare('SELECT user_id,user,text,at FROM activity WHERE org_id=? ORDER BY id DESC LIMIT 100').all(u.org_id)
    .filter(x => set.has(x.user_id)).slice(0, 30);
  const feedback = db.prepare('SELECT f.id,f.from_user_id,f.to_user_id,f.kpi_id,f.body,f.created_at,fu.name AS from_name,tu.name AS to_name,k.title AS kpi_title FROM feedback f JOIN users fu ON fu.id=f.from_user_id JOIN users tu ON tu.id=f.to_user_id LEFT JOIN kpis k ON k.id=f.kpi_id WHERE f.org_id=? ORDER BY f.created_at DESC LIMIT 100').all(u.org_id)
    .filter(f => isOwner(u) || (isManager(u) ? (f.from_user_id === u.id || set.has(f.to_user_id)) : f.to_user_id === u.id));
  const me = { id: u.id, org_id: u.org_id, name: u.name, email: u.email, role: isOwner(u) ? 'owner' : u.role, owner: isOwner(u), manager_id: u.manager_id };
  return {
    me, users, goals, kpis, tasks, projects, activity, feedback,
    org: db.prepare('SELECT name FROM orgs WHERE id=?').get(u.org_id).name,
    permissions: { canManageOrg: isOwner(u), canManageHierarchy: isOwner(u), canManageTeam: isOwner(u) || isManager(u), canEditBusiness: isOwner(u) || isManager(u) }
  };
}

function audit(db, u, entity, action, detail) {
  db.prepare('INSERT INTO audit(org_id,user_id,entity,action,detail,at) VALUES(?,?,?,?,?,?)').run(u.org_id, u.id, entity, action, detail || '', Date.now());
}
function hierarchy(db, u) {
  need(isOwner(u), 'فقط مالک شرکت اجازه دارد', 403);
  return db.prepare('SELECT id,name,email,role,owner,manager_id FROM users WHERE org_id=? ORDER BY CASE role WHEN \'owner\' THEN 0 WHEN \'manager\' THEN 1 ELSE 2 END,name').all(u.org_id);
}

function handle(db, u, method, [res, id, sub], b) {
  const owner = isOwner(u), manager = isManager(u), businessAdmin = owner || manager;
  if (method === 'GET' && res === 'state') return state(db, u);
  if (method === 'GET' && res === 'hierarchy') return hierarchy(db, u);
  if (res === 'org' && method === 'PUT') {
    need(owner, 'فقط مالک شرکت اجازه دارد', 403);
    db.prepare('UPDATE orgs SET name=? WHERE id=?').run(text(b.name, 'نام کسب‌وکار'), u.org_id);
    return {};
  }
  if (res === 'kpis' && sub === 'measurements' && method === 'POST') {
    const k = db.prepare('SELECT * FROM kpis WHERE id=? AND org_id=?').get(+id, u.org_id);
    need(k && canSeeOwner(db, u, k.owner_id), 'پیدا نشد', 404);
    const d = date(b.date, 'تاریخ');
    need(d >= k.start && d <= k.due, 'تاریخ باید داخل بازه‌ی شاخص باشد');
    db.prepare('INSERT INTO measurements(kpi_id,date,value) VALUES(?,?,?) ON CONFLICT(kpi_id,date) DO UPDATE SET value=excluded.value').run(k.id, d, number(b.value, 'مقدار'));
    return {};
  }
  if (res === 'tasks' && method === 'PATCH') {
    const row = db.prepare('SELECT owner_id FROM tasks WHERE id=? AND org_id=?').get(+id, u.org_id);
    need(row && canSeeOwner(db, u, row.owner_id), 'پیدا نشد', 404);
    const done = db.prepare('UPDATE tasks SET status=? WHERE id=? AND org_id=?').run(one(['todo', 'doing', 'done'])(b.status, 'وضعیت'), +id, u.org_id);
    need(done.changes, 'پیدا نشد', 404);
    return {};
  }
  if (res === 'password' && method === 'POST') {
    const current = db.prepare('SELECT pass FROM users WHERE id=?').get(u.id)?.pass;
    need(current && auth.verify(String(b.current || ''), current), 'رمز فعلی درست نیست');
    need(String(b.password || '').length >= 8, 'رمز باید حداقل ۸ نویسه باشد');
    db.prepare('UPDATE users SET pass=? WHERE id=?').run(auth.hash(String(b.password)), u.id);
    return {};
  }
  if (res === 'feedback' && method === 'POST') {
    need(businessAdmin, 'فقط مدیر اجازه دارد', 403);
    const to = Number(b.to_user_id);
    const target = db.prepare('SELECT id,role FROM users WHERE id=? AND org_id=?').get(to, u.org_id);
    need(target && target.role === 'employee' && canSeeOwner(db, u, to), 'عضو در محدوده‌ی دسترسی شما نیست', 403);
    const kpiId = b.kpi_id ? ref('kpis')(b.kpi_id, 'شاخص', db, u) : null;
    if (kpiId) need(canSeeOwner(db, u, db.prepare('SELECT owner_id FROM kpis WHERE id=?').get(kpiId)?.owner_id), 'شاخص خارج از محدوده‌ی شماست', 403);
    const body = text(b.body, 'متن بازخورد', 2000);
    const result = db.prepare('INSERT INTO feedback(org_id,from_user_id,to_user_id,kpi_id,body,created_at) VALUES(?,?,?,?,?,?)').run(u.org_id, u.id, to, kpiId, body, Date.now());
    return { id: Number(result.lastInsertRowid) };
  }
  if (res === 'feedback' && method === 'DELETE') {
    const item = db.prepare('SELECT from_user_id FROM feedback WHERE id=? AND org_id=?').get(+id, u.org_id);
    need(item && (owner || item.from_user_id === u.id), 'پیدا نشد', 404);
    db.prepare('DELETE FROM feedback WHERE id=? AND org_id=?').run(+id, u.org_id);
    return {};
  }
  if (res === 'users' && method === 'POST') {
    need(businessAdmin, 'فقط مدیر اجازه دارد', 403);
    if (manager) need(!b.role || b.role === 'employee', 'مدیر نمی‌تواند نقش سازمانی ایجاد یا تغییر دهد', 403);
    const role = owner ? (b.role || 'employee') : 'employee';
    need(role === 'manager' || role === 'employee', 'نقش نامعتبر است');
    let managerId;
    if (role === 'manager') managerId = u.id;
    else if (manager) managerId = u.id;
    else {
      managerId = b.manager_id ? Number(b.manager_id) : u.id;
      const targetManager = db.prepare('SELECT role,owner FROM users WHERE id=? AND org_id=?').get(managerId, u.org_id);
      need(targetManager && (targetManager.role === 'manager' || targetManager.role === 'owner'), 'مدیر گزارش‌دهی نامعتبر است');
    }
    const uid = newUser(db, u.org_id, b, role, managerId);
    audit(db, u, `user:${uid}`, 'create', JSON.stringify({ role, manager_id: managerId }));
    return { id: uid };
  }
  if (res === 'hierarchy' && method === 'PUT') {
    need(owner, 'فقط مالک شرکت اجازه دارد', 403);
    const target = db.prepare('SELECT id,role,manager_id,owner FROM users WHERE id=? AND org_id=?').get(+id, u.org_id);
    need(target && !target.owner && target.id !== u.id, 'عضو پیدا نشد', 404);
    const role = one(['manager', 'employee'])(b.role, 'نقش');
    const managerId = b.manager_id == null || b.manager_id === '' ? u.id : Number(b.manager_id);
    const managerRow = db.prepare('SELECT id,role,owner FROM users WHERE id=? AND org_id=?').get(managerId, u.org_id);
    need(managerRow && (managerRow.owner || managerRow.role === 'manager') && managerId !== target.id, 'مدیر گزارش‌دهی نامعتبر است');
    need(!(role === 'manager' && !managerRow.owner), 'مدیر باید مستقیماً به مالک گزارش دهد');
    if (target.role === 'manager' && role === 'employee') {
      const reports = db.prepare('SELECT id FROM users WHERE org_id=? AND manager_id=?').all(u.org_id, target.id);
      if (reports.length) need(b.reassign_reports === true, 'ابتدا اعضای این مدیر را به مدیر دیگری منتقل کنید');
      if (reports.length) db.prepare('UPDATE users SET manager_id=? WHERE org_id=? AND manager_id=?').run(u.id, u.org_id, target.id);
    }
    db.prepare('UPDATE users SET role=?,owner=0,manager_id=? WHERE id=? AND org_id=?').run(role, role === 'manager' ? u.id : managerId, target.id, u.org_id);
    audit(db, u, `user:${target.id}`, 'hierarchy', JSON.stringify({ from: [target.role, target.manager_id], to: [role, managerId] }));
    return {};
  }
  if (res === 'users' && method === 'DELETE') {
    need(owner, 'فقط مالک شرکت می‌تواند اعضا را حذف کند', 403);
    const target = db.prepare('SELECT id,owner,role FROM users WHERE id=? AND org_id=?').get(+id, u.org_id);
    need(target && !target.owner && target.id !== u.id, 'عضو پیدا نشد', 404);
    const reports = db.prepare('SELECT id FROM users WHERE org_id=? AND manager_id=?').all(u.org_id, target.id);
    if (reports.length) db.prepare('UPDATE users SET manager_id=? WHERE org_id=? AND manager_id=?').run(u.id, u.org_id, target.id);
    db.prepare('DELETE FROM users WHERE id=? AND org_id=?').run(+id, u.org_id);
    audit(db, u, `user:${id}`, 'delete', target.role);
    return {};
  }
  need(businessAdmin, 'فقط مدیر اجازه دارد', 403);
  need(Object.hasOwn(R, res), 'پیدا نشد', 404);
  if (id) {
    const current = db.prepare(`SELECT * FROM ${res} WHERE id=? AND org_id=?`).get(+id, u.org_id);
    need(current && (owner || canSeeOwner(db, u, current.owner_id)), 'پیدا نشد', 404);
  }
  if (method === 'DELETE') {
    need(id, 'شناسه نامعتبر است');
    const deleted = db.prepare(`DELETE FROM ${res} WHERE id=? AND org_id=?`).run(+id, u.org_id);
    need(deleted.changes, 'پیدا نشد', 404);
    return {};
  }
  const cols = Object.keys(R[res]), vals = cols.map(c => R[res][c][0](b[c], R[res][c][1], db, u));
  if (Object.hasOwn(R[res], 'owner_id')) {
    const ownerIndex = cols.indexOf('owner_id');
    vals[ownerIndex] = assertScopedOwner(db, u, vals[ownerIndex], manager && (res === 'kpis' || res === 'tasks'));
  }
  if (res === 'kpis') {
    need(+b.target > 0, 'هدف باید بزرگ‌تر از صفر باشد');
    need(+b.warn > 0 && +b.warn <= 100, 'آستانه باید بین ۱ تا ۱۰۰ باشد');
    need(b.start <= b.due, 'پایان باید بعد از شروع باشد');
    if (b.weight != null && b.weight !== '') need(+b.weight > 0 && +b.weight <= 100, 'وزن باید بین ۰ تا ۱۰۰ باشد');
    const formula = String(b.formula || '').trim();
    if (formula) {
      try { formulaValue(formula, () => 1); }
      catch { throw new Fail(400, 'فرمول نامعتبر است؛ از عملگرهای +، -، *، /، %، ^ و پرانتز استفاده کنید.'); }
      const symbols = formula.match(/[A-Za-z_][A-Za-z0-9_]*/g) || [];
      for (const symbol of symbols) {
        const match = /^KPI_(\d+)$/i.exec(symbol);
        need(match, 'شناسه‌ی فرمول باید به شکل KPI_شناسه باشد');
        const source = db.prepare('SELECT owner_id FROM kpis WHERE id=? AND org_id=?').get(Number(match[1]), u.org_id);
        need(source && canSeeOwner(db, u, source.owner_id), 'شاخص مرجع در محدوده‌ی دسترسی نیست', 403);
      }
    }
  }
  if (method === 'POST' && !id) {
    const result = db.prepare(`INSERT INTO ${res}(org_id,${cols.join(',')}) VALUES(?${',?'.repeat(cols.length)})`).run(u.org_id, ...vals);
    return { id: Number(result.lastInsertRowid) };
  }
  need(method === 'PUT' && id, 'درخواست نامعتبر', 405);
  const updated = db.prepare(`UPDATE ${res} SET ${cols.map(c => c + '=?').join(',')} WHERE id=? AND org_id=?`).run(...vals, +id, u.org_id);
  need(updated.changes, 'پیدا نشد', 404);
  return {};
}

const NAMES = { goals: 'هدف', kpis: 'شاخص', tasks: 'وظیفه', projects: 'پروژه', users: 'عضو', org: 'کسب‌وکار', password: 'رمز', feedback: 'بازخورد', hierarchy: 'ساختار سازمانی' };
const VERBS = { POST: 'ساخت', PUT: 'ویرایش', PATCH: 'تغییر وضعیت', DELETE: 'حذف' };
function route(db, u, method, parts, body) {
  const [res, id, sub] = parts;
  const table = ['goals', 'kpis', 'tasks', 'projects'].includes(res);
  const old = method !== 'GET' && table && id ? db.prepare(`SELECT title FROM ${res} WHERE id=? AND org_id=?`).get(+id, u.org_id) : null;
  const out = handle(db, u, method, parts, body);
  if (method !== 'GET') {
    const label = NAMES[res] || res;
    const title = old?.title || body.title || body.name;
    db.prepare('INSERT INTO activity(org_id,user_id,user,text,at) VALUES(?,?,?,?,?)')
      .run(u.org_id, u.id, u.name || 'مدیر', `${sub ? 'ثبت مقدار' : (VERBS[method] || 'تغییر')} ${label}${title ? ` «${String(title).slice(0, 80)}»` : ''}`, Date.now());
  }
  return out;
}
module.exports = { route, newUser, Fail, need, text, state, visibleUserIds };
