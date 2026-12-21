const card = (title, body) => `<div class="card"><h2>${title}</h2>${body}</div>`;
const avg = list => { const v = list.filter(k => k.attainment != null); return v.length ? v.reduce((a, k) => a + Math.min(k.attainment, 100), 0) / v.length : 0; };
const share = (a, b) => b ? a / b * 100 : 0;
const byCategory = () => columns([...new Set(S.kpis.map(k => k.category))].map(c => [esc(c), Math.round(avg(S.kpis.filter(k => k.category === c))), 100]));
const goalBars = () => bars(S.goals.map(g => [esc(g.title), g.done, g.total, COLOR.green, `${num(g.done)} از ${num(g.total)}`]));
const taskList = list => list.map(t => `<p>${esc(t.title)} <span class="mute">${OPT.status[t.status]}، ${day(t.due)}</span></p>`).join('') || '<p class="mute">وظیفه‌ای نیست.</p>';
function change(k) {
  const [a, b] = k.history.slice(-2).map(m => m.value);
  if (b == null || a === b) return '<small class="mute">بدون تغییر قابل مقایسه</small>';
  const good = (b > a) === (k.direction === 'up');
  return `<small class="${good ? 'ok' : 'bad'}">${b > a ? '▲' : '▼'} ${a ? num(Math.round(Math.abs(b - a) / Math.abs(a) * 100)) + '٪ ' : ''}${good ? 'بهتر' : 'بدتر'} از ثبت قبل</small>`;
}
function overview() {
  const late = S.tasks.filter(overdue), risk = S.kpis.filter(k => k.status !== 'ok'), done = S.tasks.filter(t => t.status === 'done').length;
  const stat = (label, value, extra) => `<div class="card stat"><div>${label}<strong>${value}</strong></div>${extra || ''}</div>`;
  const focus = [...S.kpis].sort((a, b) => (a.attainment ?? -1) - (b.attainment ?? -1)).slice(0, 4);
  const k = S.kpis.find(x => x.id === trend) || S.kpis.find(x => x.history.length);
  const next = S.tasks.filter(t => t.status !== 'done' && !overdue(t)).slice(0, 6);
  const onTime = 100 - share(late.length, S.tasks.length), health = avg(S.kpis) * .6 + onTime * .4;
  const since = new Date(Date.now() - months * 30.5 * 864e5).toLocaleDateString('en-CA');
  return `<div class="grid">${stat('امتیاز سلامت کسب‌وکار', num(Math.round(health)) + ' از ۱۰۰<small class="mute" style="display:block;font-size:12px">۶۰٪ تحقق شاخص، ۴۰٪ وظایف به‌موقع</small>', ring(health, health >= 80 ? COLOR.ok : health >= 60 ? COLOR.warn : COLOR.bad))}${stat('میانگین تحقق شاخص‌ها', num(Math.round(avg(S.kpis))) + '٪', ring(avg(S.kpis)))}${stat('وظایف انجام‌شده', `${num(done)} از ${num(S.tasks.length)}`, ring(share(done, S.tasks.length)))}${stat('کارهای عقب‌افتاده', `<span class="bad">${num(late.length)}</span>`)}</div>
  <div class="grid">${focus.map(f => `<div class="card">${esc(f.title)}<strong>${num(f.actual)} <small>${esc(f.unit)}</small></strong>${badge(f)} <small class="mute">هدف ${num(f.target)}</small>${line(f.history, f.target, true)}${change(f)}</div>`).join('')}</div>
  <div class="two">${card('روند شاخص', k ? `<select id="trend">${S.kpis.map(o => `<option value="${o.id}" ${o === k ? 'selected' : ''}>${esc(o.title)}</option>`).join('')}</select>${line(k.history.filter(m => m.date >= since), k.target)}` : line([]))}
  ${card('درصد تحقق هدف هر شاخص', bars(S.kpis.map(x => [esc(x.title), x.attainment || 0, 100, COLOR[x.status], `${STATUS[x.status]} ${x.attainment == null ? '' : num(x.attainment) + '٪'}`])))}
  ${card('وضعیت شاخص‌ها', donut(Object.entries(STATUS).map(([s, t]) => [t, S.kpis.filter(x => x.status === s).length, COLOR[s]])))}
  ${card('وضعیت وظایف', donut(Object.entries(OPT.status).map(([s, t], i) => [t, S.tasks.filter(x => x.status === s).length, [COLOR.nodata, COLOR.info, COLOR.green][i]])))}
  ${card('میانگین تحقق به تفکیک دسته (٪)', byCategory())}
  ${card('بار کاری باز هر نفر', columns(S.users.map(u => [esc(u.name.split(' ')[0]), S.tasks.filter(t => t.owner_id === u.id && t.status !== 'done').length, Math.max(1, S.tasks.filter(t => t.status !== 'done').length / 2)])))}
  ${card('پیشرفت اهداف', goalBars())}
  ${card('هشدارها و اقدام‌ها', `<div class="scroll">${late.map(t => `<p class="bad">✕ «${esc(t.title)}» عقب افتاده؛ پیگیری با ${name('users', t.owner_id)}</p>`).join('')}${risk.map(x => `<p class="${x.status}">${STATUS[x.status]}: ${esc(x.title)}</p>`).join('') || ''}</div>`)}
  ${card('مهلت‌های پیش رو', taskList(next))}
  ${card('فعالیت‌های اخیر', `<div class="scroll">${S.activity.map(x => `<p>${esc(x.user)}: ${esc(x.text)} <small class="mute">${new Date(x.at).toLocaleString('fa-IR')}</small></p>`).join('') || '<p class="mute">هنوز فعالیتی ثبت نشده.</p>'}</div>`)}</div>`;
}
function team() {
  return S.users.map(u => { const t = S.tasks.filter(x => x.owner_id === u.id), k = S.kpis.filter(x => x.owner_id === u.id);
    return { name: u.name, kpis: k.length, score: Math.round(avg(k)), done: t.filter(x => x.status === 'done').length, total: t.length, late: t.filter(overdue).length }; });
}
function reports() {
  return `<div class="card actions"><button data-csv="kpis">خروجی CSV شاخص‌ها</button> <button data-csv="tasks">خروجی CSV وظایف</button> <button data-print="1">چاپ / ذخیره PDF</button></div>
  <div class="card"><h2>عملکرد تیم</h2><table><tr><th>نام</th><th>شاخص‌ها</th><th>میانگین تحقق</th><th>وظایف انجام‌شده</th><th>عقب‌افتاده</th></tr>${team().map(r => `<tr><td>${esc(r.name)}</td><td>${num(r.kpis)}</td><td>${r.kpis ? num(r.score) + '٪' : '—'}</td><td>${num(r.done)} از ${num(r.total)}</td><td class="${r.late ? 'bad' : ''}">${num(r.late)}</td></tr>`).join('')}</table></div>
  <div class="two">${card('تحقق شاخص به تفکیک دسته (٪)', byCategory())}${card('پیشرفت اهداف', goalBars())}${card('پیشرفت پروژه‌ها', bars(S.projects.map(p => [esc(p.title), p.done, p.total, COLOR.info, `${num(Math.round(share(p.done, p.total)))}٪`])))}</div>`;
}
const board = () => `<div class="board">${Object.entries(OPT.status).map(([s, t]) => { const list = S.tasks.filter(x => x.status === s && x.title.includes(query));
  return `<section><h2>${t} (${num(list.length)})</h2>${list.map(x => `<div class="card">${esc(x.title)}<div class="${overdue(x) ? 'bad' : 'mute'}">${name('users', x.owner_id)}، ${day(x.due)}${overdue(x) ? ' (عقب‌افتاده)' : ''}</div><div>اولویت ${OPT.priority[x.priority]}</div><select data-status="${x.id}" aria-label="وضعیت">${Object.entries(OPT.status).map(([v, l]) => `<option value="${v}" ${v === s ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`).join('')}</section>`; }).join('')}</div>`;
function details(page, id) {
  const r = S[page].find(x => x.id === id), key = { kpis: 'kpi_id', goals: 'goal_id', projects: 'project_id' }[page];
  const extra = page === 'kpis' ? line(r.history, r.target) + bars(r.history.slice(-6).map(m => [day(m.date), m.value, Math.max(r.target, m.value), COLOR.green, num(m.value)]))
    : page === 'goals' ? bars(S.kpis.filter(k => k.goal_id === id).map(k => [esc(k.title), k.attainment || 0, 100, COLOR[k.status], STATUS[k.status]])) : '';
  $('#dlg').innerHTML = `<h2>${esc(r.title)}</h2>${extra}<h2>وظایف مرتبط</h2>${taskList(S.tasks.filter(t => t[key] === id))}<form method="dialog"><button>بستن</button></form>`;
  $('#dlg').showModal();
}
function csv(kind) {
  const cell = v => `"${String(typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v ?? '').replace(/"/g, '""')}"`;
  const keys = kind === 'kpis' ? ['title', 'category', 'unit', 'target', 'actual', 'attainment', 'status', 'start', 'due'] : ['title', 'status', 'priority', 'due'];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + [keys, ...S[kind].map(r => keys.map(k => r[k]))].map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
  a.download = kind + '.csv'; a.click();
}
