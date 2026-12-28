// Demo data only, kept in its own database (data/demo.db).
const path = require('node:path');
const db = require('./db')(process.env.DB_PATH || path.join(__dirname, '../data/demo.db'));
const api = require('./api');
const EMAIL = 'arash@demo.local', PASS = 'demo12345';
if (!db.prepare('SELECT 1 FROM users WHERE email=?').get(EMAIL)) {
  const iso = days => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
  const org = Number(db.prepare('INSERT INTO orgs(name) VALUES(?)').run('شرکت نمونه').lastInsertRowid);
  const user = (name, email, role, managerId = null) => api.newUser(db, org, { name, email, password: PASS }, role, managerId);
  const owner = user('آرش', EMAIL, 'owner');
  const manager = user('سارا محمدی', 'sara@demo.local', 'manager', owner);
  const employeeIds = [
    user('علی رضایی', 'ali@demo.local', 'employee', manager),
    user('مریم احمدی', 'maryam@demo.local', 'employee', manager),
    user('رضا کریمی', 'reza@demo.local', 'employee', manager)
  ];
  const people = [owner, manager, ...employeeIds];
  const me = { id: owner, org_id: org, role: 'owner', owner: 1, name: 'آرش', manager_id: null };
  const add = (res, body) => api.route(db, me, 'POST', [res], body).id;
  const goals = ['رشد فروش', 'رضایت مشتری', 'کیفیت و سرعت محصول', 'کنترل هزینه'].map((title, i) => add('goals', { title, due: iso(40 + i * 20), owner_id: people[i] }));
  const projects = [['وب‌سایت جدید', 'active'], ['اپلیکیشن موبایل', 'active'], ['سامانه پشتیبانی', 'planned'], ['مهاجرت سرور', 'done']].map(([title, state], i) => add('projects', { title, state, due: iso(i === 3 ? -20 : 30 + i * 25), owner_id: people[i % people.length] }));
  const records = [
    ['فروش ماهانه', 'فروش', 'میلیون تومان', 900, 'up', 520, 940, 0, owner],
    ['مشتری جدید', 'فروش', 'نفر', 120, 'up', 60, 104, 0, employeeIds[0]],
    ['نرخ تبدیل', 'بازاریابی', '٪', 5, 'up', 2.1, 3.4, 0, employeeIds[1]],
    ['رضایت مشتری', 'پشتیبانی', 'امتیاز', 90, 'up', 74, 92, 1, employeeIds[0]],
    ['زمان پاسخ', 'پشتیبانی', 'ساعت', 4, 'down', 11, 4.6, 1, employeeIds[2]],
    ['باگ‌های باز', 'محصول', 'مورد', 15, 'down', 48, 31, 2, employeeIds[0]],
    ['پایداری سرویس', 'محصول', '٪', 99.9, 'up', 98.7, 99.95, 2, manager],
    ['هزینه عملیاتی', 'مالی', 'میلیون تومان', 300, 'down', 390, 285, 3, owner],
    ['حاشیه سود', 'مالی', '٪', 30, 'up', 18, 26, 3, employeeIds[1]]
  ];
  records.forEach(([title, category, unit, target, direction, from, to, goalIndex, ownerId], i) => {
    const id = add('kpis', { title, category, unit, target, direction, warn: 80, start: iso(-340), due: iso(30), owner_id: ownerId, goal_id: goals[goalIndex] });
    for (let month = 0; month < 12; month++) {
      const value = from + (to - from) * month / 11 + (month % 11 ? Math.sin(month * 2 + i) * (to - from) * .08 : 0);
      api.route(db, me, 'POST', ['kpis', id, 'measurements'], { date: iso(-330 + month * 30), value: +value.toFixed(2) });
    }
    ['تحلیل وضعیت', 'اجرای اقدام اصلاحی', 'بازبینی نتایج', 'گزارش به تیم'].forEach((title2, j) => add('tasks', {
      title: `${title2}: ${title}`, due: iso((i * 7 + j * 11) % 45 - 12), priority: ['high', 'mid', 'low'][(i + j) % 3],
      status: ['done', 'doing', 'todo', 'done'][(i + j * 3) % 4], owner_id: [owner, manager, ...employeeIds][(i + j) % people.length],
      goal_id: goals[goalIndex], kpi_id: id, project_id: projects[(i + j) % projects.length]
    }));
  });
} else {
  // Keep the shipped demo account set representative of all three roles after migrations.
  const owner = db.prepare('SELECT id FROM users WHERE email=?').get(EMAIL);
  const manager = db.prepare("SELECT id FROM users WHERE org_id=(SELECT org_id FROM users WHERE email=?) AND email='sara@demo.local'").get(EMAIL);
  if (owner && manager) {
    db.prepare("UPDATE users SET role='manager',owner=0,manager_id=? WHERE id=? AND id<>?").run(owner.id, manager.id, owner.id);
    db.prepare("UPDATE users SET role='employee',owner=0,manager_id=? WHERE org_id=(SELECT org_id FROM users WHERE email=?) AND id NOT IN (?,?)").run(manager.id, EMAIL, owner.id, manager.id);
  }
}
console.log(`Demo login: ${EMAIL} / ${PASS}`);
db.close();
