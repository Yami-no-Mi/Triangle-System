import { icon, esc, num, date, fullDate, statusTag, taskStatusName, priorityName, avatar, empty, progress, roleName } from './ui.js';
import { trendChart, attainment } from './charts.js';
import { averageAttainment, insightItems, overdueTasks, upcomingTasks } from './selectors.js';

const NAV = [['workspace','خانه','overview'],['my-kpis','شاخص‌های من','kpi'],['my-tasks','وظایف من','tasks'],['my-history','سوابق عملکرد','analytics'],['feedback','بازخورد مدیر','message'],['account','حساب کاربری','settings']];

function heading(title, subtitle, action='') {
  return `<div class="page-heading"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div><div class="page-actions">${action}</div></div>`;
}
function personalMetric(label,value,caption,name,color) {
  return `<article class="metric-card" style="--metric-color:${color};--metric-bg:color-mix(in srgb,${color},transparent 88%);--metric-glow:color-mix(in srgb,${color},transparent 88%)"><div class="metric-top"><span class="metric-name">${esc(label)}</span><i class="metric-icon">${icon(name,17)}</i></div><div class="metric-value">${value}</div><div class="metric-foot">${esc(caption)}</div></article>`;
}
function kpiTile(kpi) {
  const value = kpi.actual == null ? '—' : `${num(kpi.actual)} <small>${esc(kpi.unit)}</small>`;
  const percent = attainment(kpi,kpi.actual);
  return `<article class="employee-kpi"><div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px"><h3>${esc(kpi.title)}</h3>${statusTag(kpi.status)}</div><div class="kpi-value">${value}</div><p class="kpi-target">هدف ${num(kpi.target)} ${esc(kpi.unit)} · تحقق ${percent==null?'—':`${num(percent)}٪`}</p>${progress(percent||0)}<div style="display:flex;justify-content:space-between;gap:8px;margin-top:12px"><button class="btn btn-sm" data-action="submit-kpi" data-id="${kpi.id}">${icon('plus',12)} ثبت مقدار</button><button class="btn btn-sm btn-quiet" data-action="detail-kpi" data-id="${kpi.id}">مشاهده روند ${icon('arrow',11)}</button></div></article>`;
}
function taskLine(task) {
  const overdue = task.status!=='done' && task.due < new Date().toLocaleDateString('en-CA');
  return `<div class="employee-task"><i class="task-check">${task.status==='done'?icon('check',14):icon('clock',13)}</i><div class="employee-task-main"><strong>${esc(task.title)}</strong><small>${date(task.due)} · اولویت ${priorityName(task.priority)} ${overdue?'<span style="color:var(--red)">· با تأخیر</span>':''}</small></div><select class="select" aria-label="تغییر وضعیت وظیفه" data-task="${task.id}"><option value="todo" ${task.status==='todo'?'selected':''}>انجام‌نشده</option><option value="doing" ${task.status==='doing'?'selected':''}>در حال انجام</option><option value="done" ${task.status==='done'?'selected':''}>انجام‌شده</option></select></div>`;
}
function workspace(state,ctx) {
  const avg = averageAttainment(state.kpis);
  const overdue = overdueTasks(state.tasks);
  const next = upcomingTasks(state.tasks,10);
  const open = state.tasks.filter(t=>t.status!=='done');
  const latest = [...state.activity].slice(0,5);
  const feedback = state.feedback.filter(f=>f.to_user_id===state.me.id).slice(0,2);
  return `<section class="employee-hero"><div><p class="hero-overline">فضای کاری شخصی · ${new Date().toLocaleDateString('fa-IR',{weekday:'long',day:'numeric',month:'long'})}</p><h1>سلام ${esc(state.me.name)}، روزت پربار</h1><p>این‌جا می‌توانی شاخص‌ها، وظایف و مسیر پیشرفت خودت را دنبال کنی.</p></div><div class="hero-actions"><button class="btn btn-primary" data-action="my-work">${icon('target',15)} مشاهده برنامه من</button><button class="btn" data-action="notifications">${icon('bell',15)} اعلان‌ها</button></div></section>
    <section class="metric-grid">${personalMetric('میانگین تحقق شخصی',avg==null?'—':`${num(avg)}٪`,'بر اساس آخرین ثبت شاخص‌ها','target','#B68BF1')}${personalMetric('شاخص‌های من',num(state.kpis.length,0),'شاخص اختصاص‌یافته','kpi','#56D6DF')}${personalMetric('وظایف باز',num(open.length,0),`${num(state.tasks.filter(t=>t.status==='doing').length,0)} مورد در حال انجام`,'tasks','#F1D06D')}${personalMetric('وظایف با تأخیر',num(overdue.length,0),'نیازمند پیگیری','clock','#F17D92')}</section>
    <section class="employee-grid"><article class="panel"> <div class="employee-section-title"><h2>پیشرفت شاخص‌های من</h2><button class="btn btn-sm" data-page="my-kpis">همه شاخص‌ها</button></div>${state.kpis.length?`<div class="chart-canvas">${trendChart(state.kpis,365,[])}</div>`:empty('هنوز شاخصی به شما اختصاص داده نشده','پس از تخصیص شاخص توسط مدیر، روند پیشرفت در این بخش نمایش داده می‌شود.')}</article><article class="panel"><div class="employee-section-title"><h2>موعدهای پیش‌رو</h2><button class="btn btn-sm" data-page="my-tasks">همه وظایف</button></div>${next.length?next.slice(0,5).map(taskLine).join(''):empty('موعد نزدیکی ثبت نشده','در حال حاضر وظیفه‌ای با مهلت نزدیک وجود ندارد.')}</article></section>
    <section class="employee-grid"><article class="panel"><div class="employee-section-title"><h2>وظایف من</h2><span class="tag tag-cyan">${num(open.length,0)} باز</span></div>${open.length?open.slice(0,5).map(taskLine).join(''):empty('همه وظایف تکمیل شده‌اند','در حال حاضر وظیفه‌ی بازی برای شما ثبت نشده است.')}</article><article class="panel"><div class="employee-section-title"><h2>بازخورد مدیر</h2><button class="btn btn-sm" data-page="feedback">مشاهده همه</button></div>${feedback.length?feedback.map(f=>`<div class="insight-row"><i class="insight-icon">${icon('message',15)}</i><div><strong>${esc(f.from_name)}</strong><p>${esc(f.body)}</p><small class="muted">${new Date(f.created_at).toLocaleDateString('fa-IR')}</small></div></div>`).join(''):empty('بازخورد جدیدی ندارید','پیام‌های ثبت‌شده توسط مدیر در این بخش نمایش داده می‌شود.')}</article></section>
    <section class="panel"><div class="employee-section-title"><h2>فعالیت‌های اخیر من</h2><button class="btn btn-sm" data-page="my-history">مشاهده سوابق</button></div>${latest.length?`<div class="activity-list">${latest.map(a=>`<div class="activity-item"><i class="activity-dot"></i><p>${esc(a.text)}<br><small>${new Date(a.at).toLocaleString('fa-IR')}</small></p></div>`).join('')}</div>`:empty('هنوز فعالیتی ثبت نشده')}</section>`;
}

