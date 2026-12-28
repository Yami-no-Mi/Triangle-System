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
  const rows = members.map(user => {
    const kpis = state.kpis.filter(k=>k.owner_id===user.id), tasks = state.tasks.filter(t=>t.owner_id===user.id);
    const avg = averageAttainment(kpis);
    const open = tasks.filter(t=>t.status!=='done').length;
    return `<tr><td><div class="member-row">${avatar(user.name)}<span><strong>${esc(user.name)}</strong><small>${esc(user.email)}</small></span></div></td><td>${roleName(user.role)}</td><td>${num(kpis.length,0)}</td><td>${avg==null?'—':`${num(avg)}٪`}</td><td>${num(open,0)} وظیفه</td><td>${ctx.isOwner?`<button class="btn btn-sm" data-action="edit-hierarchy" data-id="${user.id}">${icon('edit',12)} ساختار</button>`:''}<button class="btn btn-sm btn-quiet" data-action="feedback" data-id="${user.id}">${icon('message',12)} بازخورد</button></td></tr>`;
  }).join('');
  return `${pageHeading('تیم و عملکرد','نمایش مسئولیت‌ها، شاخص‌های اختصاص‌یافته و بازخوردهای تیم.',`${ctx.isAdmin?`<button class="btn btn-primary" data-action="create-user">${icon('plus',15)} افزودن عضو</button>`:''}`)}
    <section class="metric-grid">${metric({name:'اعضای قابل مشاهده',value:num(state.users.length-1,0),caption:'در محدوده دسترسی فعلی',iconName:'team',color:'#56D6DF',glow:'rgba(84,214,223,.1)'})}${metric({name:'شاخص‌های اختصاصی',value:num(state.kpis.filter(k=>k.owner_id).length,0),caption:'دارای مسئول مشخص',iconName:'kpi',color:'#B68BF1'})}${metric({name:'وظایف تکمیل‌شده',value:num(state.tasks.filter(t=>t.status==='done').length,0),caption:`از ${num(state.tasks.length,0)} وظیفه`,iconName:'check',color:'#78DBA9',glow:'rgba(120,219,169,.1)'})}${metric({name:'بازخوردهای ثبت‌شده',value:num(state.feedback.length,0),caption:'در محدوده دسترسی',iconName:'message',color:'#F1D06D',glow:'rgba(241,208,109,.1)'})}</section>
    <section class="panel">${panelHead('اعضای تیم','شاخص‌ها و وظایف بر اساس داده‌های جاری')}<div class="data-table-wrap"><table class="data-table"><thead><tr><th>عضو</th><th>نقش</th><th>شاخص</th><th>میانگین تحقق</th><th>وظایف باز</th><th>اقدامات</th></tr></thead><tbody>${rows || `<tr><td colspan="6">${empty('عضوی در این محدوده نیست')}</td></tr>`}</tbody></table></div></section>
    <section class="panel">${panelHead('بازخوردهای اخیر','پیام‌های مدیریتی مرتبط با عملکرد')}${state.feedback.length?`<div class="activity-list">${state.feedback.slice(0,8).map(f=>`<div class="insight-row"><i class="insight-icon">${icon('message',15)}</i><div><strong>${esc(f.from_name)} ← ${esc(f.to_name)}</strong><p>${esc(f.body)}</p><small class="muted">${new Date(f.created_at).toLocaleString('fa-IR')} ${f.kpi_title?`· ${esc(f.kpi_title)}`:''}</small></div></div>`).join('')}</div>`:empty('بازخوردی ثبت نشده')}</section>`;
}

