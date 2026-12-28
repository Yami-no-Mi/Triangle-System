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

function unitPath(db, orgId, unitId) {
  if (unitId == null || unitId === '') return { unit: null, department: null, workgroup: null, squad: null };
  const unit = db.prepare('SELECT * FROM org_units WHERE id=? AND org_id=?').get(Number(unitId), orgId);
  need(unit, 'واحد سازمانی پیدا نشد');
  const parent = unit.parent_id ? db.prepare('SELECT * FROM org_units WHERE id=? AND org_id=?').get(unit.parent_id, orgId) : null;
  const grand = parent?.parent_id ? db.prepare('SELECT * FROM org_units WHERE id=? AND org_id=?').get(parent.parent_id, orgId) : null;
  return {
    unit,
    department: unit.type === 'department' ? unit : parent?.type === 'department' ? parent : grand?.type === 'department' ? grand : null,
    workgroup: unit.type === 'workgroup' ? unit : parent?.type === 'workgroup' ? parent : null,
    squad: unit.type === 'squad' ? unit : null
  };
}
function unitLabels(db, orgId, unitId) {
  const path = unitPath(db, orgId, unitId);
  return {
    department: path.department?.name || '',
    team: path.squad ? `${path.workgroup?.name || ''} / ${path.squad.name}`.trim().replace(/^\/|\/$/g, '') : path.workgroup?.name || ''
  };
}
function createOrgUnit(db, u, body, current = null) {
  const type = one(['department','workgroup','squad'])(body.type ?? current?.type, 'نوع واحد');
  const name = text(body.name ?? current?.name, 'نام واحد سازمانی', 120);
  const parentId = body.parent_id === undefined ? current?.parent_id ?? null : (body.parent_id === '' ? null : Number(body.parent_id));
  const parent = parentId ? db.prepare('SELECT * FROM org_units WHERE id=? AND org_id=?').get(parentId, u.org_id) : null;
  if (parentId) need(parent, 'واحد والد پیدا نشد');
  if (type === 'department') need(!parent, 'دپارتمان باید در سطح مستقیم شرکت قرار بگیرد');
  if (type === 'workgroup') need(parent?.type === 'department', 'گروه کاری باید زیرمجموعه‌ی یک دپارتمان باشد');
  if (type === 'squad') need(parent?.type === 'workgroup', 'زیرگروه باید زیرمجموعه‌ی یک گروه کاری باشد');
  if (current) {
    const children = db.prepare('SELECT DISTINCT type FROM org_units WHERE org_id=? AND parent_id=?').all(u.org_id, current.id).map(x => x.type);
    const allowed = type === 'department' ? ['workgroup'] : type === 'workgroup' ? ['squad'] : [];
    need(children.every(child => allowed.includes(child)), 'نوع جدید با زیرواحدهای فعلی سازگار نیست');
    need(!(parent && parent.id === current.id), 'واحد نمی‌تواند والد خودش باشد');
  }
  const duplicate = db.prepare('SELECT id FROM org_units WHERE org_id=? AND name=? AND type=? AND COALESCE(parent_id,0)=COALESCE(?,0) AND id<>COALESCE(?,0)')
    .get(u.org_id, name, type, parentId, current?.id ?? 0);
  need(!duplicate, 'واحدی با همین نام در این سطح وجود دارد', 409);
  const code = optionalText(body.code ?? current?.code ?? '', 'کد واحد', 30) || '';
  const description = optionalText(body.description ?? current?.description ?? '', 'توضیحات', 500) || '';
  const color = /^#[0-9a-fA-F]{6}$/.test(String(body.color ?? current?.color ?? '#B68BF1')) ? String(body.color ?? current?.color ?? '#B68BF1') : '#B68BF1';
  const status = one(['active','planned','archived'])(body.status ?? current?.status ?? 'active', 'وضعیت');
  const nextSortOrder = () => db.prepare('SELECT COALESCE(MAX(sort_order),0)+1 AS next_order FROM org_units WHERE org_id=? AND parent_id IS ?').get(u.org_id, parentId).next_order;
  const sortOrder = body.sort_order == null ? (current ? current.sort_order : nextSortOrder()) : Math.max(0, Math.min(999, Math.trunc(number(body.sort_order, 'ترتیب'))));
  const leadId = body.lead_user_id === undefined ? current?.lead_user_id ?? null : (body.lead_user_id === '' || body.lead_user_id == null ? null : Number(body.lead_user_id));
  if (leadId != null) {
    const lead = db.prepare('SELECT id,role,org_unit_id FROM users WHERE id=? AND org_id=?').get(leadId, u.org_id);
    need(lead, 'سرپرست انتخاب‌شده متعلق به این شرکت نیست');
    if (type === 'department') need(lead.role === 'manager' && current && lead.org_unit_id === current.id, 'سرپرست دپارتمان باید مدیر همان دپارتمان باشد');
    if (type !== 'department') { const leadPath = unitPath(db, u.org_id, lead.org_unit_id); const parentPath = unitPath(db, u.org_id, parent?.id ?? current?.parent_id); need(lead.role !== 'owner' && leadPath.department?.id && leadPath.department.id === parentPath.department?.id, 'سرپرست گروه باید به همین دپارتمان وابسته باشد'); }
  }
  if (current) {
    db.prepare('UPDATE org_units SET parent_id=?,type=?,name=?,code=?,description=?,color=?,status=?,lead_user_id=?,sort_order=? WHERE id=? AND org_id=?')
      .run(parentId, type, name, code, description, color, status, leadId, sortOrder, current.id, u.org_id);
    return current.id;
  }
  const result = db.prepare('INSERT INTO org_units(org_id,parent_id,type,name,code,description,color,status,lead_user_id,sort_order,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    .run(u.org_id, parentId, type, name, code, description, color, status, leadId, sortOrder, Date.now());
  return Number(result.lastInsertRowid);
}

function newUser(db, org, body, role = 'employee', managerId = null) {
  const email = text(body.email, 'ایمیل').toLowerCase();
  need(/^\S+@\S+\.\S+$/.test(email), 'ایمیل نامعتبر است');
  need(String(body.password || '').length >= 8, 'رمز باید حداقل ۸ نویسه باشد');
  need(['owner', 'manager', 'employee'].includes(role), 'نقش نامعتبر است');
  need(!db.prepare('SELECT 1 FROM users WHERE email=?').get(email), 'این ایمیل قبلاً ثبت شده', 409);
  const orgUnitId = body.org_unit_id == null || body.org_unit_id === '' ? null : Number(body.org_unit_id);
  let labels = { department: optionalText(body.department, 'دپارتمان', 120) || '', team: optionalText(body.team, 'گروه کاری', 120) || '' };
  if (role === 'manager') need(orgUnitId != null, 'مدیر دپارتمان باید به یک دپارتمان متصل باشد');
  if (orgUnitId != null) {
    const unit = db.prepare('SELECT * FROM org_units WHERE id=? AND org_id=?').get(orgUnitId, org);
    need(unit, 'واحد سازمانی پیدا نشد');
    need(role !== 'manager' || unit.type === 'department', 'مدیر دپارتمان باید به یک دپارتمان متصل باشد');
    labels = unitLabels(db, org, orgUnitId);
  }
  const jobTitle = optionalText(body.job_title, 'عنوان شغلی', 120) || '';
  if (role === 'manager' && orgUnitId != null) {
    const currentLead = db.prepare('SELECT lead_user_id FROM org_units WHERE id=?').get(orgUnitId)?.lead_user_id;
    need(!currentLead, 'این دپارتمان از قبل مدیر دارد', 409);
  }
  const id = Number(db.prepare('INSERT INTO users(org_id,name,email,pass,role,owner,manager_id,department,team,job_title,org_unit_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    .run(org, text(body.name, 'نام'), email, auth.hash(String(body.password)), role, +(role === 'owner'), managerId, labels.department, labels.team, jobTitle, orgUnitId).lastInsertRowid);
  if (role === 'manager' && orgUnitId != null) {
    db.prepare('UPDATE org_units SET lead_user_id=? WHERE id=?').run(id, orgUnitId);
    const candidates = db.prepare("SELECT id,org_unit_id FROM users WHERE org_id=? AND role='employee' AND manager_id=?").all(org, managerId);
    for (const candidate of candidates) {
      if (unitPath(db, org, candidate.org_unit_id).department?.id === orgUnitId) db.prepare('UPDATE users SET manager_id=? WHERE id=?').run(id, candidate.id);
    }
  }
  return id;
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
  const users = db.prepare(`SELECT id,name,email,role,owner,manager_id,department,team,job_title,org_unit_id FROM users WHERE org_id=? AND id IN (${ids.map(() => '?').join(',')}) ORDER BY CASE role WHEN 'owner' THEN 0 WHEN 'manager' THEN 1 ELSE 2 END,department,name`).all(u.org_id, ...ids);
  const activity = db.prepare('SELECT user_id,user,text,at FROM activity WHERE org_id=? ORDER BY id DESC LIMIT 100').all(u.org_id)
    .filter(x => set.has(x.user_id)).slice(0, 30);
  const feedback = db.prepare('SELECT f.id,f.from_user_id,f.to_user_id,f.kpi_id,f.body,f.created_at,fu.name AS from_name,tu.name AS to_name,k.title AS kpi_title FROM feedback f JOIN users fu ON fu.id=f.from_user_id JOIN users tu ON tu.id=f.to_user_id LEFT JOIN kpis k ON k.id=f.kpi_id WHERE f.org_id=? ORDER BY f.created_at DESC LIMIT 100').all(u.org_id)
    .filter(f => isOwner(u) || (isManager(u) ? (f.from_user_id === u.id || set.has(f.to_user_id)) : f.to_user_id === u.id));
  const me = { id: u.id, org_id: u.org_id, name: u.name, email: u.email, role: isOwner(u) ? 'owner' : u.role, owner: isOwner(u), manager_id: u.manager_id, department: u.department || '', team: u.team || '', job_title: u.job_title || '', org_unit_id: u.org_unit_id ?? null };
  return {
    me, users, goals, kpis, tasks, projects, activity, feedback,
    org: db.prepare('SELECT name FROM orgs WHERE id=?').get(u.org_id).name,
    orgUnits: db.prepare('SELECT id,parent_id,type,name,code,description,color,status,lead_user_id,sort_order FROM org_units WHERE org_id=? ORDER BY sort_order,id').all(u.org_id).filter(unit => isOwner(u) || (isManager(u) && (() => { const path = unitPath(db, u.org_id, unit.id); return path.department?.id === unitPath(db, u.org_id, u.org_unit_id)?.department?.id; })())),
    permissions: { canManageOrg: isOwner(u), canManageHierarchy: isOwner(u), canManageTeam: isOwner(u) || isManager(u), canEditBusiness: isOwner(u) || isManager(u) }
  };
}

function audit(db, u, entity, action, detail) {
  db.prepare('INSERT INTO audit(org_id,user_id,entity,action,detail,at) VALUES(?,?,?,?,?,?)').run(u.org_id, u.id, entity, action, detail || '', Date.now());
}
function hierarchy(db, u) {
  need(isOwner(u), 'فقط مالک شرکت اجازه دارد', 403);
  const units = db.prepare('SELECT id,parent_id,type,name,code,description,color,status,lead_user_id,sort_order,created_at FROM org_units WHERE org_id=? ORDER BY sort_order,id').all(u.org_id);
  const users = db.prepare('SELECT id,name,email,role,owner,manager_id,department,team,job_title,org_unit_id FROM users WHERE org_id=? ORDER BY CASE role WHEN \'owner\' THEN 0 WHEN \'manager\' THEN 1 ELSE 2 END,department,name').all(u.org_id);
  return { units, users };
}

function handle(db, u, method, [res, id, sub], b) {
  const owner = isOwner(u), manager = isManager(u), businessAdmin = owner || manager;
  if (method === 'GET' && res === 'state') return state(db, u);
  if (method === 'GET' && res === 'hierarchy') return hierarchy(db, u);
  if (res === 'org-units') {
    need(owner, 'فقط مالک شرکت اجازه‌ی مدیریت واحدهای سازمانی را دارد', 403);
    if (method === 'GET') return hierarchy(db, u).units;
    if (method === 'POST') {
      const unitId = createOrgUnit(db, u, b);
      audit(db, u, `org-unit:${unitId}`, 'create', JSON.stringify({ type: b.type, name: b.name, parent_id: b.parent_id || null }));
      return { id: unitId };
    }
    const current = id ? db.prepare('SELECT * FROM org_units WHERE id=? AND org_id=?').get(+id, u.org_id) : null;
    need(current, 'واحد سازمانی پیدا نشد', 404);
    if (method === 'PUT') {
      const unitId = createOrgUnit(db, u, b, current);
      const ownerId = db.prepare('SELECT id FROM users WHERE org_id=? AND owner=1 ORDER BY id LIMIT 1').get(u.org_id)?.id;
      const assigned = db.prepare('SELECT id,role,org_unit_id FROM users WHERE org_id=? AND org_unit_id IS NOT NULL').all(u.org_id);
      for (const user of assigned) {
        const names = unitLabels(db, u.org_id, user.org_unit_id);
        const department = unitPath(db, u.org_id, user.org_unit_id).department;
        if (user.role === 'employee') {
          const reportingManagerId = department?.lead_user_id || ownerId;
          db.prepare('UPDATE users SET department=?,team=?,manager_id=? WHERE id=?').run(names.department, names.team, reportingManagerId, user.id);
        } else {
          db.prepare('UPDATE users SET department=?,team=? WHERE id=?').run(names.department, names.team, user.id);
        }
      }
      // A leader must belong to the same department as the unit they lead.
      const leaders = db.prepare('SELECT id,lead_user_id FROM org_units WHERE org_id=? AND lead_user_id IS NOT NULL').all(u.org_id);
      for (const item of leaders) {
        const unitDepartment = unitPath(db, u.org_id, item.id).department?.id ?? null;
        const leader = db.prepare('SELECT org_unit_id,owner FROM users WHERE id=? AND org_id=?').get(item.lead_user_id,u.org_id);
        const leaderDepartment = leader?.owner ? null : unitPath(db, u.org_id, leader?.org_unit_id).department?.id ?? null;
        if (!leader || !unitDepartment || leaderDepartment !== unitDepartment) db.prepare('UPDATE org_units SET lead_user_id=NULL WHERE id=?').run(item.id);
      }
      audit(db, u, `org-unit:${unitId}`, 'update', JSON.stringify({ name: b.name, type: b.type, parent_id: b.parent_id }));
      return {};
    }
    if (method === 'DELETE') {
      const children = db.prepare('SELECT COUNT(*) AS n FROM org_units WHERE org_id=? AND parent_id=?').get(u.org_id, current.id).n;
      const members = db.prepare('SELECT COUNT(*) AS n FROM users WHERE org_id=? AND org_unit_id=?').get(u.org_id, current.id).n;
      need(!children && !members, `برای حذف این واحد ابتدا ${children ? 'زیرواحدها' : 'اعضای تخصیص‌یافته'} را جابه‌جا کنید`);
      db.prepare('DELETE FROM org_units WHERE id=? AND org_id=?').run(current.id, u.org_id);
      audit(db, u, `org-unit:${current.id}`, 'delete', current.name);
      return {};
    }
    throw new Fail(405, 'روش درخواست پشتیبانی نمی‌شود');
  }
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
    const orgUnitId = b.org_unit_id == null || b.org_unit_id === '' ? null : Number(b.org_unit_id);
    let managerId, reportingManager;
    if (role === 'manager') {
      need(owner && orgUnitId != null, 'برای ایجاد مدیر، ابتدا یک دپارتمان انتخاب کنید');
      managerId = u.id;
      reportingManager = u;
    } else if (manager) {
      managerId = u.id;
      reportingManager = u;
    } else {
      managerId = b.manager_id ? Number(b.manager_id) : u.id;
      reportingManager = db.prepare('SELECT id,role,owner,org_unit_id FROM users WHERE id=? AND org_id=?').get(managerId, u.org_id);
      need(reportingManager && (reportingManager.role === 'manager' || reportingManager.owner), 'مدیر گزارش‌دهی نامعتبر است');
    }
    if (orgUnitId != null) {
      const path = unitPath(db, u.org_id, orgUnitId);
      if (role === 'manager') need(path.unit.type === 'department', 'مدیر دپارتمان باید به یک دپارتمان متصل شود');
      if (manager) need(path.department?.id === unitPath(db, u.org_id, u.org_unit_id)?.department?.id, 'امکان افزودن عضو به دپارتمان دیگر وجود ندارد', 403);
      if (role === 'employee' && path.department?.id) {
        const head = path.department.lead_user_id;
        if (head) need(managerId === head, 'مسئول گزارش‌دهی باید مدیر همین دپارتمان باشد');
        else if (!reportingManager.owner) need(unitPath(db, u.org_id, reportingManager.org_unit_id).department?.id === path.department.id, 'مدیر گزارش‌دهی باید در همین دپارتمان باشد');
      }
    }
    const uid = newUser(db, u.org_id, b, role, managerId);
    audit(db, u, `user:${uid}`, 'create', JSON.stringify({ role, manager_id: managerId, org_unit_id: orgUnitId }));
    return { id: uid };
  }
  if (res === 'hierarchy' && method === 'PUT') {
    need(owner, 'فقط مالک شرکت اجازه دارد', 403);
    const target = db.prepare('SELECT id,role,manager_id,owner,department,team,job_title,org_unit_id FROM users WHERE id=? AND org_id=?').get(+id, u.org_id);
    need(target && !target.owner && target.id !== u.id, 'عضو پیدا نشد', 404);
    const role = one(['manager', 'employee'])(b.role, 'نقش');
    const orgUnitId = b.org_unit_id === undefined ? target.org_unit_id : (b.org_unit_id === '' || b.org_unit_id == null ? null : Number(b.org_unit_id));
    const path = orgUnitId == null ? null : unitPath(db, u.org_id, orgUnitId);
    if (role === 'manager') need(path?.unit?.type === 'department', 'مدیر دپارتمان باید به یک دپارتمان متصل باشد');
    const managerId = role === 'manager' ? u.id : (b.manager_id == null || b.manager_id === '' ? u.id : Number(b.manager_id));
    const managerRow = db.prepare('SELECT id,role,manager_id,owner,org_unit_id FROM users WHERE id=? AND org_id=?').get(managerId, u.org_id);
    need(managerRow && (managerRow.owner || managerRow.role === 'manager') && managerId !== target.id, 'مدیر گزارش‌دهی نامعتبر است');
    if (role === 'employee' && path?.department) {
      const head = path.department.lead_user_id;
      if (head && head !== target.id) need(managerId === head, 'مسئول گزارش‌دهی باید مدیر همین دپارتمان باشد');
      else if (!head) need(managerRow.owner || unitPath(db, u.org_id, managerRow.org_unit_id).department?.id === path.department.id, 'مدیر گزارش‌دهی باید در همین دپارتمان باشد');
    }
    if (target.role === 'manager' && role === 'manager' && target.org_unit_id !== orgUnitId) {
      const reportCount = db.prepare('SELECT COUNT(*) AS n FROM users WHERE org_id=? AND manager_id=?').get(u.org_id,target.id).n;
      need(!reportCount, 'برای انتقال مدیر به دپارتمان دیگر، ابتدا اعضای گزارش‌دهنده را منتقل کنید');
    }
    if (target.role === 'manager' && role === 'employee') {
      const reports = db.prepare('SELECT id FROM users WHERE org_id=? AND manager_id=?').all(u.org_id, target.id);
      if (reports.length) need(b.reassign_reports === true, 'ابتدا اعضای این مدیر را به مدیر دیگری منتقل کنید');
      if (reports.length) db.prepare('UPDATE users SET manager_id=? WHERE org_id=? AND manager_id=?').run(u.id, u.org_id, target.id);
      db.prepare('UPDATE org_units SET lead_user_id=NULL WHERE org_id=? AND lead_user_id=?').run(u.org_id, target.id);
    }
    if (target.role !== 'manager' && role === 'manager' && path) {
      const existingLead = path.unit.lead_user_id;
      need(!existingLead || existingLead === target.id, 'این دپارتمان از قبل مدیر دارد', 409);
      db.prepare('UPDATE org_units SET lead_user_id=? WHERE id=?').run(target.id, path.unit.id);
    }
    if (target.role === 'manager' && role === 'manager' && target.org_unit_id && target.org_unit_id !== orgUnitId) {
      db.prepare('UPDATE org_units SET lead_user_id=NULL WHERE org_id=? AND lead_user_id=?').run(u.org_id, target.id);
      if (path) {
        const existingLead = db.prepare('SELECT lead_user_id FROM org_units WHERE id=?').get(path.unit.id)?.lead_user_id;
        need(!existingLead || existingLead === target.id, 'دپارتمان مقصد از قبل مدیر دارد', 409);
        db.prepare('UPDATE org_units SET lead_user_id=? WHERE id=?').run(target.id, path.unit.id);
      }
    }
    const oldDepartmentId = unitPath(db, u.org_id, target.org_unit_id).department?.id ?? null;
    const newDepartmentId = path?.department?.id ?? null;
    if (oldDepartmentId !== newDepartmentId) {
      const ledUnits = db.prepare('SELECT id FROM org_units WHERE org_id=? AND lead_user_id=?').all(u.org_id,target.id);
      for (const ledUnit of ledUnits) {
        const ledDepartmentId = unitPath(db, u.org_id, ledUnit.id).department?.id ?? null;
        if (ledDepartmentId !== newDepartmentId) db.prepare('UPDATE org_units SET lead_user_id=NULL WHERE id=?').run(ledUnit.id);
      }
    }
    const labels = orgUnitId == null ? {
      department: b.department == null ? target.department : (optionalText(b.department, 'دپارتمان', 120) || ''),
      team: b.team == null ? target.team : (optionalText(b.team, 'گروه کاری', 120) || '')
    } : unitLabels(db, u.org_id, orgUnitId);
    const jobTitle = b.job_title == null ? target.job_title : (optionalText(b.job_title, 'عنوان شغلی', 120) || '');
    db.prepare('UPDATE users SET role=?,owner=0,manager_id=?,department=?,team=?,job_title=?,org_unit_id=? WHERE id=? AND org_id=?')
      .run(role, managerId, labels.department, labels.team, jobTitle, orgUnitId, target.id, u.org_id);
    audit(db, u, `user:${target.id}`, 'hierarchy', JSON.stringify({ from: [target.role, target.manager_id, target.org_unit_id], to: [role, managerId, orgUnitId] }));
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

const NAMES = { goals: 'هدف', kpis: 'شاخص', tasks: 'وظیفه', projects: 'پروژه', users: 'عضو', org: 'کسب‌وکار', password: 'رمز', feedback: 'بازخورد', hierarchy: 'ساختار سازمانی', 'org-units': 'واحد سازمانی' };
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