function myKpis(state) {
  return `${heading('شاخص‌های من','مقادیر فعلی، هدف و میزان تحقق شاخص‌های اختصاص‌یافته به شما.')}${state.kpis.length?`<div class="employee-kpi-grid">${state.kpis.map(kpiTile).join('')}</div>`:empty('شاخصی به شما اختصاص داده نشده','برای شروع، از مدیر خود بخواهید شاخص‌های مرتبط با مسئولیتتان را تعریف کند.')}`;
}

function myTasks(state) {
  const groups = [['todo','انجام‌نشده'],['doing','در حال انجام'],['done','تکمیل‌شده']];
  return `${heading('وظایف من','وضعیت وظایف خود را به‌روزرسانی و موعد تحویل را پیگیری کنید.')}${groups.map(([status,label])=>{const rows=state.tasks.filter(t=>t.status===status);return `<section class="panel" style="margin-bottom:14px"><div class="employee-section-title"><h2>${label}</h2><span class="kanban-count">${num(rows.length,0)}</span></div>${rows.length?rows.map(taskLine).join(''):empty(`وظیفه‌ی ${label} وجود ندارد`)}</section>`}).join('')}`;
}

function historyPage(state) {
  const rows = state.kpis.flatMap(k=>k.history.map(record=>({ ...record, kpi:k }))).sort((a,b)=>b.date.localeCompare(a.date));
  return `${heading('سوابق عملکرد','تاریخچه‌ی ثبت مقادیر و فعالیت‌های شخصی شما.')}
    <section class="panel"><div class="employee-section-title"><h2>ثبت‌های تاریخی شاخص‌ها</h2><span class="tag">${num(rows.length,0)} ثبت</span></div>${rows.length?`<div class="data-table-wrap"><table class="data-table"><thead><tr><th>شاخص</th><th>تاریخ ثبت</th><th>مقدار</th><th>هدف</th><th>درصد تحقق</th></tr></thead><tbody>${rows.map(row=>`<tr><td>${esc(row.kpi.title)}</td><td>${date(row.date)}</td><td>${num(row.value)} ${esc(row.kpi.unit)}</td><td>${num(row.kpi.target)} ${esc(row.kpi.unit)}</td><td>${attainment(row.kpi,row.value)==null?'—':`${num(attainment(row.kpi,row.value))}٪`}</td></tr>`).join('')}</tbody></table></div>`:empty('سابقه‌ای برای نمایش وجود ندارد','با ثبت مقادیر جدید، تاریخچه‌ی عملکرد شما شکل می‌گیرد.')}</section>
    <section class="panel"><div class="employee-section-title"><h2>فعالیت‌های اخیر</h2></div>${state.activity.length?`<div class="activity-list">${state.activity.map(a=>`<div class="activity-item"><i class="activity-dot"></i><p>${esc(a.text)}<br><small>${new Date(a.at).toLocaleString('fa-IR')}</small></p></div>`).join('')}</div>`:empty()}</section>`;
}

