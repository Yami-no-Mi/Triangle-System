import { icon, esc, num, date, fullDate, roleName, statusTag, taskStatusName, priorityName, avatar, empty, progress, selectOptions } from './ui.js';
import { trendChart, donutChart, rankingChart, categoryBars, sparkline, attainment } from './charts.js';
import { averageAttainment, statusCounts, teamRanking, categoryRanking, insightItems, overdueTasks } from './selectors.js';

const NAV = [
  { section: 'عملکرد', items: [['overview','نمای کلی','overview'],['kpis','شاخص‌های کلیدی','kpi'],['analytics','تحلیل و گزارش','analytics']] },
  { section: 'اجرا', items: [['tasks','وظایف','tasks'],['goals','اهداف و پروژه‌ها','goals']] },
  { section: 'سازمان', items: [['team','تیم و عملکرد','team'],['hierarchy','ساختار سازمانی','hierarchy'],['settings','تنظیمات','settings']] }
];

function metric({name,value,caption,iconName,color='#B68BF1',glow='rgba(182,139,241,.13)',delta,spark=[]}) {
  return `<article class="metric-card" style="--metric-color:${color};--metric-bg:${glow};--metric-glow:${glow}"><div class="metric-top"><span class="metric-name">${esc(name)}</span><i class="metric-icon">${icon(iconName,17)}</i></div><div class="metric-value">${value}</div><div class="metric-foot">${delta ? `<span class="metric-delta">${icon('trend',12)} ${esc(delta)}</span>` : ''}<span>${esc(caption || '')}</span></div>${sparkline(spark,color)}</article>`;
}
function panelHead(title, subtitle, action = '') {
  return `<div class="panel-header"><div><h2 class="panel-title">${esc(title)}</h2>${subtitle ? `<p class="panel-subtitle">${esc(subtitle)}</p>` : ''}</div>${action}</div>`;
}
function pageHeading(title, subtitle, actions = '') {
  return `<div class="page-heading"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div><div class="page-actions">${actions}</div></div>`;
}
function periodButtons(period) {
  return `<div class="segmented" aria-label="بازه‌ی نمودار">${[['90','۹۰ روز'],['365','۱۲ ماه'],['all','همه']].map(([value,label]) => `<button type="button" data-action="period" data-value="${value}" aria-pressed="${String(period)===value}">${label}</button>`).join('')}</div>`;
}

