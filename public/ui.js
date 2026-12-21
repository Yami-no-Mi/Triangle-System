const ICON = { '': 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', goals: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', kpis: 'M4 20V10m6 10V4m6 16v-7M3 20h18', tasks: 'M4 12l5 5L20 6', projects: 'M3 6h6l2 3h10v11H3z', reports: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7', users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 10c0-8 14-8 14 0M17 5c3 1 3 5 0 6m2 3c2 1 3 3 3 7', settings: 'M4 7h10m4 0h2M4 17h2m4 0h10M16 4v6M8 14v6', bell: 'M6 16v-6a6 6 0 0 1 12 0v6l2 2H4zm4 5h4', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12l5 5', moon: 'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z', menu: 'M4 6h16M4 12h16M4 18h16', edit: 'M4 20h4L19 9l-4-4L4 16z', del: 'M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-2v4', plus: 'M12 5v14M5 12h14', out: 'M9 4H4v16h5M15 8l4 4-4 4m4-4H9' };
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const ib = (attr, value, name, tip, cls = '') => `<button type="button" class="ib ${cls}" ${attr}="${value}" aria-label="${tip}" data-tip="${tip}">${icon(name)}</button>`;
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { return null; } };
document.documentElement.dataset.theme = store('theme') || 'light';
const toggleTheme = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; store('theme', t); };
function toast(message) {
  $('#toast')?.remove();
  const t = Object.assign(document.createElement('div'), { id: 'toast', textContent: message }); t.setAttribute('role', 'status');
  document.body.append(t); setTimeout(() => t.remove(), 4000);
}
const ask = (title, body, verb) => new Promise(done => {
  const d = $('#dlg'); d.innerHTML = `<form method="dialog"><h2>${title}</h2><p>${body}</p><button value="no" autofocus>انصراف</button> <button value="yes" class="danger">${verb}</button></form>`;
  d.returnValue = ''; d.addEventListener('close', () => done(d.returnValue === 'yes'), { once: true }); d.showModal();
});
function validation(form) {
  form.noValidate = true;
  const mark = (el, msg) => { el.setAttribute('aria-invalid', !!msg); (el.parentElement.querySelector('em') || el.parentElement.appendChild(document.createElement('em'))).textContent = msg; return !msg; };
  const check = el => mark(el, el.validity.valueMissing ? 'این فیلد را پر کنید' : el.validity.typeMismatch ? 'ایمیل را مانند name@domain.com وارد کنید' : '');
  form.onfocusout = e => e.target.matches('input') && check(e.target);
  form.oninput = form.onfocusin = e => e.target.matches('[aria-invalid=true]') && mark(e.target, '');
  return () => { const bad = [...form.querySelectorAll('input')].filter(el => !check(el)); bad[0]?.focus(); return !bad.length; };
}
function alerts() {
  const soon = new Date(Date.now() + 3 * 864e5).toLocaleDateString('en-CA'), open = S.tasks.filter(t => t.status !== 'done');
  return [...open.filter(overdue).map(t => ['bad', `عقب‌افتاده: ${t.title}`, 'tasks']), ...open.filter(t => !overdue(t) && t.due <= soon).map(t => ['warn', `مهلت نزدیک: ${t.title}`, 'tasks']), ...S.kpis.filter(k => k.status !== 'ok').map(k => [k.status, `${STATUS[k.status]}: ${k.title}`, 'kpis'])];
}
function notifications() {
  const d = $('#side');
  d.innerHTML = `<form method="dialog"><button>بستن</button></form><h2>اعلان‌ها</h2>${alerts().map(([c, t, p]) => `<p class="${c}"><a href="#${p}">${esc(t)}</a></p>`).join('') || '<p class="mute">مورد نیازمند اقدامی نیست.</p>'}`;
  d.onclick = e => e.target.closest('a') && d.close(); d.showModal();
}
function palette() {
  const d = $('#dlg'); if (d.open) return;
  const all = [...Object.entries(PAGES).filter(([p]) => p !== 'users' || S.me.role === 'manager').map(([p, t]) => [t, 'صفحه', p, '']), ...['kpis', 'tasks', 'goals', 'projects'].flatMap(p => S[p].map(r => [r.title, PAGES[p], p, r.title]))];
  let found = [];
  d.innerHTML = '<input id="cmd" type="search" aria-label="جست‌وجوی سراسری" placeholder="نام صفحه، شاخص، وظیفه، هدف یا پروژه" autocomplete="off"><div class="results"></div>';
  const list = d.querySelector('.results');
  const show = q => { found = all.filter(x => x[0].includes(q)).slice(0, 8); list.innerHTML = found.map((x, i) => `<a href="#${x[2]}" data-i="${i}">${esc(x[0])}<small class="mute">${x[1]}</small></a>`).join('') || '<p class="mute">چیزی پیدا نشد. عبارت کوتاه‌تری امتحان کنید.</p>'; };
  const go = i => { const x = found[i]; if (!x) return; d.close(); history.pushState(null, '', '#' + x[2]); query = x[3]; filter = ''; asBoard = false; render(); };
  list.onclick = e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); go(a.dataset.i); } };
  $('#cmd').oninput = e => show(e.target.value); $('#cmd').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(0); } };
  show(''); d.showModal();
}
document.addEventListener('keydown', e => { if (S && ((e.ctrlKey || e.metaKey) && e.code === 'KeyK')) { e.preventDefault(); palette(); } });
function shell(page, body) {
  const link = p => `<a href="#${p}" class="${p === page ? 'on' : ''}" ${p === page ? 'aria-current="page"' : ''}>${icon(p)}${PAGES[p]}</a>`, mgr = S.me.role === 'manager';
  return `<div class="app"><aside><b>${esc(S.org)}</b><small>داشبورد</small>${link('')}${link('reports')}<small>اجرا</small>${['goals', 'kpis', 'tasks', 'projects'].map(link).join('')}<small>مدیریت</small>${mgr ? link('users') : ''}${link('settings')}</aside><div>
  <div class="top">${ib('data-ui', 'menu', 'menu', 'باز کردن منو', 'menu')}<button type="button" data-ui="search">${icon('search')} جست‌وجو <small class="mute who">Ctrl+K</small></button><span class="grow"></span>${ib('data-ui', 'theme', 'moon', 'تغییر پوسته')}${ib('data-ui', 'bell', 'bell', `مشاهده‌ی ${num(alerts().length)} اعلان`)}<span class="avatar" aria-hidden="true">${esc(S.me.name[0])}</span><span class="who">${esc(S.me.name)}<br><small class="mute">${mgr ? 'مدیر' : 'عضو'}</small></span>${ib('data-ui', 'out', 'out', 'خروج از حساب')}</div><main>${body}</main></div></div>`;
}
