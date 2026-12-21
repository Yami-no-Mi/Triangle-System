// Demo data only, kept in its own database (data/demo.db).
const path = require('node:path');
const db = require('./db')(process.env.DB_PATH || path.join(__dirname, '../data/demo.db'));
const api = require('./api');
const EMAIL = 'arash@demo.local', PASS = 'demo12345';
if (!db.prepare('SELECT 1 FROM users WHERE email=?').get(EMAIL)) {
  const iso = days => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
  const org = Number(db.prepare('INSERT INTO orgs(name) VALUES(?)').run('شرکت نمونه').lastInsertRowid);
  const user = (name, email, role) => api.newUser(db, org, { name, email, password: PASS }, role);
  const boss = user('آرش', EMAIL, 'manager'), me = { id: boss, org_id: org, role: 'manager', name: 'آرش' };
  const people = [boss, ...[['سارا محمدی', 'sara'], ['علی رضایی', 'ali'], ['مریم احمدی', 'maryam'], ['رضا کریمی', 'reza']].map(([n, e]) => user(n, e + '@demo.local', 'member'))];
  const add = (res, b) => api.route(db, me, 'POST', [res], b).id;
  const goals = ['رشد فروش', 'رضایت مشتری', 'کیفیت و سرعت محصول', 'کنترل هزینه'].map((title, i) => add('goals', { title, due: iso(40 + i * 20), owner_id: people[i] }));
  const projects = [['وب‌سایت جدید', 'active'], ['اپلیکیشن موبایل', 'active'], ['سامانه پشتیبانی', 'planned'], ['مهاجرت سرور', 'done']].map(([title, state], i) => add('projects', { title, state, due: iso(i === 3 ? -20 : 30 + i * 25), owner_id: people[i + 1] }));
  // title, category, unit, target, direction, first value, last value, goal, owner
  [['فروش ماهانه', 'فروش', 'میلیون تومان', 900, 'up', 520, 940, 0, 0], ['مشتری جدید', 'فروش', 'نفر', 120, 'up', 60, 104, 0, 1], ['نرخ تبدیل', 'بازاریابی', '٪', 5, 'up', 2.1, 3.4, 0, 3],
    ['رضایت مشتری', 'پشتیبانی', 'امتیاز', 90, 'up', 74, 92, 1, 1], ['زمان پاسخ', 'پشتیبانی', 'ساعت', 4, 'down', 11, 4.6, 1, 4], ['باگ‌های باز', 'محصول', 'مورد', 15, 'down', 48, 31, 2, 2],
    ['پایداری سرویس', 'محصول', '٪', 99.9, 'up', 98.7, 99.95, 2, 4], ['هزینه عملیاتی', 'مالی', 'میلیون تومان', 300, 'down', 390, 285, 3, 0], ['حاشیه سود', 'مالی', '٪', 30, 'up', 18, 26, 3, 3]].forEach(([title, category, unit, target, direction, from, to, g, o], i) => {
    const id = add('kpis', { title, category, unit, target, direction, warn: 80, start: iso(-340), due: iso(30), owner_id: people[o], goal_id: goals[g] });
    for (let m = 0; m < 12; m++) api.route(db, me, 'POST', ['kpis', id, 'measurements'], { date: iso(-330 + m * 30), value: +(from + (to - from) * m / 11 + (m % 11 ? Math.sin(m * 2 + i) * (to - from) * .08 : 0)).toFixed(2) });
    ['تحلیل وضعیت', 'اجرای اقدام اصلاحی', 'بازبینی نتایج', 'گزارش به تیم'].forEach((t, j) => add('tasks', { title: `${t}: ${title}`, due: iso((i * 7 + j * 11) % 45 - 12), priority: ['high', 'mid', 'low'][(i + j) % 3], status: ['done', 'doing', 'todo', 'done'][(i + j * 3) % 4], owner_id: people[(o + j) % 5], goal_id: goals[g], kpi_id: id, project_id: projects[(i + j) % 4] }));
  });
}
console.log(`Demo login: ${EMAIL} / ${PASS}`);
db.close();