function feedbackPage(state) {
  const feedback = state.feedback.filter(f=>f.to_user_id===state.me.id);
  return `${heading('بازخورد مدیر','نکات و پیام‌هایی که برای بهبود عملکرد شما ثبت شده‌اند.')}${feedback.length?`<div class="insight-list">${feedback.map(f=>`<article class="panel"><div class="member-row">${avatar(f.from_name)}<span><strong>${esc(f.from_name)}</strong><small>${new Date(f.created_at).toLocaleString('fa-IR')}</small></span>${f.kpi_title?`<span class="tag">${esc(f.kpi_title)}</span>`:''}</div><p style="color:var(--ink-soft);font-size:12px;line-height:2;margin:16px 0 0">${esc(f.body)}</p></article>`).join('')}</div>`:empty('بازخوردی ثبت نشده','بازخوردهای مربوط به شاخص‌ها و عملکرد شما در این صفحه قرار می‌گیرند.')}`;
}

function accountPage(state) {
  return `${heading('حساب کاربری','اطلاعات شخصی و امنیت ورود به سامانه.')}<div class="chart-layout"><section class="panel"><div class="member-row" style="margin-bottom:20px">${avatar(state.me.name)}<span><strong>${esc(state.me.name)}</strong><small>${esc(state.me.email)}</small></span></div><p class="panel-subtitle">سمت سازمانی</p><p style="margin:6px 0 0">${esc(state.me.job_title || roleName(state.me.role))}</p><p class="panel-subtitle" style="margin-top:16px">دپارتمان و گروه</p><p style="margin:6px 0 0">${esc([state.me.department,state.me.team].filter(Boolean).join(' · ') || 'ثبت نشده')}</p><p class="panel-subtitle" style="margin-top:20px">فضای کاری</p><p style="margin:6px 0 0">${esc(state.org)}</p></section><section class="panel"><div class="panel-header"><div><h2 class="panel-title">تغییر رمز عبور</h2><p class="panel-subtitle">برای امنیت حساب، رمز فعلی را وارد کنید.</p></div></div><form data-form="password" class="form-grid"><label class="form-label wide">رمز فعلی<input class="input" type="password" name="current" required autocomplete="current-password"></label><label class="form-label wide">رمز جدید<input class="input" type="password" name="password" minlength="8" required autocomplete="new-password"></label><div class="wide"><button class="btn btn-primary">به‌روزرسانی رمز</button><p class="form-error" data-error></p></div></form></section></div>`;
}

function pageContent(state,ctx) {
  switch(ctx.page) {
    case 'my-kpis': return myKpis(state);
    case 'my-tasks': return myTasks(state);
    case 'my-history': return historyPage(state);
    case 'feedback': return feedbackPage(state);
    case 'account': return accountPage(state);
    default: return workspace(state,ctx);
  }
}

export function renderEmployee(state,ctx) {
  const nav = NAV.map(([page,label,iconName])=>`<button class="nav-link" data-page="${page}" aria-label="${label}" title="${label}" aria-current="${ctx.page===page?'page':'false'}">${icon(iconName,17)}<span class="nav-text">${label}</span></button>`).join('');
  return `<div class="employee-shell"><header class="employee-topbar"><div class="brand"><img class="brand-symbol" src="/assets/brand-logo.png" alt="نشان TRIANGLE-SYSTEM"><span class="brand-copy"><span class="brand-name">TRIANGLE-SYSTEM</span><span class="brand-caption">فضای کاری من</span></span></div><nav class="employee-nav">${nav}</nav><div class="topbar-spacer"></div><button class="btn btn-icon" data-action="notifications" title="اعلان‌ها">${icon('bell',17)}</button><button class="btn btn-icon" data-action="refresh" title="به‌روزرسانی">${icon('refresh',16)}</button>${avatar(state.me.name)}<button class="btn btn-sm" data-action="logout">خروج</button></header><main class="employee-main">${pageContent(state,ctx)}</main></div>`;
}
