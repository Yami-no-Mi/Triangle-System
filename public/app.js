const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = v => v == null ? '—' : Number(v).toLocaleString('fa-IR');
const day = d => new Date(d + 'T12:00').toLocaleDateString('fa-IR');
const today = () => new Date().toLocaleDateString('en-CA');
const STATUS = { ok: '✓ محقق‌شده', warn: '! در معرض خطر', bad: '✕ بحرانی', nodata: '؟ بدون داده' };
const OPT = { state: { planned: 'برنامه‌ریزی‌شده', active: 'فعال', done: 'پایان‌یافته' }, direction: { up: 'بیشتر بهتر است', down: 'کمتر بهتر است' }, priority: { high: 'زیاد', mid: 'متوسط', low: 'کم' }, status: { todo: 'انجام‌نشده', doing: 'در حال انجام', done: 'انجام‌شده' } };
const PAGES = { '': 'نمای کلی', goals: 'اهداف', kpis: 'شاخص‌ها', tasks: 'وظایف', projects: 'پروژه‌ها', reports: 'گزارش‌ها', users: 'تیم', settings: 'تنظیمات' };
const FIELDS = {
  goals: { title: 'عنوان', due: 'مهلت', owner_id: 'مسئول' },
  kpis: { title: 'نام شاخص', category: 'دسته', unit: 'واحد', target: 'مقدار هدف', direction: 'جهت مطلوب', warn: 'آستانه‌ی خطر (٪ تحقق)', start: 'شروع بازه', due: 'پایان بازه', owner_id: 'مسئول', goal_id: 'هدف' },
  tasks: { title: 'عنوان', due: 'مهلت', priority: 'اولویت', status: 'وضعیت', owner_id: 'مسئول', goal_id: 'هدف', kpi_id: 'شاخص', project_id: 'پروژه' },
  projects: { title: 'نام پروژه', due: 'مهلت', state: 'وضعیت', owner_id: 'مسئول' },
  users: { name: 'نام', email: 'ایمیل', password: 'رمز اولیه' },
};
const SOURCE = { owner_id: 'users', goal_id: 'goals', kpi_id: 'kpis', project_id: 'projects' };
const NOUN = { goals: 'هدف', kpis: 'شاخص', tasks: 'وظیفه', projects: 'پروژه', users: 'عضو' };
let months = 12;
let S, query = '', filter = '', asBoard = false, trend;
async function call(method, url, body) {
  const r = await fetch('/api/' + url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).catch(() => { throw new Error('ارتباط با سرور برقرار نشد. پنجره‌ی برنامه را باز نگه دارید و دوباره تلاش کنید.'); });
  const data = await r.json();
  if (!r.ok) throw Object.assign(new Error(data.error), { code: r.status });
  return data;
}
async function load() {
  try { S = await call('GET', 'state'); render(); }
  catch (e) { if (e.code === 401) return authScreen(); $('#root').innerHTML = `<p class="auth err">${esc(e.message)} <button onclick="load()">تلاش دوباره</button></p>`; }
}
const name = (list, id) => esc(S[list].find(x => x.id === id)?.[list === 'users' ? 'name' : 'title'] ?? '—');
const badge = k => `<span class="${k.status}">${STATUS[k.status]}</span>`;
const overdue = t => t.status !== 'done' && t.due < today();
function authScreen(reg) {
  const f = reg ? { org: 'نام کسب‌وکار', name: 'نام شما', email: 'ایمیل', password: 'رمز (حداقل ۸ نویسه)' } : { email: 'ایمیل', password: 'رمز' };
  $('#root').innerHTML = `<form class="auth card"><h1>${reg ? 'ساخت کسب‌وکار' : 'ورود'}</h1>${Object.entries(f).map(([k, l]) => `<label>${l}<input name="${k}" type="${k === 'password' || k === 'email' ? k : 'text'}" required></label>`).join('')}<p class="err"></p><button class="main">${reg ? 'ساخت حساب' : 'ورود'}</button> <button type="button">${reg ? 'حساب دارم' : 'کسب‌وکار جدید'}</button></form>`;
  $('form button[type=button]').onclick = () => authScreen(!reg);
  submit($('form'), d => call('POST', reg ? 'register' : 'login', d));
}
function submit(form, action) {
  const valid = validation(form);
  form.onsubmit = async e => {
    e.preventDefault();
    if (!valid()) return;
    const b = form.querySelector('.main'); b.disabled = true;
    try { const had = S; await action(Object.fromEntries(new FormData(form))); if (form.dataset.draft) store(form.dataset.draft, null); $('#dlg').close(); await load(); if (had) toast('تغییرات ذخیره شد'); }
    catch (x) { form.querySelector('.err').textContent = x.message; b.disabled = false; }
  };
}
function dialog(title, fields, values, action) {
  const input = (k, l) => {
    const v = values[k] ?? '';
    const opts = OPT[k] ? Object.entries(OPT[k]) : SOURCE[k] ? [['', '—'], ...S[SOURCE[k]].map(x => [x.id, x.name ?? x.title])] : null;
    if (opts) return `<label>${l}<select name="${k}">${opts.map(([id, t]) => `<option value="${id}" ${String(id) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
    const type = ['due', 'start', 'date'].includes(k) ? 'date' : ['target', 'warn', 'value'].includes(k) ? 'number' : k === 'password' || k === 'current' ? 'password' : 'text';
    return `<label>${l}<input name="${k}" type="${type}" step="any" value="${esc(v)}" required></label>`;
  };
  $('#dlg').innerHTML = `<form><h2>${title}</h2>${Object.entries(fields).map(f => input(...f)).join('')}<p class="err"></p><button class="main">ذخیره‌ی تغییرات</button> <button type="button">انصراف</button></form>`;
  const form = $('#dlg form'), key = `draft:${S.me.id}:${title}:${values.id || ''}`, draft = JSON.parse(store(key) || '{}');
  form.dataset.draft = key;
  for (const [k, v] of Object.entries(draft)) if (form.elements[k]) form.elements[k].value = v;
  form.addEventListener('input', () => store(key, JSON.stringify(Object.fromEntries([...new FormData(form)].filter(([k]) => !['password', 'current'].includes(k))))));
  $('#dlg button[type=button]').onclick = () => { store(key, null); $('#dlg').close(); };
  submit($('#dlg form'), action);
  $('#dlg').showModal();
}
function table(page) {
  const mgr = S.me.role === 'manager';
  const rows = S[page].filter(r => (r.title ?? r.name).includes(query) && (!filter || r.status === filter));
  if (!rows.length) return query || filter ? '<div class="empty"><h2>نتیجه‌ای با این فیلتر پیدا نشد</h2><p>عبارت کوتاه‌تری امتحان کنید.</p><button data-clear="1">پاک کردن فیلترها</button></div>' : `<div class="empty"><h2>هنوز ${NOUN[page]}ی ثبت نشده</h2><p class="mute">${mgr ? 'با اولین مورد، داشبورد شروع به محاسبه می‌کند.' : 'مواردی که به شما سپرده شود اینجا دیده می‌شود.'}</p>${mgr ? `<button class="main" data-add="1">افزودن ${NOUN[page]}</button>` : ''}</div>`;
  const cols = {
    projects: { 'پروژه': r => esc(r.title), 'مسئول': r => name('users', r.owner_id), 'وضعیت': r => OPT.state[r.state], 'مهلت': r => day(r.due), 'پیشرفت': r => `<progress max="${r.total || 1}" value="${r.done}"></progress> ${num(r.done)} از ${num(r.total)}` },
    goals: { 'هدف': r => esc(r.title), 'مسئول': r => name('users', r.owner_id), 'مهلت': r => day(r.due), 'پیشرفت (وظایف)': r => `<progress max="${r.total || 1}" value="${r.done}"></progress> ${num(r.done)} از ${num(r.total)}`, 'شاخص‌ها': r => S.kpis.filter(k => k.goal_id === r.id).map(k => esc(k.title)).join('، ') || '—' },
    kpis: { 'شاخص': r => `${esc(r.title)} <small class="mute">${esc(r.category)}</small>`, 'واقعی / هدف': r => `${num(r.actual)} / ${num(r.target)} ${esc(r.unit)}`, 'تحقق': r => r.attainment == null ? '—' : num(r.attainment) + '٪', 'وضعیت': badge, 'بازه': r => `${day(r.start)} تا ${day(r.due)}`, 'مسئول': r => name('users', r.owner_id), 'وظایف': r => num(S.tasks.filter(t => t.kpi_id === r.id).length) },
    tasks: { 'وظیفه': r => esc(r.title), 'مسئول': r => name('users', r.owner_id), 'مهلت': r => `<span class="${overdue(r) ? 'bad' : ''}">${day(r.due)}${overdue(r) ? ' (عقب‌افتاده)' : ''}</span>`, 'اولویت': r => OPT.priority[r.priority], 'وضعیت': r => `<select data-status="${r.id}">${Object.entries(OPT.status).map(([v, t]) => `<option value="${v}" ${v === r.status ? 'selected' : ''}>${t}</option>`).join('')}</select>`, 'هدف / شاخص': r => `${name('goals', r.goal_id)} / ${name('kpis', r.kpi_id)}` },
    users: { 'نام': r => esc(r.name), 'ایمیل': r => esc(r.email), 'نقش': r => r.role === 'manager' ? 'مدیر' : 'عضو' },
  }[page];
  const actions = r => (['kpis', 'goals', 'projects'].includes(page) ? ib('data-info', r.id, 'eye', 'مشاهده‌ی جزئیات') : '') + (page === 'kpis' ? ib('data-measure', r.id, 'plus', 'ثبت مقدار') : '') + (mgr && page !== 'users' ? ib('data-edit', r.id, 'edit', `ویرایش ${NOUN[page]}`) : '') + (mgr && r.role !== 'manager' ? ib('data-del', r.id, 'del', `حذف ${NOUN[page]}`) : '');
  return `<table><tr>${Object.keys(cols).map(c => `<th>${c}</th>`).join('')}<th></th></tr>${rows.map(r => `<tr>${Object.values(cols).map(f => `<td>${f(r)}</td>`).join('')}<td>${actions(r)}</td></tr>`).join('')}</table>`;
}
const settings = () => `<div class="two">${card('کسب‌وکار', S.me.role === 'manager' ? `<p>${esc(S.org)}</p><button data-org="1">ویرایش نام</button>` : `<p>${esc(S.org)}</p>`)}${card('امنیت', '<button data-pass="1">تغییر رمز</button>')}${card('ظاهر', '<button data-ui="theme">تغییر پوسته‌ی روشن و تیره</button>')}${card('داده‌ها', '<button data-backup="1">دریافت خروجی JSON</button>')}</div>`;
const content = page => page === 'reports' ? reports() : page === 'settings' ? settings() : page === 'tasks' && asBoard ? board() : `<div class="card">${table(page)}</div>`;
function render() {
  const mgr = S.me.role === 'manager';
  let page = location.hash.slice(1);
  if (!PAGES[page] || (page === 'users' && !mgr)) page = '';
  const list = page && !['reports', 'settings'].includes(page);
  const statuses = page === 'kpis' ? STATUS : page === 'tasks' && !asBoard ? OPT.status : null;
  const tools = `<div class="tools"><h1>${PAGES[page]}</h1>${list ? `<input id="q" type="search" aria-label="جست‌وجو در ${PAGES[page]}" placeholder="جست‌وجو در ${PAGES[page]}">` : ''}${statuses ? `<select id="filter" aria-label="فیلتر وضعیت"><option value="">همه‌ی وضعیت‌ها</option>${Object.entries(statuses).map(([v, t]) => `<option value="${v}" ${v === filter ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}${page === 'tasks' ? `<button data-view="1">${asBoard ? 'نمایش جدول' : 'نمایش کانبان'}</button>` : ''}${!page ? `<select id="months" aria-label="بازه‌ی نمودار روند">${[[3, '۳ ماه اخیر'], [6, '۶ ماه اخیر'], [12, '۱۲ ماه اخیر']].map(([v, t]) => `<option value="${v}" ${v === months ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}${list && mgr ? `<button class="main" data-add="1">افزودن ${NOUN[page]}</button>` : ''}</div>`;
  $('#root').innerHTML = shell(page, tools + (page ? `<div id="list">${content(page)}</div>` : overview()));
  const app = $('.app'), q = $('#q'), draw = () => $('#list').innerHTML = content(page);
  if (q) { q.value = query; q.oninput = () => { query = q.value; draw(); }; }
  app.onchange = async e => {
    const t = e.target, id = t.dataset.status;
    if (t.id === 'trend') { trend = +t.value; render(); }
    if (t.id === 'months') { months = +t.value; render(); }
    if (t.id === 'filter') { filter = t.value; draw(); }
    if (id) { try { await call('PATCH', 'tasks/' + id, { status: t.value }); toast('وضعیت وظیفه ذخیره شد'); } catch (x) { toast(x.message); } load(); }
  };
  app.onclick = async e => {
    const th = e.target.closest('th');
    if (th) { const [head, ...rows] = th.closest('table').rows, i = th.cellIndex, dir = th.dataset.dir = th.dataset.dir === '1' ? -1 : 1; rows.sort((a, b) => dir * a.cells[i].innerText.localeCompare(b.cells[i].innerText, 'fa', { numeric: true })); head.parentElement.append(...rows); return; }
    const b = e.target.closest('button, aside a');
    if (!b) return app.classList.remove('open');
    const { ui, add, edit, del, measure, info, csv: kind, print, view, clear, org, pass, backup } = b.dataset;
    if (ui === 'menu') app.classList.toggle('open');
    if (ui === 'search') palette();
    if (ui === 'theme') toggleTheme();
    if (ui === 'bell') notifications();
    if (ui === 'out') { await call('POST', 'logout', {}); S = null; location.hash = ''; authScreen(); }
    if (view) { asBoard = !asBoard; filter = ''; render(); }
    if (clear) { query = filter = ''; render(); }
    const soon = new Date(Date.now() + 30 * 864e5).toLocaleDateString('en-CA');
    if (add) dialog(`افزودن ${NOUN[page]}`, FIELDS[page], { warn: 80, start: today(), due: soon, owner_id: S.me.id, priority: 'mid', status: 'todo', state: 'active', direction: 'up' }, d => call('POST', page, d));
    if (edit) dialog(`ویرایش ${NOUN[page]}`, FIELDS[page], S[page].find(r => r.id === +edit), d => call('PUT', `${page}/${edit}`, d));
    if (measure) dialog('ثبت مقدار واقعی', { date: 'تاریخ', value: 'مقدار' }, { date: today() }, d => call('POST', `kpis/${measure}/measurements`, d));
    if (info) details(page, +info);
    if (kind) csv(kind);
    if (print) window.print();
    if (org) dialog('ویرایش نام کسب‌وکار', { name: 'نام' }, { name: S.org }, d => call('PUT', 'org', d));
    if (pass) dialog('تغییر رمز', { current: 'رمز فعلی', password: 'رمز جدید (حداقل ۸ نویسه)' }, {}, d => call('POST', 'password', d));
    if (backup) { const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' })); link.download = 'kpi-export.json'; link.click(); }
    if (del) {
      const r = S[page].find(x => x.id === +del), label = esc(r.title ?? r.name);
      if (!await ask(`حذف ${NOUN[page]} «${label}»؟`, page === 'kpis' ? 'سابقه‌ی مقدارهای این شاخص هم پاک می‌شود و برگشت ندارد.' : 'این کار برگشت ندارد.', `حذف ${NOUN[page]}`)) return;
      try { await call('DELETE', `${page}/${del}`); toast('حذف شد'); } catch (x) { toast(x.message); }
      load();
    }
  };
}
window.onhashchange = () => { query = ''; filter = ''; if (S) render(); };
load();