function hierarchyPage(state, ctx) {
  const owner = state.users.find(u=>u.role==='owner');
  const managers = state.users.filter(u=>u.role==='manager');
  const directEmployees = state.users.filter(u=>u.role==='employee' && (!u.manager_id || u.manager_id===owner?.id));
  const branch = manager => {
    const people = state.users.filter(u=>u.role==='employee' && u.manager_id===manager.id);
    return `<div class="org-branch"><article class="org-node manager-node"><strong>${esc(manager.name)}</strong><small>مدیر تیم · ${num(people.length,0)} گزارش مستقیم</small><button class="btn btn-sm" style="margin-top:8px" data-action="edit-hierarchy" data-id="${manager.id}">${icon('edit',11)} مدیریت</button></article>${people.map(user=>`<div class="org-employee"><span><strong>${esc(user.name)}</strong><small>کارمند</small></span><button class="btn btn-sm btn-icon" data-action="edit-hierarchy" data-id="${user.id}" title="تغییر مدیر">${icon('edit',12)}</button></div>`).join('') || '<span class="muted text-small">هنوز عضوی به این مدیر متصل نیست</span>'}</div>`;
  };
  return `${pageHeading('ساختار سازمانی','مالک شرکت تنها نقش مجاز برای تغییر مدیران و ارتباط‌های گزارش‌دهی است.',`<button class="btn" data-action="create-user" data-role="employee">${icon('plus',14)} افزودن کارمند</button><button class="btn btn-primary" data-action="create-user" data-role="manager">${icon('plus',14)} افزودن مدیر</button>`)}
    <section class="panel">${panelHead('نمودار گزارش‌دهی','ساختار فعلی شرکت بر اساس ارتباط‌های ذخیره‌شده در پایگاه داده')}<div class="org-tree"><article class="org-node owner-node"><strong>${esc(owner?.name||'مالک شرکت')}</strong><small>مالک شرکت · دسترسی کامل</small></article><i class="org-connect"></i><div class="org-branches">${managers.map(branch).join('')}${directEmployees.length?`<div class="org-branch"><article class="org-node"><strong>گزارش مستقیم به مالک</strong><small>${num(directEmployees.length,0)} کارمند</small></article>${directEmployees.map(user=>`<div class="org-employee"><span><strong>${esc(user.name)}</strong><small>کارمند</small></span><button class="btn btn-sm btn-icon" data-action="edit-hierarchy" data-id="${user.id}" title="تغییر مدیر">${icon('edit',12)}</button></div>`).join('')}</div>`:''}</div></div></section>
    <section class="panel">${panelHead('کنترل‌های ساختار','تغییر نقش یا مدیر گزارش‌دهی فقط از این بخش و با حساب مالک انجام می‌شود.')}<div class="data-table-wrap"><table class="data-table"><thead><tr><th>نام</th><th>ایمیل</th><th>نقش</th><th>گزارش به</th><th></th></tr></thead><tbody>${state.users.filter(u=>!u.owner).map(u=>{const boss=state.users.find(x=>x.id===u.manager_id);return `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${roleName(u.role)}</td><td>${esc(boss?.name||'مالک')}</td><td><button class="btn btn-sm" data-action="edit-hierarchy" data-id="${u.id}">${icon('edit',12)} تغییر</button></td></tr>`}).join('')}</tbody></table></div></section>`;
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
  return `<div class="management-shell"><aside class="sidebar"><div class="brand"><img class="brand-symbol" src="/assets/brand-logo.webp" alt="نشان نبض"><span class="brand-copy"><span class="brand-name">نبض</span><span class="brand-caption">BUSINESS INTELLIGENCE</span></span></div><div class="org-switch"><i class="org-avatar">${esc((state.org||'ن')[0])}</i><span class="org-copy"><strong>${esc(state.org)}</strong><small>${ctx.isOwner?'فضای مالک شرکت':'فضای مدیریت تیم'}</small></span>${icon('chevron',13)}</div>${nav}<div class="sidebar-bottom"><div class="sidebar-help">${icon('spark',17)}<span><strong>مرکز هوشمندی</strong><small>گزارش مبتنی بر داده‌های واقعی</small></span></div><div class="sidebar-profile">${avatar(state.me.name)}<span class="profile-name"><strong>${esc(state.me.name)}</strong><small>${roleName(state.me.role)}</small></span><button class="btn btn-icon btn-quiet profile-menu" title="خروج" data-action="logout">${icon('logout',16)}</button></div></div></aside>
    <div class="content-shell"><header class="topbar"><div class="breadcrumb">فضای مدیریتی <span class="muted">/</span> <strong>${esc(({overview:'نمای کلی',kpis:'شاخص‌ها',analytics:'تحلیل و گزارش',tasks:'وظایف',goals:'اهداف و پروژه‌ها',team:'تیم و عملکرد',hierarchy:'ساختار سازمانی',settings:'تنظیمات'})[ctx.page]||'نمای کلی')}</strong></div><div class="topbar-spacer"></div><button class="search-trigger" data-action="search">${icon('search',15)}<span>جست‌وجو در سامانه</span><kbd>⌘ K</kbd></button><button class="btn btn-icon" data-action="notifications" title="هشدارها">${icon('bell',17)}${unread?'<i class="notification-dot"></i>':''}</button><button class="btn btn-icon" data-action="refresh" title="به‌روزرسانی">${icon('refresh',16)}</button></header><main class="main-content">${renderPage(state,ctx)}</main></div></div>`;
}