const persianParts = value => {
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(value);
  return Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
};
const isoDate = value => `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
const samePersianMonth = (a,b) => { const x=persianParts(a), y=persianParts(b); return x.year===y.year && x.month===y.month; };

function calendarMonthStart(offset = 0) {
  const start = new Date();
  start.setHours(12,0,0,0);
  while (persianParts(start).day !== 1) start.setDate(start.getDate()-1);
  if (offset > 0) {
    for (let month=0; month<offset; month++) {
      const next = new Date(start);
      next.setDate(next.getDate()+1);
      while (samePersianMonth(start,next)) next.setDate(next.getDate()+1);
      start.setTime(next.getTime());
    }
  } else if (offset < 0) {
    for (let month=0; month<Math.abs(offset); month++) {
      const previous = new Date(start);
      previous.setDate(previous.getDate()-1);
      while (persianParts(previous).day !== 1) previous.setDate(previous.getDate()-1);
      start.setTime(previous.getTime());
    }
  }
  return start;
}

function calendarPanel(state, ctx) {
  const offset = Number(ctx.calendarOffset) || 0;
  const first = calendarMonthStart(offset);
  const firstParts = persianParts(first);
  const days = [];
  for (let cursor=new Date(first); samePersianMonth(first,cursor); cursor.setDate(cursor.getDate()+1)) {
    days.push(new Date(cursor));
  }
  const todayIso = new Date().toLocaleDateString('en-CA');
  const dayIsoValues = new Set(days.map(isoDate));
  const defaultSelected = dayIsoValues.has(todayIso) ? todayIso : isoDate(first);
  const selected = dayIsoValues.has(ctx.calendarSelectedDate) ? ctx.calendarSelectedDate : defaultSelected;
  const events = [
    ...state.tasks.map(task => ({ id: task.id, date: task.due, title: task.title, type: 'task', status: task.status, priority: task.priority, owner: state.users.find(user => user.id === task.owner_id)?.name || 'بدون مسئول' })),
    ...state.kpis.map(kpi => ({ id: kpi.id, date: kpi.due, title: kpi.title, type: 'kpi', status: kpi.status, owner: '' }))
  ].filter(event => event.date && /^\d{4}-\d{2}-\d{2}$/.test(event.date));
  const byDate = new Map();
  for (const event of events) byDate.set(event.date, [...(byDate.get(event.date)||[]), event]);
  const monthEvents = events.filter(event => dayIsoValues.has(event.date));
  const selectedEvents = (byDate.get(selected)||[]).sort((a,b) => (a.type==='task'?0:1)-(b.type==='task'?0:1));
  const agenda = selectedEvents.length ? selectedEvents : events.filter(event => event.date >= selected && (event.type !== 'task' || event.status !== 'done')).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5);
  const monthName = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { month: 'long', year: 'numeric' }).format(first);
  const weekdays = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
  const leading = (first.getDay()+1)%7;
  const cells = [
    ...Array.from({length:leading},()=>'<span class="calendar-blank" aria-hidden="true"></span>'),
    ...days.map(day => {
      const iso = isoDate(day);
      const count = byDate.get(iso)?.length || 0;
      const isToday = iso === todayIso;
      const isSelected = iso === selected;
      const marks = count ? `<i class="calendar-mark" aria-hidden="true"></i><small>${num(count,0)}</small>` : '<i class="calendar-mark is-empty" aria-hidden="true"></i>';
      return `<button type="button" class="calendar-day${isToday?' is-today':''}${isSelected?' is-selected':''}${count?' has-event':''}" data-action="calendar-day" data-date="${iso}" aria-pressed="${isSelected}" aria-label="${fullDate(iso)}${count?`، ${count} رویداد`:''}"><span>${num(persianParts(day).day,0)}</span>${marks}</button>`;
    })
  ].join('');
  const agendaTitle = selectedEvents.length ? `رویدادهای ${date(selected)}` : 'موعدهای پیش‌رو';
  const agendaMarkup = agenda.length ? agenda.map(event => {
    const meta = event.type === 'task' ? `${event.owner} · ${priorityName(event.priority)}` : 'موعد هدف شاخص';
    const stateLabel = event.type === 'task' ? taskStatusName(event.status) : (event.status==='ok'?'محقق‌شده':event.status==='warn'?'در معرض خطر':event.status==='bad'?'بحرانی':'بدون داده');
    const action = event.type === 'task' ? `data-action="edit" data-resource="tasks"` : `data-action="detail-kpi"`;
    return `<button type="button" class="agenda-event" ${action} data-id="${event.id}"><span class="agenda-date">${date(event.date)}</span><span class="agenda-event-main"><strong>${esc(event.title)}</strong><small>${esc(meta)}</small></span><span class="agenda-state ${event.status==='done'||event.status==='ok'?'is-good':event.status==='bad'?'is-danger':''}">${esc(stateLabel)}</span></button>`;
  }).join('') : empty('رویدادی برای نمایش نیست','موعدهای وظایف و شاخص‌ها پس از ثبت در این تقویم دیده می‌شوند.');
  const monthCount = monthEvents.length;
  const openCount = monthEvents.filter(event => event.type==='task' ? event.status!=='done' : !['ok'].includes(event.status)).length;
  return `<section class="calendar-layout"><article class="calendar-panel"><div class="calendar-header"><div><span class="eyebrow">برنامه‌ریزی و پیگیری</span><h2 class="panel-title">تقویم موعدها</h2><p class="panel-subtitle">${monthName} · ${num(monthCount,0)} رویداد در این ماه</p></div><div class="calendar-controls"><button class="btn btn-icon btn-sm" type="button" data-action="calendar-month" data-value="-1" aria-label="ماه قبل">${icon('chevron',15,'style="transform:rotate(90deg)"')}</button><button class="btn btn-sm" type="button" data-action="calendar-month" data-value="0">امروز</button><button class="btn btn-icon btn-sm" type="button" data-action="calendar-month" data-value="1" aria-label="ماه بعد">${icon('chevron',15,'style="transform:rotate(-90deg)"')}</button></div></div><div class="calendar-weekdays">${weekdays.map(day=>`<span>${day}</span>`).join('')}</div><div class="calendar-grid">${cells}</div><div class="calendar-footer"><span><i class="calendar-key key-today"></i> امروز</span><span><i class="calendar-key key-event"></i> دارای موعد</span><span class="calendar-open-count">${num(openCount,0)} مورد باز</span></div></article><article class="agenda-panel"><div class="agenda-head"><div><span class="eyebrow">برنامه‌ی کاری</span><h2 class="panel-title">${agendaTitle}</h2><p class="panel-subtitle">${selectedEvents.length ? fullDate(selected) : 'نزدیک‌ترین موعدهای ثبت‌شده'}</p></div><button class="btn btn-sm" data-page="tasks">همه وظایف</button></div><div class="agenda-list">${agendaMarkup}</div><button type="button" class="btn btn-primary agenda-create" data-action="create" data-resource="tasks">${icon('plus',14)} ثبت وظیفه جدید</button></article></section>`;
}
function seriesLegend(kpis, hidden) {
  return `<div class="chart-legend">${kpis.filter(k => k.target && k.history?.length).slice(0,5).map((k,i) => {
    const description = [k.category ? `دسته: ${k.category}` : '', k.description || '', k.direction === 'down' ? 'کاهش مقدار مطلوب است.' : 'افزایش مقدار مطلوب است.'].filter(Boolean).join(' · ');
    return `<button class="legend-item" type="button" data-action="toggle-series" data-id="${k.id}" data-series-id="${esc(k.id)}" data-series-title="${esc(k.title)}" data-series-description="${esc(description)}" aria-pressed="${!hidden.includes(k.id)}"><i class="legend-dot" style="--legend:${['#B68BF1','#56D6DF','#F1D06D','#78DBA9','#79A7F2'][i]}"></i>${esc(k.title)}</button>`;
  }).join('')}</div>`;
}
function seriesInfo() {
  return `<div class="chart-signal-info" data-chart-info aria-live="polite"><i class="signal-info-mark"></i><div class="signal-info-copy"><strong data-chart-title>راهنمای روندها</strong><p data-chart-description>برای مشاهده‌ی توضیح هر شاخص، نشانگر را روی منحنی رنگی یا نام آن قرار دهید.</p></div><small data-chart-value>هدف مرجع: ۱۰۰٪</small></div>`;
}
function reportPerformanceRows(rows, label, tone) {
  if (!rows.length) return `<div class="report-empty">داده‌ی کافی برای این بخش ثبت نشده است.</div>`;
  return `<div class="report-performance-group"><div class="report-performance-heading"><strong>${label}</strong><span>${num(rows.length,0)} شاخص</span></div>${rows.map((k,i) => {
    const value = Number(k.attainment) || 0;
    return `<div class="report-performance-row"><span class="report-performance-index">${num(i+1,0)}</span><div class="report-performance-main"><div class="report-performance-label"><strong>${esc(k.title)}</strong><small>${esc(k.category || 'بدون دسته')}</small></div><div class="report-track"><i style="width:${Math.max(0,Math.min(100,value))}%;--report-tone:${tone}"></i></div></div><b class="report-performance-value num">${num(value)}٪</b></div>`;
  }).join('')}</div>`;
}
function reportCoverage(state) {
  const total = state.kpis.length;
  const withValue = state.kpis.filter(k => k.actual != null && k.target != null).length;
  const withHistory = state.kpis.filter(k => Array.isArray(k.history) && k.history.length).length;
  const entries = state.kpis.reduce((sum,k) => sum + (Array.isArray(k.history) ? k.history.length : 0),0);
  const pct = total ? Math.round(withValue / total * 100) : 0;
  return `<div class="report-coverage"><div class="report-coverage-head"><div><span class="eyebrow">کیفیت داده‌ها</span><strong>پوشش اطلاعات شاخص‌ها</strong></div><b class="num">${num(pct,0)}٪</b></div><div class="report-coverage-track"><i style="width:${pct}%"></i></div><div class="report-coverage-stats"><span><b>${num(withValue,0)}</b> مقدار معتبر از ${num(total,0)} شاخص</span><span><b>${num(withHistory,0)}</b> شاخص دارای سابقه</span><span><b>${num(entries,0)}</b> ثبت تاریخی</span></div></div>`;
}
function alertCard(item) {
  const color = item.type === 'bad' ? 'var(--red)' : item.type === 'warn' ? 'var(--yellow)' : item.type === 'ok' ? 'var(--mint)' : 'var(--cyan)';
  return `<div class="insight-row"><i class="insight-icon" style="color:${color};background:color-mix(in srgb,${color},transparent 90%)">${icon(item.type==='ok'?'check':item.type==='info'?'book':'alert',15)}</i><div><strong>${esc(item.title)}</strong><p>${esc(item.detail)}</p></div></div>`;
}
function taskCard(task, state, ctx) {
  const owner = state.users.find(u => u.id === task.owner_id);
  return `<article class="task-card"><p class="task-card-title">${esc(task.title)}</p><div class="task-meta"><span>${icon('calendar',11)} ${date(task.due)}</span><span class="tag ${task.priority==='high'?'tag-yellow':''}">${priorityName(task.priority)}</span></div><div class="task-meta" style="margin-top:7px"><span>${esc(owner?.name || 'بدون مسئول')}</span>${task.due < new Date().toLocaleDateString('en-CA') && task.status!=='done' ? '<span style="color:var(--red)">با تأخیر</span>' : ''}</div><select aria-label="وضعیت وظیفه" data-task="${task.id}" class="select" style="margin-top:10px;min-height:32px;padding:4px 8px;font-size:10px"><option value="todo" ${task.status==='todo'?'selected':''}>انجام‌نشده</option><option value="doing" ${task.status==='doing'?'selected':''}>در حال انجام</option><option value="done" ${task.status==='done'?'selected':''}>انجام‌شده</option></select>${ctx.isAdmin ? `<div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="btn btn-sm btn-quiet" data-action="edit" data-resource="tasks" data-id="${task.id}">${icon('edit',12)} ویرایش</button></div>` : ''}</article>`;
}
function tableKpis(state, ctx, filtered = state.kpis) {
  if (!filtered.length) return empty('شاخصی پیدا نشد', 'فیلترها را تغییر دهید یا یک شاخص جدید تعریف کنید.');
  return `<div class="data-table-wrap"><table class="data-table"><thead><tr><th>شاخص</th><th>دسته</th><th>مقدار فعلی</th><th>هدف</th><th>تحقق</th><th>مسئول</th><th>وضعیت</th><th></th></tr></thead><tbody>${filtered.map(k => {
    const owner = state.users.find(u => u.id === k.owner_id);
    const actualText = k.actual == null ? '—' : `${num(k.actual)} ${esc(k.unit)}`;
    return `<tr><td><button class="table-link" data-action="detail-kpi" data-id="${k.id}">${esc(k.title)}</button><span class="table-sub">${esc(k.description || '')}</span></td><td><span class="tag">${esc(k.category || 'بدون دسته')}</span></td><td><strong class="table-main">${actualText}</strong></td><td>${num(k.target)} ${esc(k.unit)}</td><td><div class="progress-line"><span class="num">${k.attainment==null?'—':`${num(k.attainment)}٪`}</span>${progress(k.attainment || 0)}</div></td><td>${esc(owner?.name || '—')}</td><td>${statusTag(k.status)}</td><td>${ctx.isAdmin ? `<button class="btn btn-sm btn-icon" title="ویرایش" data-action="edit" data-resource="kpis" data-id="${k.id}">${icon('edit',14)}</button>` : ''}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function overview(state, ctx) {
  const average = averageAttainment(state.kpis);
  const counts = statusCounts(state.kpis);
  const overdue = overdueTasks(state.tasks);
  const active = state.tasks.filter(t => t.status !== 'done');
  const team = teamRanking(state).slice(0,6);
  const insights = insightItems(state).slice(0,4);
  const series = state.kpis.filter(k => k.history?.length).slice(0,5);
  return `${pageHeading('نمای کلی کسب‌وکار', 'تصویر یکپارچه از وضعیت شاخص‌ها، تیم و اجرای برنامه‌ها.', `<button class="btn" data-action="export">${icon('download',15)} خروجی داده‌ها</button><button class="btn btn-primary" data-action="create" data-resource="kpis">${icon('plus',15)} شاخص جدید</button>`)}
    <section class="metric-grid">
      ${metric({name:'میانگین تحقق شاخص‌ها',value:average==null?'—':`${num(average)}٪`,caption:`از ${num(state.kpis.length,0)} شاخص ثبت‌شده`,iconName:'target',color:'#B68BF1',delta:average==null?'':'بر اساس آخرین مقدار',spark:state.kpis.slice(0,8).map(k=>k.attainment||0)})}
      ${metric({name:'شاخص‌های محقق‌شده',value:num(counts.ok,0),caption:`${num(state.kpis.length ? counts.ok/state.kpis.length*100 : 0)}٪ از کل شاخص‌ها`,iconName:'check',color:'#78DBA9',glow:'rgba(120,219,169,.11)',spark:[counts.bad,counts.warn,counts.ok]})}
      ${metric({name:'وظایف باز',value:num(active.length,0),caption:`${num(state.tasks.filter(t=>t.status==='doing').length,0)} مورد در حال انجام`,iconName:'tasks',color:'#56D6DF',glow:'rgba(84,214,223,.12)',spark:state.tasks.slice(0,8).map(t=>t.status==='done'?0:t.status==='doing'?1:2)})}
      ${metric({name:'وظایف با تأخیر',value:num(overdue.length,0),caption:`در ${num(state.users.filter(u=>u.role==='employee').length,0)} عضو تیم`,iconName:'clock',color:'#F17D92',glow:'rgba(241,125,146,.12)',spark:overdue.slice(0,8).map(()=>1)})}
    </section>
    <section class="chart-layout">
      <article class="chart-panel signal-chart-panel" data-chart-interactive>${panelHead('روند تحقق شاخص‌ها','درصد تحقق بر اساس تاریخ ثبت واقعی',periodButtons(ctx.period))}<div class="chart-canvas">${trendChart(series,ctx.period,ctx.hiddenSeries)}</div>${seriesLegend(series,ctx.hiddenSeries)}${seriesInfo()}</article>
      <article class="chart-panel">${panelHead('وضعیت شاخص‌ها','تفکیک آخرین مقدار ثبت‌شده')}${donutChart(counts)}</article>
    </section>
    ${calendarPanel(state,ctx)}
    <section class="chart-layout">
      <article class="panel">${panelHead('عملکرد اعضای تیم','میانگین تحقق شاخص‌های اختصاص‌یافته')}${rankingChart(team)}</article>
      <article class="panel">${panelHead('موارد نیازمند توجه','هشدارهای استخراج‌شده از سوابق فعلی')}${insights.length ? `<div class="insight-list">${insights.map(alertCard).join('')}</div>` : empty()}</article>
    </section>
    <section class="chart-layout">
      <article class="panel">${panelHead('وظایف در جریان','وضعیت اجرای مسئولیت‌های ثبت‌شده',`<button class="btn btn-sm" data-page="tasks">مشاهده همه</button>`)}<div class="kanban">${[['todo','انجام‌نشده'],['doing','در حال انجام'],['done','انجام‌شده']].map(([status,label]) => `<div class="kanban-column"><div class="kanban-head"><span>${label}</span><span class="kanban-count">${state.tasks.filter(t=>t.status===status).length}</span></div>${state.tasks.filter(t=>t.status===status).slice(0,2).map(t=>taskCard(t,state,ctx)).join('') || '<p class="muted text-small">موردی ثبت نشده</p>'}</div>`).join('')}</div></article>
      <article class="panel">${panelHead('فعالیت‌های اخیر','تغییرات ثبت‌شده در سامانه')}<div class="activity-list">${state.activity.length ? state.activity.slice(0,7).map(a=>`<div class="activity-item"><i class="activity-dot"></i><p><strong>${esc(a.user)}</strong> · ${esc(a.text)}<br><small>${new Date(a.at).toLocaleString('fa-IR')}</small></p></div>`).join('') : empty('هنوز فعالیتی ثبت نشده')}</div></article>
    </section>`;
}

function kpisPage(state, ctx) {
  const search = (ctx.kpiSearch || '').toLocaleLowerCase();
  const status = ctx.kpiStatus || 'all';
  const category = ctx.kpiCategory || 'all';
  const categories = [...new Set(state.kpis.map(k=>k.category).filter(Boolean))];
  const rows = state.kpis.filter(k => (!search || `${k.title} ${k.category}`.toLocaleLowerCase().includes(search)) && (status==='all'||k.status===status) && (category==='all'||k.category===category));
  return `${pageHeading('شاخص‌های کلیدی عملکرد','فهرست شاخص‌های در محدوده دسترسی شما و وضعیت آخرین ثبت.',`${ctx.isAdmin?`<button class="btn btn-primary" data-action="create" data-resource="kpis">${icon('plus',15)} تعریف شاخص</button>`:''}<button class="btn" data-action="export">${icon('download',15)} دریافت CSV</button>`)}
    <section class="panel">${panelHead('همه شاخص‌ها',`${num(rows.length,0)} نتیجه از ${num(state.kpis.length,0)} شاخص`)}<div class="toolbar-row" style="display:flex;gap:9px;flex-wrap:wrap;margin-bottom:16px"><input class="input" style="max-width:290px" placeholder="جست‌وجوی شاخص یا دسته..." value="${esc(ctx.kpiSearch||'')}" data-filter="kpi-search"><select class="select" style="max-width:170px" data-filter="kpi-status"><option value="all">همه وضعیت‌ها</option><option value="ok" ${status==='ok'?'selected':''}>محقق‌شده</option><option value="warn" ${status==='warn'?'selected':''}>در معرض خطر</option><option value="bad" ${status==='bad'?'selected':''}>بحرانی</option><option value="nodata" ${status==='nodata'?'selected':''}>بدون داده</option></select><select class="select" style="max-width:180px" data-filter="kpi-category"><option value="all">همه دسته‌ها</option>${categories.map(c=>`<option value="${esc(c)}" ${category===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div>${tableKpis(state,ctx,rows)}</section>`;
}

function analyticsPage(state, ctx) {
  const cats = categoryRanking(state.kpis);
  const team = teamRanking(state);
  const counts = statusCounts(state.kpis);
  const average = averageAttainment(state.kpis);
  const covered = state.kpis.filter(k => k.actual != null && k.target != null).length;
  const risky = counts.warn + counts.bad;
  const entries = state.kpis.reduce((sum,k) => sum + (Array.isArray(k.history) ? k.history.length : 0),0);
  const measured = state.kpis.filter(k => k.target && k.history?.length);
  const ranked = state.kpis.filter(k => k.attainment != null).sort((a,b) => b.attainment-a.attainment);
  const best = ranked.slice(0,3);
  const needsWork = ranked.filter(k => ['bad','warn'].includes(k.status) && !best.some(item => item.id === k.id)).sort((a,b) => a.attainment-b.attainment).slice(0,3);
  const insights = insightItems(state).slice(0,4);
  return `${pageHeading('تحلیل و گزارش‌ها','تصویر مدیریتی از تحقق اهداف، روند شاخص‌ها و نقاط نیازمند اقدام.',`<button class="btn" data-action="export">${icon('download',15)} خروجی گزارش CSV</button>`)}
    <section class="metric-grid report-metric-grid">
      ${metric({name:'میانگین تحقق',value:average==null?'—':`${num(average)}٪`,caption:'میانگین وزنی شاخص‌های دارای مقدار',iconName:'target',color:'#B68BF1',spark:state.kpis.map(k=>k.attainment||0)})}
      ${metric({name:'شاخص‌های دارای داده',value:num(covered,0),caption:`از ${num(state.kpis.length,0)} شاخص تعریف‌شده`,iconName:'check',color:'#78DBA9',glow:'rgba(120,219,169,.11)',spark:[covered,state.kpis.length]})}
      ${metric({name:'شاخص‌های نیازمند توجه',value:num(risky,0),caption:`${num(counts.bad,0)} بحرانی · ${num(counts.warn,0)} در معرض خطر`,iconName:'alert',color:'#F17D92',glow:'rgba(241,125,146,.11)',spark:[counts.ok,counts.warn,counts.bad]})}
      ${metric({name:'ثبت‌های تاریخی',value:num(entries,0),caption:`در ${num(measured.length,0)} شاخص دارای روند`,iconName:'trend',color:'#56D6DF',glow:'rgba(84,214,223,.11)',spark:state.kpis.map(k=>k.history?.length||0)})}
    </section>
    <section class="chart-layout report-chart-layout">
      <article class="chart-panel signal-chart-panel" data-chart-interactive>${panelHead('روند تحقق شاخص‌ها','مقایسه‌ی نرمِ درصد تحقق در طول زمان',periodButtons(ctx.period))}<div class="chart-canvas">${trendChart(state.kpis,ctx.period,ctx.hiddenSeries)}</div>${seriesLegend(state.kpis,ctx.hiddenSeries)}${seriesInfo()}</article>
      <article class="chart-panel report-status-panel">${panelHead('توزیع وضعیت شاخص‌ها','نمای کلی از سلامت عملکرد')}${donutChart(counts)}</article>
    </section>
    <section class="chart-layout"><article class="panel">${panelHead('عملکرد بر اساس دسته','میانگین وزنی تحقق هدف در هر دسته')}${categoryBars(cats)}</article><article class="panel">${panelHead('مقایسه‌ی اعضای تیم','میانگین تحقق شاخص‌های اختصاص‌یافته')}${rankingChart(team)}</article></section>
    <section class="report-lower-grid">
      <article class="panel report-performance-panel">${panelHead('برترین‌ها و نیازمند بهبود','مقایسه‌ی شاخص‌ها بر اساس آخرین درصد تحقق')}<div class="report-performance-columns">${reportPerformanceRows(best,'بالاترین تحقق','var(--mint)')}${reportPerformanceRows(needsWork,'نیازمند پیگیری','var(--red)')}</div></article>
      <article class="panel report-insights-panel">${panelHead('جمع‌بندی مدیریتی','نکات استخراج‌شده از وضعیت فعلی')}<div class="insight-list">${insights.length?insights.map(alertCard).join(''):empty('هشداری برای نمایش وجود ندارد')}</div>${reportCoverage(state)}</article>
    </section>`;
}

function tasksPage(state, ctx) {
  return `${pageHeading('مدیریت وظایف','پیگیری مسئولیت‌ها، اولویت‌ها و موعدهای تحویل.',`${ctx.isAdmin?`<button class="btn btn-primary" data-action="create" data-resource="tasks">${icon('plus',15)} وظیفه جدید</button>`:''}`)}
    <div class="kanban">${[['todo','انجام‌نشده'],['doing','در حال انجام'],['done','انجام‌شده']].map(([status,label]) => `<section class="kanban-column"><div class="kanban-head"><span>${label}</span><span class="kanban-count">${state.tasks.filter(t=>t.status===status).length}</span></div>${state.tasks.filter(t=>t.status===status).map(t=>taskCard(t,state,ctx)).join('') || empty('وظیفه‌ای نیست','در این ستون موردی وجود ندارد.')}</section>`).join('')}</div>`;
}

function goalsPage(state, ctx) {
  const progressCard = (resource, row) => `<article class="panel"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div><h3 style="font-size:13px;margin:0">${esc(row.title)}</h3><p class="panel-subtitle">موعد ${date(row.due)}</p></div>${ctx.isAdmin?`<button class="btn btn-sm btn-icon" data-action="edit" data-resource="${resource}" data-id="${row.id}" aria-label="ویرایش">${icon('edit',14)}</button>`:''}</div><div style="display:flex;justify-content:space-between;align-items:center;margin:15px 0 7px;font-size:10px;color:var(--muted)"><span>پیشرفت وظایف</span><strong class="num">${row.total?num(row.done/row.total*100):'—'}٪</strong></div>${progress(row.total?row.done/row.total*100:0)}<p class="panel-subtitle" style="margin-top:8px">${num(row.done,0)} از ${num(row.total,0)} وظیفه تکمیل شده</p></article>`;
  return `${pageHeading('اهداف و پروژه‌ها','پیشرفت اجرا و هم‌راستایی فعالیت‌ها با اهداف کسب‌وکار.',`${ctx.isAdmin?`<button class="btn" data-action="create" data-resource="goals">${icon('plus',14)} هدف جدید</button><button class="btn btn-primary" data-action="create" data-resource="projects">${icon('plus',14)} پروژه جدید</button>`:''}`)}
    <section class="panel">${panelHead('اهداف فعال',`${num(state.goals.length,0)} هدف`)}<div class="grid-cards">${state.goals.length?state.goals.map(x=>progressCard('goals',x)).join(''):empty('هدفی ثبت نشده')}</div></section>
    <section class="panel">${panelHead('پروژه‌ها',`${num(state.projects.length,0)} پروژه`)}<div class="grid-cards">${state.projects.length?state.projects.map(x=>progressCard('projects',x)).join(''):empty('پروژه‌ای ثبت نشده')}</div></section>`;
}

function teamPage(state, ctx) {
  const members = state.users.filter(u=>u.role!=='owner');
  const departments = new Set(members.map(user=>user.department).filter(Boolean));
  const rows = members.map(user => {
    const kpis = state.kpis.filter(k=>k.owner_id===user.id), tasks = state.tasks.filter(t=>t.owner_id===user.id);
    const avg = averageAttainment(kpis);
    const open = tasks.filter(t=>t.status!=='done').length;
    return `<tr><td><div class="member-row">${avatar(user.name)}<span><strong>${esc(user.name)}</strong><small>${esc(user.email)}</small></span></div></td><td><strong>${esc(user.department || 'بدون دپارتمان')}</strong><small class="table-secondary">${esc(user.team || 'بدون گروه')}</small></td><td>${esc(user.job_title || roleName(user.role))}</td><td>${roleName(user.role)}</td><td>${num(kpis.length,0)}</td><td>${avg==null?'—':`${num(avg)}٪`}</td><td>${num(open,0)} وظیفه</td><td>${ctx.isOwner?`<button class="btn btn-sm" data-action="edit-hierarchy" data-id="${user.id}">${icon('edit',12)} ساختار</button>`:''}<button class="btn btn-sm btn-quiet" data-action="feedback" data-id="${user.id}">${icon('message',12)} بازخورد</button></td></tr>`;
  }).join('');
  return `${pageHeading('تیم و عملکرد','نمای جامع سرمایه انسانی، تخصص‌ها، دپارتمان‌ها و مسئولیت‌های هر عضو.',`${ctx.isAdmin?`<button class="btn btn-primary" data-action="create-user">${icon('plus',15)} افزودن عضو</button>`:''}`)}
    <section class="metric-grid">${metric({name:'اعضای قابل مشاهده',value:num(members.length,0),caption:'مدیران و متخصصان',iconName:'team',color:'#56D6DF',glow:'rgba(84,214,223,.1)'})}${metric({name:'دپارتمان‌های فعال',value:num(departments.size,0),caption:'واحدهای تخصصی شرکت',iconName:'hierarchy',color:'#B68BF1'})}${metric({name:'شاخص‌های اختصاصی',value:num(state.kpis.filter(k=>k.owner_id).length,0),caption:'دارای مسئول مشخص',iconName:'kpi',color:'#79A7F2'})}${metric({name:'وظایف تکمیل‌شده',value:num(state.tasks.filter(t=>t.status==='done').length,0),caption:`از ${num(state.tasks.length,0)} وظیفه`,iconName:'check',color:'#78DBA9',glow:'rgba(120,219,169,.1)'})}</section>
    <section class="panel">${panelHead('اعضای سازمان','جست‌وجو و مشاهده‌ی ترکیب مهارتی تیم؛ دسترسی‌ها همچنان تابع نقش و مدیر گزارش‌دهی است.')}<div class="data-table-wrap"><table class="data-table team-directory"><thead><tr><th>عضو</th><th>دپارتمان / گروه</th><th>عنوان شغلی</th><th>نقش سامانه</th><th>شاخص</th><th>میانگین تحقق</th><th>وظایف باز</th><th>اقدامات</th></tr></thead><tbody>${rows || `<tr><td colspan="8">${empty('عضوی در این محدوده نیست')}</td></tr>`}</tbody></table></div></section>
    <section class="panel">${panelHead('بازخوردهای اخیر','پیام‌های مدیریتی مرتبط با عملکرد')}${state.feedback.length?`<div class="activity-list">${state.feedback.slice(0,8).map(f=>`<div class="insight-row"><i class="insight-icon">${icon('message',15)}</i><div><strong>${esc(f.from_name)} ← ${esc(f.to_name)}</strong><p>${esc(f.body)}</p><small class="muted">${new Date(f.created_at).toLocaleString('fa-IR')} ${f.kpi_title?`· ${esc(f.kpi_title)}`:''}</small></div></div>`).join('')}</div>`:empty('بازخوردی ثبت نشده')}</section>`;
}

const orgTypeName = type => ({ department: 'دپارتمان', workgroup: 'گروه کاری', squad: 'زیرگروه تخصصی' })[type] || 'واحد';
const orgInitials = name => String(name || '؟').trim().split(/\s+/).slice(0,2).map(part => part[0]).join('');

function createOrgUnitRenderer(units, users) {
  const unitUsers = unitId => users.filter(user => user.org_unit_id === unitId);
  const descendantsCache = new Map();
  const descendants = unitId => {
    if (descendantsCache.has(unitId)) return descendantsCache.get(unitId);
    const result = [unitId];
    const visit = id => units.filter(unit => unit.parent_id === id).forEach(unit => { result.push(unit.id); visit(unit.id); });
    visit(unitId);
    descendantsCache.set(unitId, result);
    return result;
  };
  const totalMembers = unit => {
    const ids = new Set(descendants(unit.id));
    return users.filter(user => ids.has(user.org_unit_id)).length;
  };
  const leadFor = unit => users.find(user => user.id === unit.lead_user_id) || unitUsers(unit.id).find(user => user.role === 'manager') || null;
  const matchesTree = (unit, query = '') => {
    if (!query) return true;
    if (`${unit.name} ${unit.code} ${unit.description}`.toLocaleLowerCase().includes(query)) return true;
    if (users.some(user => descendants(unit.id).includes(user.org_unit_id) && `${user.name} ${user.email} ${user.job_title}`.toLocaleLowerCase().includes(query))) return true;
    return units.some(child => child.parent_id === unit.id && matchesTree(child, query));
  };
  const memberRow = user => `<div class="org-person-row"><span class="org-person-avatar">${esc(orgInitials(user.name))}</span><span class="org-person-copy"><strong>${esc(user.name)}</strong><small>${esc(user.job_title || roleName(user.role))} · ${esc(user.email)}</small></span><span class="org-person-role">${user.role === 'manager' ? 'مدیر' : 'متخصص'}</span><button class="btn btn-icon btn-quiet" data-action="edit-hierarchy" data-id="${user.id}" title="ویرایش عضو" aria-label="ویرایش ${esc(user.name)}">${icon('edit',12)}</button></div>`;
  const renderUnit = (unit, depth = 0, query = '') => {
    const children = units.filter(child => child.parent_id === unit.id).sort((a,b) => a.sort_order - b.sort_order || a.id - b.id);
    const direct = unitUsers(unit.id).sort((a,b) => (a.role === 'manager' ? -1 : 0) - (b.role === 'manager' ? -1 : 0) || a.name.localeCompare(b.name,'fa'));
    const lead = leadFor(unit);
    const visibleChildren = children.filter(child => matchesTree(child, query));
    const visibleDirect = direct.filter(user => !query || `${user.name} ${user.email} ${user.job_title}`.toLocaleLowerCase().includes(query));
    const childType = unit.type === 'department' ? 'workgroup' : unit.type === 'workgroup' ? 'squad' : null;
    const directMarkup = visibleDirect.length ? `<div class="org-unit-members">${visibleDirect.map(memberRow).join('')}</div>` : '';
    const childMarkup = visibleChildren.length ? `<div class="org-unit-children ${unit.type === 'department' ? 'is-workgroups' : 'is-squads'}">${visibleChildren.map(child => renderUnit(child, depth + 1, query)).join('')}</div>` : '';
    const emptyMarkup = !visibleDirect.length && !visibleChildren.length ? `<div class="org-unit-empty">${query ? 'موردی با این عبارت پیدا نشد.' : 'هنوز عضو یا زیرواحدی به این بخش اختصاص داده نشده است.'}</div>` : '';
    const description = unit.description ? `<p class="org-unit-description">${esc(unit.description)}</p>` : '';
    const code = unit.code ? `<span class="org-unit-code">${esc(unit.code)}</span>` : '';
    const status = unit.status === 'planned' ? '<span class="org-unit-status is-planned">در برنامه</span>' : unit.status === 'archived' ? '<span class="org-unit-status is-archived">بایگانی</span>' : '<span class="org-unit-status">فعال</span>';
    return `<article class="org-unit-card org-unit-${unit.type}" data-org-unit-id="${unit.id}" style="--unit-color:${esc(unit.color || '#B68BF1')}">
      <header class="org-unit-header"><div class="org-unit-heading"><span class="org-unit-icon">${icon(unit.type === 'department' ? 'briefcase' : unit.type === 'workgroup' ? 'team' : 'target',15)}</span><div class="org-unit-title"><div class="org-unit-meta">${orgTypeName(unit.type)} ${code} ${status}</div><h3>${esc(unit.name)}</h3>${description}</div></div><div class="org-unit-count"><strong>${num(totalMembers(unit),0)}</strong><small>عضو</small></div></header>
      <div class="org-unit-lead">${lead ? `<span class="org-lead-avatar">${esc(orgInitials(lead.name))}</span><span class="org-lead-copy"><strong>${esc(lead.name)}</strong><small>${esc(lead.job_title || (unit.type === 'department' ? 'مدیر دپارتمان' : 'سرپرست گروه'))}</small></span>` : `<span class="org-unit-no-lead">${icon('user',14)} سرپرست تعیین نشده</span>`}<div class="org-unit-actions"><button class="btn btn-icon btn-quiet" data-action="edit-unit" data-id="${unit.id}" title="ویرایش واحد" aria-label="ویرایش ${esc(unit.name)}">${icon('edit',12)}</button>${childType ? `<button class="btn btn-icon btn-quiet" data-action="add-unit" data-type="${childType}" data-parent-id="${unit.id}" title="افزودن ${orgTypeName(childType)}">${icon('plus',13)}</button>` : ''}${unit.type === 'department' && !lead ? `<button class="btn btn-icon btn-quiet" data-action="create-user" data-role="manager" data-unit-id="${unit.id}" title="افزودن مدیر دپارتمان">${icon('briefcase',13)}</button>` : ''}<button class="btn btn-icon btn-quiet" data-action="create-user" data-role="employee" data-unit-id="${unit.id}" title="افزودن عضو">${icon('user',13)}</button></div></div>
      ${directMarkup}${childMarkup}${emptyMarkup}
      <footer class="org-unit-footer"><span>${num(children.length,0)} ${unit.type === 'department' ? 'گروه کاری' : unit.type === 'workgroup' ? 'زیرگروه' : 'زیرواحد'}</span><span>${num(direct.length,0)} عضو مستقیم</span></footer>
    </article>`;
  };
  return { unitUsers, descendants, totalMembers, leadFor, matchesTree, renderUnit };
}

function renderOrgDepartmentNode(unit, helpers, query = '') {
  const { unitUsers, totalMembers, leadFor, matchesTree } = helpers;
  const children = helpers.units
    ? helpers.units.filter(child => child.parent_id === unit.id).sort((a,b) => a.sort_order - b.sort_order || a.id - b.id)
    : [];
  const visibleChildren = children.filter(child => matchesTree(child, query));
  const lead = leadFor(unit);
  // Fill empty slots rather than repacking existing groups when a new one is added.
  // The slot is deterministic from the immutable unit ID; new groups occupy the next free slot.
  const groupRows = [];
  for (const group of children) {
    let row = groupRows[groupRows.length - 1];
    if (!row || row.every(Boolean)) { row = [null, null, null]; groupRows.push(row); }
    const preferred = (Math.abs(Number(group.id) || 0) * 7) % 3;
    for (let offset = 0; offset < 3; offset++) {
      const slot = (preferred + offset) % 3;
      if (!row[slot]) { row[slot] = group; break; }
    }
  }
  const rowLayouts = groupRows.map(row => {
    const groupHeights = row.filter(Boolean).map(group => 42 + Math.ceil((helpers.units || []).filter(child => child.parent_id === group.id).length / 2) * 30);
    return { row, height: Math.max(62, ...groupHeights) };
  });
  let cursorY = 124;
  const rowPositions = rowLayouts.map(layout => {
    const result = { y: cursorY, ...layout };
    cursorY += layout.height + 16;
    return result;
  });
  const nodeHeight = Math.max(145, cursorY + 8);
  const paths = [];
  const groupMarkup = rowPositions.map((row, rowIndex) => {
    return row.row.map((group, itemIndex) => {
      if (!group || !matchesTree(group, query)) return '';
      const baseX = [60, 180, 300][itemIndex];
      const x = baseX + ((group.id * 7) % 9 - 4);
      const groupY = row.y + ((group.id * 3) % 7 - 3);
      const squads = (helpers.units || []).filter(child => child.parent_id === group.id && child.type === 'squad' && matchesTree(child, query)).sort((a,b)=>a.sort_order-b.sort_order || a.id-b.id);
      paths.push(`<path d="M180 67 C180 91 ${x} 91 ${x} ${groupY - 7}"/>`);
      const squadMarkup = squads.length ? `<div class="org-network-squad-list" aria-label="زیرگروه‌های ${esc(group.name)}">${squads.map(squad => `<button type="button" class="org-network-squad" data-action="open-department" data-id="${unit.id}" data-focus-unit="${squad.id}" aria-haspopup="dialog" aria-controls="dialog" aria-label="نمایش زیرگروه ${esc(squad.name)}"><i></i>${esc(squad.name)}</button>`).join('')}</div>` : '';
      const directCount = unitUsers(group.id).length;
      return `<div class="org-network-group" style="left:${(x/360*100).toFixed(2)}%;top:${groupY}px;transform:translateX(-50%);--group-color:${esc(group.color || '#54D6DF')}"><button type="button" class="org-network-group-hit" data-action="open-department" data-id="${unit.id}" data-focus-unit="${group.id}" aria-haspopup="dialog" aria-controls="dialog"><span>${esc(group.name)}</span><small>${num(directCount,0)} عضو</small></button>${squadMarkup}</div>`;
    }).join('');
  }).join('');
  const cableId = `org-cable-${unit.id}`;
  const departmentUnitIds = new Set(helpers.descendants(unit.id));
  const squadCount = (helpers.units || []).filter(child => departmentUnitIds.has(child.id) && child.type === 'squad').length;
  const code = unit.code ? `<span class="org-network-code">${esc(unit.code)}</span>` : '';
  const status = unit.status === 'planned' ? 'در برنامه' : unit.status === 'archived' ? 'بایگانی' : 'فعال';
  const nodeOffset = (unit.id * 7) % 9 - 4;
  return `<article class="org-network-department" style="--unit-color:${esc(unit.color || '#B68BF1')};--network-height:${nodeHeight}px;--node-offset:${nodeOffset}px">
    <svg class="org-department-cables" viewBox="0 0 360 ${nodeHeight}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${cableId}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${esc(unit.color || '#B68BF1')}" stop-opacity=".75"/><stop offset="1" stop-color="#54D6DF" stop-opacity=".35"/></linearGradient></defs><g stroke="url(#${cableId})" stroke-width="1.7" fill="none" stroke-linecap="round">${paths.join('')}</g></svg>
    <button type="button" class="org-network-department-hit" data-action="open-department" data-id="${unit.id}" aria-haspopup="dialog" aria-controls="dialog">
      <span class="org-network-department-icon">${icon('briefcase',16)}</span><span class="org-network-department-copy"><span class="org-network-department-meta">دپارتمان ${code}</span><strong>${esc(unit.name)}</strong><small>${esc(lead?.name || 'سرپرست تعیین نشده')} · ${status}</small></span><span class="org-network-department-count"><b>${num(totalMembers(unit),0)}</b><small>عضو</small></span><span class="org-network-open">${icon('arrow-up-left',13)}</span>
    </button>
    ${groupMarkup ? `<div class="org-network-workgroups" style="height:${Math.max(0,nodeHeight-112)}px">${groupMarkup}</div>` : `<div class="org-network-no-groups">هنوز گروه کاری تعریف نشده است</div>`}
    <footer class="org-network-footer"><span>${num(visibleChildren.length,0)} گروه کاری</span><span>${num(squadCount,0)} زیرگروه تخصصی</span></footer>
  </article>`;
}

function renderOrgNetwork(departments, helpers, users, owner, orgName) {
  // Assign each department to a deterministic lane from its immutable database ID.
  // Adding a new unit therefore does not reshuffle the existing branches.
  const columns = [[],[],[]];
  departments.forEach(unit => columns[(Math.abs(Number(unit.id) || 0) * 7) % 3].push(unit));
  const columnMarkup = departments.length ? columns.map((items,index) => `<section class="org-network-column" aria-label="شاخه ${index+1} ساختار سازمانی">${items.map(unit => renderOrgDepartmentNode(unit, helpers, helpers.query || '')).join('')}</section>`).join('') : `<div class="org-network-empty">${empty('هنوز دپارتمانی تعریف نشده است','با افزودن اولین دپارتمان، نقشه سازمانی را بسازید.')}</div>`;
  const memberCount = users.filter(user => !user.owner && user.org_unit_id).length;
  const groupCount = helpers.units.filter(unit=>unit.type==='workgroup').length;
  const squadCount = helpers.units.filter(unit=>unit.type==='squad').length;
  const departmentCount = helpers.units.filter(unit=>unit.type==='department').length;
  return `<div class="org-network-map org-chart-tree">
    <article class="org-company-node org-network-company"><span class="org-company-mark">RT</span><div><span class="org-company-eyebrow">REDTRIANGLE · DIGITAL SERVICES</span><strong>${esc(orgName || 'RedTriangle')}</strong><small>${esc(owner?.name || 'مدیرعامل')} · مدیریت و راهبری کل سازمان</small></div><div class="org-company-stats"><b>${num(departmentCount,0)}<small>دپارتمان</small></b><b>${num(memberCount,0)}<small>عضو</small></b><b>${num(groupCount,0)}<small>گروه کاری</small></b><b>${num(squadCount,0)}<small>زیرگروه</small></b></div></article>
    ${departments.length ? `<div class="org-network-root-link" aria-hidden="true"><svg viewBox="0 0 1200 76" preserveAspectRatio="none"><defs><linearGradient id="org-root-gradient" x1="0" x2="1"><stop offset="0" stop-color="#54D6DF" stop-opacity=".48"/><stop offset=".5" stop-color="#B68BF1" stop-opacity=".75"/><stop offset="1" stop-color="#54D6DF" stop-opacity=".48"/></linearGradient></defs><g class="org-root-desktop" fill="none" stroke="url(#org-root-gradient)" stroke-width="1.8" stroke-linecap="round"><path d="M600 0 C600 35 200 30 200 76"/><path d="M600 0 C600 38 600 38 600 76"/><path d="M600 0 C600 35 1000 30 1000 76"/></g><g class="org-root-tablet" fill="none" stroke="url(#org-root-gradient)" stroke-width="1.8" stroke-linecap="round"><path d="M600 0 C600 34 300 36 300 76"/><path d="M600 0 C600 34 900 36 900 76"/></g><g class="org-root-mobile" fill="none" stroke="url(#org-root-gradient)" stroke-width="1.8" stroke-linecap="round"><path d="M600 0 C600 30 600 45 600 76"/></g></svg></div>` : ''}
    <div class="org-network-columns">${columnMarkup}</div>
    <div class="org-network-footnote"><span><i class="org-legend-department"></i> دپارتمان</span><span><i class="org-legend-workgroup"></i> گروه کاری</span><span><i class="org-legend-squad"></i> زیرگروه تخصصی</span><small>موقعیت گره‌ها بر اساس ترتیب ثبت‌شده ثابت است؛ خطوط با روابط واقعی واحدها ترسیم می‌شوند.</small></div>
  </div>`;
}

export function renderDepartmentDetail(state, hierarchy, departmentId) {
  const units = hierarchy?.units || state.orgUnits || [];
  const users = hierarchy?.users || state.users || [];
  const helpers = createOrgUnitRenderer(units, users);
  helpers.units = units;
  const department = units.find(unit => unit.id === Number(departmentId) && unit.type === 'department');
  if (!department) return `<div class="org-detail-unavailable">${empty('این دپارتمان در ساختار فعلی پیدا نشد.','ساختار را تازه‌سازی کنید و دوباره تلاش کنید.')}</div>`;
  const children = units.filter(unit=>unit.parent_id===department.id && unit.type==='workgroup');
  const descendantIds = new Set(helpers.descendants(department.id));
  const memberCount = users.filter(user=>descendantIds.has(user.org_unit_id)).length;
  const squadCount = units.filter(unit=>unit.type==='squad' && descendantIds.has(unit.id)).length;
  const lead = helpers.leadFor(department);
  const status = department.status === 'planned' ? 'در برنامه' : department.status === 'archived' ? 'بایگانی' : 'فعال';
  return `<div class="org-department-detail">
    <div class="org-detail-hero" style="--unit-color:${esc(department.color || '#B68BF1')}">
      <div class="org-detail-hero-mark">${icon('briefcase',20)}</div><div class="org-detail-hero-copy"><span>DEPARTMENT PROFILE · ${esc(department.code || 'REDTRIANGLE')}</span><h3>${esc(department.name)}</h3><p>${esc(department.description || 'شرح مأموریت این دپارتمان ثبت نشده است.')}</p><small>${esc(lead?.name || 'سرپرست تعیین نشده')} · ${status}</small></div>
      <div class="org-detail-stats"><b>${num(memberCount,0)}<small>عضو</small></b><b>${num(children.length,0)}<small>گروه کاری</small></b><b>${num(squadCount,0)}<small>زیرگروه</small></b></div>
    </div>
    <div class="org-detail-section-head"><div><strong>ساختار داخلی دپارتمان</strong><small>اطلاعات و ارتباط گروه‌ها، زیرگروه‌ها، سرپرستان و اعضا</small></div><div class="org-detail-section-actions"><button class="btn btn-sm" data-action="edit-unit" data-id="${department.id}">${icon('edit',12)} ویرایش دپارتمان</button><button class="btn btn-sm btn-primary" data-action="add-unit" data-type="workgroup" data-parent-id="${department.id}">${icon('plus',12)} افزودن گروه</button></div></div>
    ${helpers.renderUnit(department)}
  </div>`;
}

function hierarchyPage(state, ctx) {
  const hierarchy = ctx.hierarchy || { units: state.orgUnits || [], users: state.users || [] };
  const units = hierarchy.units || [];
  const users = hierarchy.users || state.users || [];
  const owner = users.find(user => user.owner || user.role === 'owner');
  const helpers = createOrgUnitRenderer(units, users);
  helpers.units = units;
  const query = String(ctx.orgSearch || '').trim().toLocaleLowerCase();
  helpers.query = query;
  const departments = units.filter(unit => unit.type === 'department').sort((a,b) => a.sort_order - b.sort_order || a.id - b.id);
  const workgroups = units.filter(unit => unit.type === 'workgroup');
  const squads = units.filter(unit => unit.type === 'squad');
  const visibleDepartments = departments.filter(unit => helpers.matchesTree(unit, query));
  const departmentCount = departments.length;
  const teamCount = workgroups.length;
  const squadCount = squads.length;
  const memberCount = users.filter(user => !user.owner && user.org_unit_id).length;
  const unassigned = users.filter(user => !user.owner && !user.org_unit_id);
  const deptManagerCount = departments.filter(unit => helpers.leadFor(unit)?.role === 'manager').length;
  const directoryRows = users.filter(user => !user.owner && (!query || `${user.name} ${user.email} ${user.department} ${user.team} ${user.job_title}`.toLocaleLowerCase().includes(query))).map(user => {
    const boss = users.find(manager => manager.id === user.manager_id);
    const unit = units.find(item => item.id === user.org_unit_id);
    return `<tr><td><div class="member-row">${avatar(user.name)}<span><strong>${esc(user.name)}</strong><small>${esc(user.email)}</small></span></div></td><td>${esc(unit?.name || 'تخصیص‌نیافته')}<small class="table-secondary">${esc(user.department || '—')}</small></td><td>${esc(user.job_title || roleName(user.role))}</td><td>${roleName(user.role)}</td><td>${esc(boss?.name || 'مدیرعامل')}</td><td><button class="btn btn-sm" data-action="edit-hierarchy" data-id="${user.id}">${icon('edit',12)} ویرایش</button></td></tr>`;
  }).join('');
  const unassignedMarkup = unassigned.length ? `<section class="panel org-unassigned-panel">${panelHead('اعضای تخصیص‌نیافته','برای تکمیل نمودار، هر عضو را به یک دپارتمان یا گروه کاری متصل کنید.')}${unassigned.map(user=>`<div class="org-person-row"><span class="org-person-avatar">${esc(orgInitials(user.name))}</span><span class="org-person-copy"><strong>${esc(user.name)}</strong><small>${esc(user.job_title || user.email)}</small></span><button class="btn btn-sm" data-action="edit-hierarchy" data-id="${user.id}">تعیین واحد</button></div>`).join('')}</section>` : '';
  const networkMarkup = renderOrgNetwork(visibleDepartments, helpers, users, owner, state.org || 'RedTriangle');
  return `${pageHeading('ساختار سازمانی','نقشه‌ی زنده‌ی RedTriangle؛ ابتدا نمای کلی ارتباط واحدها را ببینید و برای جزئیات روی هر گره کلیک کنید.',`<button class="btn" data-action="add-unit" data-type="workgroup">${icon('plus',14)} گروه کاری</button><button class="btn" data-action="create-user" data-role="employee">${icon('user',14)} افزودن متخصص</button><button class="btn btn-primary" data-action="add-unit" data-type="department">${icon('plus',14)} دپارتمان جدید</button>`)}
    <section class="metric-grid org-summary-grid">${metric({name:'دپارتمان‌ها',value:num(departmentCount,0),caption:'واحدهای اصلی سازمان',iconName:'briefcase',color:'#B68BF1'})}${metric({name:'گروه‌های کاری',value:num(teamCount,0),caption:`به‌علاوه ${num(squadCount,0)} زیرگروه تخصصی`,iconName:'team',color:'#56D6DF',glow:'rgba(84,214,223,.1)'})}${metric({name:'مدیران دپارتمان',value:num(deptManagerCount,0),caption:'مسئول مستقیم هر واحد',iconName:'user',color:'#F1D06D',glow:'rgba(241,208,109,.1)'})}${metric({name:'اعضای تخصیص‌یافته',value:num(memberCount,0),caption:`${num(unassigned.length,0)} نفر نیازمند تعیین واحد`,iconName:'hierarchy',color:'#78DBA9',glow:'rgba(120,219,169,.1)'})}</section>
    <section class="panel org-chart-panel">${panelHead('نقشه‌ی سازمانی تعاملی','نمایی فشرده از تمام دپارتمان‌ها، گروه‌های کاری و زیرگروه‌های تخصصی؛ برای باز کردن پرونده‌ی کامل هر دپارتمان یا گروه، روی گره آن کلیک کنید.',`<span class="org-chart-levels"><i>شرکت</i><b></b><i>دپارتمان</i><b></b><i>گروه</i><b></b><i>زیرگروه</i></span>`)}
      <div class="org-chart-toolbar"><label class="org-search-wrap">${icon('search',15)}<input class="input" data-filter="org-search" value="${esc(ctx.orgSearch || '')}" placeholder="جست‌وجوی دپارتمان، گروه یا عضو..." aria-label="جست‌وجو در ساختار سازمانی"></label><span class="org-chart-hint">برای دیدن جزئیات روی دپارتمان، گروه یا زیرگروه کلیک کنید. نمای کلی همیشه در پشت پنجره جزئیات حفظ می‌شود.</span></div>
      ${networkMarkup}
    </section>
    ${unassignedMarkup}
    <section class="panel">${panelHead('دایرکتوری اعضا و خطوط گزارش‌دهی','سمت، واحد سازمانی و مدیر مستقیم تمام اعضا در یک نمای قابل جست‌وجو.')}<div class="data-table-wrap"><table class="data-table org-control-table"><thead><tr><th>نام عضو</th><th>واحد سازمانی</th><th>عنوان شغلی</th><th>نقش سامانه</th><th>گزارش به</th><th></th></tr></thead><tbody>${directoryRows || `<tr><td colspan="6">${empty('عضوی برای نمایش وجود ندارد')}</td></tr>`}</tbody></table></div></section>`;
}

function settingsPage(state, ctx) {
  return `${pageHeading('تنظیمات','مدیریت اطلاعات شرکت و امنیت حساب کاربری.')}<div class="chart-layout"><section class="panel">${panelHead('اطلاعات کسب‌وکار','تنظیم نام فضای کاری')}${ctx.isOwner?`<form data-form="org"><label class="form-label">نام کسب‌وکار<input class="input" name="name" maxlength="200" required value="${esc(state.org)}"></label><div class="dialog-actions"><button class="btn btn-primary">ذخیره تغییرات</button></div><p class="form-error" data-error></p></form>`:`<div class="insight-row"><i class="insight-icon">${icon('lock',15)}</i><div><strong>تنظیمات سازمانی محدود است</strong><p>فقط مالک شرکت می‌تواند نام و تنظیمات کلی فضای کاری را تغییر دهد.</p></div></div>`}</section><section class="panel">${panelHead('تغییر رمز عبور','برای امنیت حساب، رمز فعلی را وارد کنید.')}<form data-form="password" class="form-grid"><label class="form-label wide">رمز فعلی<input class="input" type="password" name="current" required autocomplete="current-password"></label><label class="form-label wide">رمز جدید<input class="input" type="password" name="password" required minlength="8" autocomplete="new-password"></label><div class="wide"><button class="btn btn-primary">به‌روزرسانی رمز</button><p class="form-error" data-error></p></div></form></section></div>`;
}

function renderPage(state, ctx) {
  switch(ctx.page) {
    case 'kpis': return kpisPage(state,ctx);
    case 'analytics': return analyticsPage(state,ctx);
    case 'tasks': return tasksPage(state,ctx);
    case 'goals': return goalsPage(state,ctx);
    case 'team': return teamPage(state,ctx);
    case 'hierarchy': return hierarchyPage(state,ctx);
    case 'settings': return settingsPage(state,ctx);
    default: return overview(state,ctx);
  }
}

export function renderManagement(state, ctx) {
  const nav = NAV.map(group => {
    const items = group.items.filter(([page]) => page!=='hierarchy' || ctx.isOwner);
    if (!items.length) return '';
    return `<div class="nav-section">${group.section}</div><nav class="nav-list">${items.map(([page,label,iconName]) => `<button class="nav-link" data-page="${page}" aria-label="${label}" title="${label}" aria-current="${ctx.page===page?'page':'false'}">${icon(iconName,18)}<span class="nav-text">${label}</span></button>`).join('')}</nav>`;
  }).join('');
  const unread = insightItems(state).length;
  return `<div class="management-shell"><aside class="sidebar"><div class="brand"><img class="brand-symbol" src="/assets/brand-logo.png" alt="نشان TRIANGLE-SYSTEM"><span class="brand-copy"><span class="brand-name">TRIANGLE-SYSTEM</span><span class="brand-caption">BUSINESS INTELLIGENCE</span></span></div><div class="org-switch"><i class="org-avatar">${esc((state.org||'ن')[0])}</i><span class="org-copy"><strong>${esc(state.org)}</strong><small>${ctx.isOwner?'فضای مالک شرکت':'فضای مدیریت تیم'}</small></span>${icon('chevron',13)}</div>${nav}<div class="sidebar-bottom"><div class="sidebar-help">${icon('spark',17)}<span><strong>مرکز هوشمندی</strong><small>گزارش مبتنی بر داده‌های واقعی</small></span></div><div class="sidebar-profile">${avatar(state.me.name)}<span class="profile-name"><strong>${esc(state.me.name)}</strong><small>${roleName(state.me.role)}</small></span><button class="btn btn-icon btn-quiet profile-menu" title="خروج" data-action="logout">${icon('logout',16)}</button></div></div></aside>
    <div class="content-shell"><header class="topbar"><div class="breadcrumb">فضای مدیریتی <span class="muted">/</span> <strong>${esc(({overview:'نمای کلی',kpis:'شاخص‌ها',analytics:'تحلیل و گزارش',tasks:'وظایف',goals:'اهداف و پروژه‌ها',team:'تیم و عملکرد',hierarchy:'ساختار سازمانی',settings:'تنظیمات'})[ctx.page]||'نمای کلی')}</strong></div><div class="topbar-spacer"></div><button class="search-trigger" data-action="search">${icon('search',15)}<span>جست‌وجو در سامانه</span><kbd>⌘ K</kbd></button><button class="btn btn-icon" data-action="notifications" title="هشدارها">${icon('bell',17)}${unread?'<i class="notification-dot"></i>':''}</button><button class="btn btn-icon" data-action="refresh" title="به‌روزرسانی">${icon('refresh',16)}</button></header><main class="main-content">${renderPage(state,ctx)}</main></div></div>`;
}
