import { api } from './api.js';
import { renderManagement, renderDepartmentDetail } from './management.js';
import { renderEmployee } from './employee.js';
import { icon, esc, num, date, fullDate, roleName, statusTag, initials, today, selectOptions, empty } from './ui.js';
import { lineChart, attainment } from './charts.js';
import { insightItems, averageAttainment } from './selectors.js';

const root = document.querySelector('#root');
const dialog = document.querySelector('#dialog');
const toastRegion = document.querySelector('#toast-region');
const state = {
  data: null, page: 'overview', period: '365', hiddenSeries: [],
  kpiSearch: '', kpiStatus: 'all', kpiCategory: 'all', authMode: 'login',
  calendarOffset: 0, calendarSelectedDate: null, hierarchy: null, orgSearch: ''
};

function activateChartSeries(trigger) {
  const chart = trigger?.closest?.('[data-chart-interactive]');
  if (!chart) return;
  const id = String(trigger.dataset.seriesId || '');
  const series = [...chart.querySelectorAll('.trend-series')].find(node => node.dataset.seriesId === id);
  if (!series || series.classList.contains('is-hidden')) return;
  chart.dataset.activeSeries = id;
  chart.querySelectorAll('.trend-series').forEach(node => node.classList.toggle('is-active', node.dataset.seriesId === id));
  const info = chart.querySelector('[data-chart-info]');
  if (!info) return;
  info.querySelector('[data-chart-title]')?.replaceChildren(document.createTextNode(trigger.dataset.seriesTitle || series.dataset.seriesTitle || 'شاخص'));
  info.querySelector('[data-chart-description]')?.replaceChildren(document.createTextNode(trigger.dataset.seriesDescription || series.dataset.seriesDescription || 'روند این شاخص بر اساس مقادیر ثبت‌شده نمایش داده شده است.'));
  info.querySelector('[data-chart-value]')?.replaceChildren(document.createTextNode(`آخرین تحقق: ${trigger.dataset.seriesLatest || series.dataset.seriesLatest || '—'}`));
  const mark = info.querySelector('.signal-info-mark');
  if (mark) mark.style.setProperty('--signal-color', series.style.getPropertyValue('--series-color') || '#B68BF1');
}
function resetChartSeries(chart) {
  if (!chart) return;
  delete chart.dataset.activeSeries;
  chart.querySelectorAll('.trend-series').forEach(node => node.classList.remove('is-active'));
  const info = chart.querySelector('[data-chart-info]');
  if (!info) return;
  info.querySelector('[data-chart-title]')?.replaceChildren(document.createTextNode('راهنمای روندها'));
  info.querySelector('[data-chart-description]')?.replaceChildren(document.createTextNode('برای مشاهده‌ی توضیح هر شاخص، نشانگر را روی منحنی رنگی یا نام آن قرار دهید.'));
  info.querySelector('[data-chart-value]')?.replaceChildren(document.createTextNode('هدف مرجع: ۱۰۰٪'));
  const mark = info.querySelector('.signal-info-mark');
  if (mark) mark.style.removeProperty('--signal-color');
}

const isEmployee = () => state.data?.me.role === 'employee';
const isOwner = () => state.data?.me.role === 'owner' || !!state.data?.me.owner;
const isAdmin = () => ['owner','manager'].includes(state.data?.me.role);

function context() {
  return {
    page: state.page, period: state.period, hiddenSeries: state.hiddenSeries,
    kpiSearch: state.kpiSearch, kpiStatus: state.kpiStatus, kpiCategory: state.kpiCategory,
    isOwner: isOwner(), isAdmin: isAdmin(),
    calendarOffset: state.calendarOffset, calendarSelectedDate: state.calendarSelectedDate,
    hierarchy: state.hierarchy, orgSearch: state.orgSearch
  };
}

function draw() {
  if (!state.data) {
    root.innerHTML = renderAuth();
  } else {
    if (isEmployee() && ['overview','kpis','analytics','tasks','goals','team','hierarchy','settings'].includes(state.page)) state.page = 'workspace';
    if (isAdmin() && state.page === 'workspace') state.page = 'overview';
    if (!isOwner() && state.page === 'hierarchy') state.page = 'overview';
    root.innerHTML = isEmployee() ? renderEmployee(state.data, context()) : renderManagement(state.data, context());
  }
  root.setAttribute('aria-busy','false');
}

async function refresh(showError = true) {
  try {
    state.data = await api('state');
    if (state.page === 'hierarchy' && isOwner()) state.hierarchy = await api('hierarchy');
    draw();
  } catch (error) {
    if (error.status === 401) {
      state.data = null;
      draw();
    } else if (showError) toast(error.message, true);
  }
}

function renderAuth() {
  const register = state.authMode === 'register';
  return `<main class="auth-shell"><section class="auth-intro" aria-hidden="true"></section><section class="auth-form-side"><div class="auth-card"><div class="auth-card-head"><span class="eyebrow">${register?'شروع فضای کاری جدید':'خوش آمدید'}</span><h2>${register?'ساخت فضای کاری شرکت':'ورود به فضای کاری'}</h2><p>${register?'حساب مالک شرکت را ایجاد کنید و تیم خود را سازمان‌دهی کنید.':'برای ادامه، اطلاعات حساب خود را وارد کنید.'}</p></div><form data-form="auth" class="auth-form">${register?`<label class="form-label">نام کسب‌وکار<input class="input" name="org" required maxlength="200" autocomplete="organization" placeholder="مثلاً گروه توسعه آریا"></label><label class="form-label">نام و نام خانوادگی<input class="input" name="name" required maxlength="200" autocomplete="name" placeholder="نام شما"></label>`:''}<label class="form-label">ایمیل<input class="input" name="email" type="email" required autocomplete="email" placeholder="name@company.com" dir="ltr"></label><label class="form-label">رمز عبور<input class="input" name="password" type="password" required minlength="8" autocomplete="${register?'new-password':'current-password'}" placeholder="حداقل ۸ نویسه" dir="ltr"></label><p class="form-error" data-error></p><button class="btn btn-primary auth-submit">${register?'ایجاد فضای کاری':'ورود امن'} ${icon('arrow',15)}</button></form><div class="auth-switch">${register?'حساب دارید؟':'هنوز فضای کاری ندارید؟'} <button data-action="auth-mode" data-value="${register?'login':'register'}">${register?'ورود به حساب':'ساخت حساب مالک'}</button></div><div class="auth-security">${icon('lock',13)} اطلاعات ورود با نشست امن محافظت می‌شود.</div></div></section></main>`;
}

function toast(message, error = false) {
  const node = document.createElement('div');
  node.className = `toast${error?' error':''}`;
  node.textContent = message;
  toastRegion.append(node);
  setTimeout(() => node.remove(), 3800);
}

function openDialog(title, subtitle, content, wide = false) {
  dialog.classList.toggle('dialog-wide', wide);
  dialog.classList.remove('org-detail-dialog');
  dialog.innerHTML = `<div class="dialog-inner"><div class="dialog-head"><div><h2>${esc(title)}</h2>${subtitle?`<p>${esc(subtitle)}</p>`:''}</div><button class="btn btn-icon btn-quiet" data-action="close-dialog" aria-label="بستن">${icon('close',16)}</button></div>${content}</div>`;
  if (!dialog.open) dialog.showModal();
}
function closeDialog() { if (dialog.open) dialog.close(); dialog.classList.remove('org-detail-dialog','dialog-wide'); }
function openDepartmentDialog(departmentId, focusUnitId = null) {
  const units = state.hierarchy?.units || state.data?.orgUnits || [];
  const department = units.find(unit => unit.id === Number(departmentId) && unit.type === 'department');
  if (!department) { toast('اطلاعات دپارتمان پیدا نشد؛ ساختار را به‌روزرسانی کنید.', true); return; }
  const content = renderDepartmentDetail(state.data, state.hierarchy, department.id);
  const lead = (state.hierarchy?.users || state.data.users || []).find(user => user.id === department.lead_user_id);
  openDialog(department.name, `${lead?.name || 'سرپرست تعیین نشده'} · جزئیات کامل دپارتمان و ساختار زیرمجموعه`, content, true);
  dialog.classList.add('org-detail-dialog');
  if (focusUnitId) {
    requestAnimationFrame(() => {
      const target = dialog.querySelector(`[data-org-unit-id="${Number(focusUnitId)}"]`);
      if (!target) return;
      target.classList.add('is-focus-target');
      target.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }
}

const field = (name,label,type='text',value='',opts=null,required=true,wide=false,extra='') => {
  const cls = `form-label${wide?' wide':''}`;
  if (type === 'select') return `<label class="${cls}">${esc(label)}<select class="select" name="${name}" ${required?'required':''} ${extra}>${opts || ''}</select></label>`;
  if (type === 'textarea') return `<label class="${cls}">${esc(label)}<textarea class="textarea" name="${name}" ${required?'required':''} ${extra}>${esc(value)}</textarea></label>`;
  return `<label class="${cls}">${esc(label)}<input class="input" name="${name}" type="${type}" value="${esc(value)}" ${required?'required':''} ${type==='number'?'step="any"':''} ${extra}></label>`;
};
const formShell = (formName, fields, submitText='ذخیره تغییرات', actionData='') => `<form data-form="${formName}" ${actionData} class="form-grid">${fields.join('')}<div class="wide"><p class="form-error" data-error></p><div class="dialog-actions"><button class="btn btn-primary">${submitText}</button><button type="button" class="btn" data-action="close-dialog">انصراف</button></div></div></form>`;
function managerOptions(selected) {
  const managers = state.data.users.filter(user => user.role === 'manager' || user.role === 'owner');
  return selectOptions(managers, selected, 'انتخاب مدیر گزارش‌دهی');
}
function userOptions(selected) {
  return selectOptions(state.data.users, selected, 'بدون مسئول');
}
function goalOptions(selected) { return selectOptions(state.data.goals, selected, 'بدون هدف مرتبط'); }
function kpiOptions(selected) { return selectOptions(state.data.kpis, selected, 'بدون شاخص مرتبط'); }
function projectOptions(selected) { return selectOptions(state.data.projects, selected, 'بدون پروژه مرتبط'); }

function openResourceForm(resource, id = null) {
  const data = state.data;
  const existing = id ? data[resource]?.find(item => String(item.id) === String(id)) : null;
  const fields = [];
  const add = (name,label,type='text',value='',options=null,required=true,wide=false,extra='') => fields.push(field(name,label,type,value,options,required,wide,extra));
  if (resource === 'kpis') {
    add('title','نام شاخص','text',existing?.title || '');
    add('category','دسته‌بندی','text',existing?.category || '');
    add('unit','واحد اندازه‌گیری','text',existing?.unit || '');
    add('target','مقدار هدف','number',existing?.target ?? '');
    add('direction','جهت مطلوب','select',existing?.direction || 'up',`<option value="up" ${existing?.direction!=='down'?'selected':''}>افزایش بهتر است</option><option value="down" ${existing?.direction==='down'?'selected':''}>کاهش بهتر است</option>`);
    add('warn','آستانه هشدار (درصد)','number',existing?.warn ?? 80);
    add('start','تاریخ شروع','date',existing?.start || today());
    add('due','تاریخ پایان','date',existing?.due || new Date(Date.now()+180*864e5).toLocaleDateString('en-CA'));
    add('owner_id','مسئول شاخص','select',existing?.owner_id ?? '',userOptions(existing?.owner_id),false);
    add('goal_id','هدف مرتبط','select',existing?.goal_id ?? '',goalOptions(existing?.goal_id),false);
    add('description','توضیحات','textarea',existing?.description || '',null,false,true);
    add('weight','وزن شاخص (اختیاری)','number',existing?.weight ?? 1,null,false,false,'min="0.01" max="100" step="0.1"');
    add('formula','فرمول محاسباتی (اختیاری)','text',existing?.formula || '',null,false,false,'maxlength="500" dir="ltr" placeholder="KPI_1 + KPI_2"');
  } else if (resource === 'tasks') {
    add('title','عنوان وظیفه','text',existing?.title || '');
    add('due','موعد تحویل','date',existing?.due || today());
    add('priority','اولویت','select',existing?.priority || 'mid',`<option value="high" ${existing?.priority==='high'?'selected':''}>زیاد</option><option value="mid" ${!existing||existing?.priority==='mid'?'selected':''}>متوسط</option><option value="low" ${existing?.priority==='low'?'selected':''}>کم</option>`);
    add('status','وضعیت','select',existing?.status || 'todo',`<option value="todo" ${!existing||existing?.status==='todo'?'selected':''}>انجام‌نشده</option><option value="doing" ${existing?.status==='doing'?'selected':''}>در حال انجام</option><option value="done" ${existing?.status==='done'?'selected':''}>انجام‌شده</option>`);
    add('owner_id','مسئول','select',existing?.owner_id ?? '',userOptions(existing?.owner_id),false);
    add('goal_id','هدف مرتبط','select',existing?.goal_id ?? '',goalOptions(existing?.goal_id),false);
    add('kpi_id','شاخص مرتبط','select',existing?.kpi_id ?? '',kpiOptions(existing?.kpi_id),false);
    add('project_id','پروژه مرتبط','select',existing?.project_id ?? '',projectOptions(existing?.project_id),false);
  } else if (resource === 'goals') {
    add('title','عنوان هدف','text',existing?.title || '');
    add('due','موعد هدف','date',existing?.due || new Date(Date.now()+90*864e5).toLocaleDateString('en-CA'));
    add('owner_id','مسئول هدف','select',existing?.owner_id ?? '',userOptions(existing?.owner_id),false);
  } else if (resource === 'projects') {
    add('title','نام پروژه','text',existing?.title || '');
    add('due','موعد پروژه','date',existing?.due || new Date(Date.now()+90*864e5).toLocaleDateString('en-CA'));
    add('state','وضعیت پروژه','select',existing?.state || 'planned',`<option value="planned" ${!existing||existing?.state==='planned'?'selected':''}>برنامه‌ریزی‌شده</option><option value="active" ${existing?.state==='active'?'selected':''}>فعال</option><option value="done" ${existing?.state==='done'?'selected':''}>پایان‌یافته</option>`);
    add('owner_id','مسئول پروژه','select',existing?.owner_id ?? '',userOptions(existing?.owner_id),false);
  }
  const title = existing ? 'ویرایش اطلاعات' : ({kpis:'تعریف شاخص جدید',tasks:'ایجاد وظیفه',goals:'تعریف هدف جدید',projects:'ایجاد پروژه'}[resource] || 'ایجاد مورد جدید');
  openDialog(title, 'اطلاعات بر اساس دسترسی سازمانی شما ذخیره می‌شود.', formShell(`resource-${resource}`,fields,existing?'ذخیره تغییرات':'ایجاد'), true);
  const form = dialog.querySelector('form');
  form.dataset.resource = resource;
  if (existing) form.dataset.id = existing.id;
}

function unitOptions(selected, allowed = null) {
  const units = (state.data.orgUnits || []).filter(unit => !allowed || allowed.includes(unit.type));
  const types = { department: 'دپارتمان', workgroup: 'گروه کاری', squad: 'زیرگروه' };
  return `<option value="">بدون واحد سازمانی</option>${units.map(unit => `<option value="${unit.id}" ${String(unit.id) === String(selected ?? '') ? 'selected' : ''}>${types[unit.type]} · ${esc(unit.name)}</option>`).join('')}`;
}
function departmentForUnit(orgUnitId) {
  const units = state.data.orgUnits || [];
  let unit = units.find(item => item.id === Number(orgUnitId));
  while (unit && unit.type !== 'department') unit = units.find(item => item.id === unit.parent_id);
  return unit || null;
}
function managerSelectOptions(selected, orgUnitId = null) {
  const department = departmentForUnit(orgUnitId);
  const managers = state.data.users
    .filter(user => user.role === 'manager' || user.owner)
    .filter(user => department ? user.owner || user.org_unit_id === department.id : user.owner);
  return selectOptions(managers, selected ?? state.data.me.id, 'انتخاب مدیر گزارش‌دهی');
}
function defaultManagerForUnit(orgUnitId) {
  return departmentForUnit(orgUnitId)?.lead_user_id || state.data.me.id;
}
function openUserForm(role = 'employee', defaultUnitId = null) {
  const units = state.data.orgUnits || [];
  const initialRole = role === 'manager' ? 'manager' : 'employee';
  const defaultManager = initialRole === 'manager' ? state.data.me.id : defaultManagerForUnit(defaultUnitId);
  const fields = [
    field('name','نام و نام خانوادگی','text',''),
    field('email','ایمیل','email','',null,true,false,'dir="ltr"'),
    field('password','رمز اولیه','password','',null,true,false,'minlength="8" autocomplete="new-password"'),
    field('job_title','عنوان شغلی','text','',null,false),
    field('org_unit_id','واحد سازمانی','select',defaultUnitId ?? '',unitOptions(defaultUnitId),false,true),
    isOwner() ? field('role','نقش سامانه','select',initialRole,`<option value="employee" ${initialRole==='employee'?'selected':''}>کارمند / متخصص</option><option value="manager" ${initialRole==='manager'?'selected':''}>مدیر دپارتمان</option>`,true) : `<input type="hidden" name="role" value="employee">`,
    isOwner() && initialRole === 'manager' ? `<input type="hidden" name="manager_id" value="${state.data.me.id}">` : field('manager_id','مدیر گزارش‌دهی','select',defaultManager,managerSelectOptions(defaultManager,defaultUnitId),false,true)
  ];
  openDialog('افزودن عضو جدید','عضو به یک واحد سازمانی متصل می‌شود؛ نقش مدیر دپارتمان فقط برای مسئول مستقیم یک دپارتمان است.',formShell('create-user',fields,'ایجاد حساب'),true);
  const form = dialog.querySelector('form');
  const roleSelect = form.querySelector('[name="role"]');
  const unitSelect = form.querySelector('[name="org_unit_id"]');
  const syncFields = () => {
    const selectedRole = roleSelect?.value || 'employee';
    if (selectedRole === 'manager') {
      unitSelect.innerHTML = unitOptions(unitSelect.value, ['department']);
      const managerField = form.querySelector('[name="manager_id"]');
      if (managerField && managerField.type !== 'hidden') managerField.closest('label')?.remove();
      if (!managerField || managerField.type !== 'hidden') form.insertAdjacentHTML('beforeend', `<input type="hidden" name="manager_id" value="${state.data.me.id}">`);
    } else {
      unitSelect.innerHTML = unitOptions(unitSelect.value);
      const managerField = form.querySelector('[name="manager_id"]');
      if (!managerField || managerField.type === 'hidden') {
        const hidden = managerField;
        if (hidden) hidden.remove();
        const wrapper = document.createElement('label'); wrapper.className = 'form-label wide'; wrapper.innerHTML = `<span>مدیر گزارش‌دهی</span><select class="select" name="manager_id">${managerSelectOptions(defaultManagerForUnit(unitSelect.value),unitSelect.value)}</select>`;
        form.querySelector('.wide')?.before(wrapper);
      }
    }
  };
  roleSelect?.addEventListener('change', syncFields);
  syncFields();
  unitSelect?.addEventListener('change', () => {
    const managerField = form.querySelector('[name="manager_id"]');
    if (managerField && managerField.type !== 'hidden') managerField.innerHTML = managerSelectOptions(null,unitSelect.value);
    const selectedUnit = units.find(unit => unit.id === Number(unitSelect.value));
    if (managerField && managerField.type !== 'hidden') managerField.value = String(defaultManagerForUnit(unitSelect.value));
  });
}

function openHierarchyForm(id) {
  const member = (state.hierarchy?.users || state.data.users).find(user => user.id === Number(id));
  if (!member || member.owner) return;
  const roleOptions = `<option value="employee" ${member.role==='employee'?'selected':''}>کارمند / متخصص</option><option value="manager" ${member.role==='manager'?'selected':''}>مدیر دپارتمان</option>`;
  const reports = (state.hierarchy?.users || state.data.users).some(user => user.manager_id === member.id);
  const units = state.hierarchy?.units || state.data.orgUnits || [];
  const options = unitOptions(member.org_unit_id);
  const fields = [
    field('org_unit_id','واحد سازمانی','select',member.org_unit_id ?? '',options,false,true),
    field('job_title','عنوان شغلی','text',member.job_title || '',null,false,true),
    field('role','نقش سامانه','select',member.role,roleOptions),
    field('manager_id','مدیر گزارش‌دهی','select',member.manager_id ?? state.data.me.id,managerSelectOptions(member.manager_id,member.org_unit_id),true,true),
    reports && member.role==='manager' ? `<label class="form-label wide"><span>اعضای این مدیر هنگام تنزل نقش به مالک منتقل شوند</span><input type="checkbox" name="reassign_reports" value="yes"></label>` : ''
  ].filter(Boolean);
  openDialog('ویرایش جایگاه سازمانی',`تخصیص دپارتمان، گروه کاری، عنوان و خط گزارش‌دهی ${member.name}`,formShell('hierarchy',fields,'ذخیره جایگاه',`data-id="${member.id}"`),true);
  const form = dialog.querySelector('form');
  const role = form.querySelector('[name="role"]');
  const manager = form.querySelector('[name="manager_id"]');
  const unit = form.querySelector('[name="org_unit_id"]');
  const defaultReportingManager = () => {
    const preferred = defaultManagerForUnit(unit.value);
    return preferred === member.id ? state.data.me.id : preferred;
  };
  const syncManager = () => {
    if (role.value === 'manager') {
      manager.value = String(state.data.me.id);
      manager.disabled = false;
      unit.innerHTML = unitOptions(unit.value,['department']);
    } else {
      manager.disabled = false;
      unit.innerHTML = unitOptions(unit.value);
      manager.innerHTML = managerSelectOptions(defaultReportingManager(),unit.value);
      manager.value = String(defaultReportingManager());
    }
  };
  role.addEventListener('change', syncManager);
  unit.addEventListener('change', () => { if (role.value !== 'manager') { manager.innerHTML = managerSelectOptions(defaultReportingManager(),unit.value); manager.value = String(defaultReportingManager()); } });
  syncManager();
}

function openUnitForm(type = 'department', id = null, parentId = null) {
  const units = state.hierarchy?.units || state.data.orgUnits || [];
  const existing = id ? units.find(unit => unit.id === Number(id)) : null;
  if (existing) type = existing.type;
  const allowedParents = type === 'workgroup' ? units.filter(unit => unit.type === 'department') : type === 'squad' ? units.filter(unit => unit.type === 'workgroup') : [];
  const parentSelected = existing?.parent_id ?? parentId ?? '';
  const parentOptions = selectOptions(allowedParents,parentSelected,'انتخاب واحد والد');
  const typeNames = { department:'دپارتمان', workgroup:'گروه کاری', squad:'زیرگروه تخصصی' };
  const getDepartmentId = (parentValue = parentSelected) => {
    if (type === 'department') return existing?.id ?? null;
    const parent = units.find(unit => unit.id === Number(parentValue));
    return (parent?.type === 'department' ? parent : units.find(unit => unit.id === parent?.parent_id && unit.type === 'department'))?.id ?? null;
  };
  const leadOptionsForCurrentParent = (selected, parentValue = parentSelected) => {
    const departmentId = getDepartmentId(parentValue);
    const candidates = type === 'department'
      ? (existing ? state.data.users.filter(user => user.role === 'manager' && user.org_unit_id === existing.id) : [])
      : state.data.users.filter(user => !user.owner && departmentForUnit(user.org_unit_id)?.id === departmentId);
    return selectOptions(candidates,selected ?? '', 'بدون سرپرست');
  };
  const typeField = existing
    ? `<label class="form-label"><span>سطح ساختار</span><div class="org-form-root-note">${icon('hierarchy',14)} ${typeNames[type]} · سطح این واحد پس از ایجاد ثابت است</div><input type="hidden" name="type" value="${type}"></label>`
    : field('type','سطح ساختار','select',type,`<option value="department" ${type==='department'?'selected':''}>دپارتمان</option><option value="workgroup" ${type==='workgroup'?'selected':''}>گروه کاری</option><option value="squad" ${type==='squad'?'selected':''}>زیرگروه تخصصی</option>`,true);
  const fields = [
    typeField,
    type !== 'department' ? field('parent_id','واحد بالادست','select',parentSelected,parentOptions,true,true) : `<div class="form-label"><span>واحد بالادست</span><div class="org-form-root-note">${icon('hierarchy',14)} شرکت RedTriangle · سطح اصلی</div></div>`,
    field('name','نام واحد','text',existing?.name || '',null,true),
    field('code','کد اختصاری','text',existing?.code || '',null,false,false,'maxlength="30" dir="ltr" placeholder="مثلاً ENG"'),
    field('lead_user_id','سرپرست / مدیر واحد','select',existing?.lead_user_id ?? '',leadOptionsForCurrentParent(existing?.lead_user_id),false),
    field('color','رنگ شناسایی واحد','color',existing?.color || '#b68bf1',null,false),
    field('status','وضعیت واحد','select',existing?.status || 'active',`<option value="active" ${!existing||existing.status==='active'?'selected':''}>فعال</option><option value="planned" ${existing?.status==='planned'?'selected':''}>در برنامه</option><option value="archived" ${existing?.status==='archived'?'selected':''}>بایگانی</option>`),
    field('description','شرح مأموریت و محدوده مسئولیت','textarea',existing?.description || '',null,false,true,'maxlength="500"')
  ];
  const form = formShell('org-unit',fields,existing?'ذخیره تغییرات':'ایجاد '+typeNames[type],existing?`data-id="${existing.id}"`:'');
  const deleteAction = existing ? `<div class="org-unit-danger-zone"><div><strong>حذف واحد سازمانی</strong><small>واحد دارای عضو یا زیرواحد تا زمان جابه‌جایی آن‌ها حذف نمی‌شود.</small></div><button type="button" class="btn btn-danger btn-sm" data-action="delete-unit" data-id="${existing.id}">${icon('trash',13)} حذف واحد</button></div>` : '';
  openDialog(existing?'ویرایش '+typeNames[type]:'ایجاد '+typeNames[type], 'واحدها شناسه مستقل دارند و در چارت و انتساب اعضا استفاده می‌شوند.',form + deleteAction,true);
  const formElement = dialog.querySelector('form');
  const parentSelect = formElement.querySelector('[name="parent_id"]');
  const leadSelect = formElement.querySelector('[name="lead_user_id"]');
  parentSelect?.addEventListener('change', () => {
    if (leadSelect) leadSelect.innerHTML = leadOptionsForCurrentParent(null,parentSelect.value);
  });
}

function openFeedbackForm(userId = null) {
  const recipients = state.data.users.filter(user=>user.role==='employee');
  const options = selectOptions(recipients,userId,'انتخاب کارمند');
  const fields = [
    field('to_user_id','گیرنده','select',userId,options,true),
    field('kpi_id','شاخص مرتبط (اختیاری)','select','',kpiOptions(''),false),
    field('body','متن بازخورد','textarea','',null,true,true,'maxlength="2000"')
  ];
  openDialog('ثبت بازخورد مدیریتی','این پیام فقط برای کارمند انتخاب‌شده و مدیران مجاز قابل مشاهده است.',formShell('feedback',fields,'ارسال بازخورد'));
}

function openKpiDetail(id) {
  const kpi = state.data.kpis.find(item=>item.id===Number(id));
  if (!kpi) return;
  const canEdit = isAdmin();
  const canSubmit = true;
  const percent = attainment(kpi,kpi.actual);
  const history = [...(kpi.history||[])].sort((a,b)=>a.date.localeCompare(b.date));
  const content = `<div class="metric-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:18px"><article class="metric-card"><span class="metric-name">مقدار فعلی</span><div class="metric-value">${kpi.actual==null?'—':num(kpi.actual)}</div><div class="metric-foot">${esc(kpi.unit)}</div></article><article class="metric-card"><span class="metric-name">درصد تحقق</span><div class="metric-value">${percent==null?'—':`${num(percent)}٪`}</div><div class="metric-foot">هدف ${num(kpi.target)} ${esc(kpi.unit)}</div></article></div><section class="chart-panel" style="margin-bottom:16px"><div class="panel-header"><div><h3 class="panel-title">روند تاریخی</h3><p class="panel-subtitle">مقادیر ثبت‌شده در دوره‌ی شاخص</p></div>${statusTag(kpi.status)}</div><div class="chart-canvas">${lineChart(history,kpi.target,kpi.direction,kpi.unit)}</div></section><section class="panel" style="margin-bottom:15px"><div class="panel-header"><div><h3 class="panel-title">مشخصات شاخص</h3><p class="panel-subtitle">${esc(kpi.category)} · ${date(kpi.start)} تا ${date(kpi.due)}</p></div></div><p class="muted text-small">${esc(kpi.description || 'توضیحی برای این شاخص ثبت نشده است.')}</p><div class="text-small" style="display:flex;gap:15px;flex-wrap:wrap"><span>نوع: ${kpi.direction==='down'?'کاهشی':'افزایشی'}</span><span>آستانه هشدار: ${num(kpi.warn)}٪</span><span>وزن: ${kpi.weight==null?'۱ (پیش‌فرض)':num(kpi.weight)}</span><span>تعداد ثبت: ${num(history.length,0)}</span></div>${kpi.formula?`<p class="text-small muted" style="direction:ltr;text-align:left;margin-top:12px">${esc(kpi.formula)}</p>`:''}${kpi.formula_error?`<p class="form-error">${esc(kpi.formula_error)}</p>`:''}</section>${canSubmit?`<section class="panel"><div class="panel-header"><div><h3 class="panel-title">ثبت مقدار جدید</h3><p class="panel-subtitle">ثبت مجدد در همان تاریخ، مقدار همان روز را اصلاح می‌کند.</p></div></div><form data-form="measurement" data-id="${kpi.id}" class="form-grid">${field('date','تاریخ ثبت','date',today())}${field('value','مقدار واقعی','number','') }<div class="wide"><p class="form-error" data-error></p><button class="btn btn-primary">ثبت مقدار</button></div></form></section>`:''}<div class="dialog-actions">${canEdit?`<button class="btn" data-action="edit" data-resource="kpis" data-id="${kpi.id}">${icon('edit',14)} ویرایش شاخص</button><button class="btn btn-danger" data-action="delete" data-resource="kpis" data-id="${kpi.id}">${icon('trash',14)} حذف شاخص</button>`:''}<button class="btn" data-action="close-dialog">بستن</button></div>`;
  openDialog(kpi.title,`${kpi.category} · ${statusTag(kpi.status).replace(/<[^>]+>/g,'')}`,content,true);
}

function openNotifications() {
  const alerts = insightItems(state.data);
  const recentFeedback = state.data.feedback.filter(f=>f.to_user_id===state.data.me.id).slice(0,4);
  const content = `${alerts.length?`<div class="insight-list">${alerts.map(item=>`<div class="insight-row"><i class="insight-icon">${icon(item.type==='bad'?'alert':item.type==='ok'?'check':'spark',15)}</i><div><strong>${esc(item.title)}</strong><p>${esc(item.detail)}</p></div></div>`).join('')}</div>`:empty('اعلانی وجود ندارد')} ${recentFeedback.length?`<h3 class="panel-title" style="margin:20px 0 12px">بازخوردهای دریافتی</h3><div class="activity-list">${recentFeedback.map(f=>`<div class="activity-item"><i class="activity-dot"></i><p><strong>${esc(f.from_name)}</strong> · ${esc(f.body)}<br><small>${new Date(f.created_at).toLocaleDateString('fa-IR')}</small></p></div>`).join('')}</div>`:''}`;
  openDialog('اعلان‌ها و هشدارها','موارد زیر از شاخص‌ها، موعدها و پیام‌های ثبت‌شده استخراج شده‌اند.',content);
}

function openSearch() {
  const pages = isEmployee() ? [['workspace','خانه'],['my-kpis','شاخص‌های من'],['my-tasks','وظایف من'],['my-history','سوابق عملکرد'],['feedback','بازخورد مدیر'],['account','حساب کاربری']] : [['overview','نمای کلی'],['kpis','شاخص‌های کلیدی'],['analytics','تحلیل و گزارش'],['tasks','وظایف'],['goals','اهداف و پروژه‌ها'],['team','تیم و عملکرد'],...(isOwner()?[['hierarchy','ساختار سازمانی']]:[]),['settings','تنظیمات']];
  const options = [...pages.map(([page,label])=>({type:'page',value:page,label})),...state.data.kpis.map(k=>({type:'kpi',value:k.id,label:k.title}))];
  openDialog('جست‌وجوی سریع','نام صفحه یا شاخص را وارد کنید.',`<input class="input" id="quick-search" placeholder="جست‌وجو..." autocomplete="off"><div id="quick-results" class="activity-list" style="margin-top:14px"></div>`);
  const input = dialog.querySelector('#quick-search'), results=dialog.querySelector('#quick-results');
  const update = () => {
    const matches=options.filter(item=>item.label.toLocaleLowerCase().includes(input.value.toLocaleLowerCase())).slice(0,10);
    results.innerHTML=matches.length?matches.map(item=>`<button class="insight-row" style="width:100%;text-align:right" data-action="${item.type==='page'?'go-page':'detail-kpi'}" ${item.type==='page'?`data-page="${item.value}"`:`data-id="${item.value}"`}>${icon(item.type==='page'?'book':'kpi',15)}<strong>${esc(item.label)}</strong></button>`).join(''):empty('نتیجه‌ای پیدا نشد');
  };
  input.addEventListener('input',update); update(); input.focus();
}

function exportCsv() {
  const rows = [['KPI','Category','Owner','Date','Actual','Target','Unit','Attainment','Status','Weight','Formula']];
  for (const kpi of state.data.kpis) {
    const owner=state.data.users.find(u=>u.id===kpi.owner_id)?.name||'';
    if (kpi.history?.length) for (const item of kpi.history) rows.push([kpi.title,kpi.category,owner,item.date,item.value,kpi.target,kpi.unit,attainment(kpi,item.value) ?? '',kpi.status,kpi.weight??1,kpi.formula||'']);
    else rows.push([kpi.title,kpi.category,owner,'',kpi.actual ?? '',kpi.target,kpi.unit,attainment(kpi,kpi.actual) ?? '',kpi.status,kpi.weight??1,kpi.formula||'']);
  }
  const csv = '\ufeff' + rows.map(row=>row.map(value=>`"${String(value??'').replace(/"/g,'""')}"`).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a'); link.href=url; link.download=`kpi-report-${today()}.csv`; link.click(); URL.revokeObjectURL(url);
  toast('گزارش CSV آماده شد.');
}

async function deleteItem(resource,id) {
  const item=state.data[resource]?.find(row=>row.id===Number(id));
  if (!item) return;
  if (!confirm(`«${item.title || item.name}» حذف شود؟ این عملیات قابل بازگشت نیست.`)) return;
  try {
    await api(`${resource}/${id}`,'DELETE'); closeDialog(); toast('مورد با موفقیت حذف شد.'); await refresh(false);
  } catch(error) { toast(error.message,true); }
}

async function deleteUnit(id) {
  const unit = (state.hierarchy?.units || state.data.orgUnits || []).find(item => item.id === Number(id));
  if (!unit) return;
  if (!confirm(`واحد «${unit.name}» حذف شود؟ فقط واحد خالی و بدون زیرواحد قابل حذف است.`)) return;
  try {
    await api(`org-units/${id}`,'DELETE'); closeDialog(); toast('واحد سازمانی حذف شد.'); await refresh(false);
  } catch(error) { toast(error.message,true); }
}

async function submitForm(form) {
  const formType=form.dataset.form;
  const fd=new FormData(form);
  const data=Object.fromEntries(fd.entries());
  const errorEl=form.querySelector('[data-error]');
  const fail=message=>{if(errorEl) errorEl.textContent=message; else toast(message,true);};
  if(errorEl) errorEl.textContent='';
  try {
    if(formType==='auth') {
      const mode=state.authMode;
      await api(mode==='register'?'register':'login','POST',data);
      await refresh(false);
      toast(mode==='register'?'فضای کاری با نقش مالک ایجاد شد.':'با موفقیت وارد شدید.');
      return;
    }
    if(formType.startsWith('resource-')) {
      const resource=form.dataset.resource, id=form.dataset.id;
      for(const key of ['owner_id','goal_id','kpi_id','project_id']) if(data[key]==='') data[key]=null; else if(data[key]!=null) data[key]=Number(data[key]);
      for(const key of ['target','warn']) if(data[key]!==undefined) data[key]=Number(data[key]);
      if(data.weight==='') data.weight=null; else if(data.weight!==undefined) data.weight=Number(data.weight);
      await api(`${resource}${id?`/${id}`:''}`,id?'PUT':'POST',data);
      closeDialog(); toast(id?'تغییرات ذخیره شد.':'مورد جدید ایجاد شد.'); await refresh(false); return;
    }
    if(formType==='create-user') {
      data.role=data.role || form.querySelector('[name="role"]')?.value || 'employee';
      data.manager_id=data.manager_id ? Number(data.manager_id) : state.data.me.id;
      data.org_unit_id=data.org_unit_id ? Number(data.org_unit_id) : null;
      await api('users','POST',data); closeDialog(); toast('حساب کاربری ایجاد شد.'); await refresh(false); return;
    }
    if(formType==='org-unit') {
      data.parent_id=data.parent_id ? Number(data.parent_id) : null;
      data.lead_user_id=data.lead_user_id ? Number(data.lead_user_id) : null;
      const id=form.dataset.id;
      await api(`org-units${id?`/${id}`:''}`,id?'PUT':'POST',data);
      closeDialog(); toast(id?'واحد سازمانی به‌روزرسانی شد.':'واحد سازمانی ایجاد شد.'); await refresh(false); return;
    }
    if(formType==='hierarchy') {
      data.manager_id=Number(data.manager_id);
      data.org_unit_id=data.org_unit_id ? Number(data.org_unit_id) : null;
      data.reassign_reports=form.querySelector('[name="reassign_reports"]')?.checked || false;
      await api(`hierarchy/${form.dataset.id}`,'PUT',data); closeDialog(); toast('ساختار گزارش‌دهی به‌روزرسانی شد.'); await refresh(false); return;
    }
    if(formType==='feedback') {
      data.to_user_id=Number(data.to_user_id); data.kpi_id=data.kpi_id?Number(data.kpi_id):null;
      await api('feedback','POST',data); closeDialog(); toast('بازخورد برای کارمند ثبت شد.'); await refresh(false); return;
    }
    if(formType==='measurement') {
      data.value=Number(data.value);
      await api(`kpis/${form.dataset.id}/measurements`,'POST',data); toast('مقدار شاخص ثبت شد.'); await refresh(false); openKpiDetail(Number(form.dataset.id)); return;
    }
    if(formType==='org') {
      await api('org','PUT',data); toast('نام کسب‌وکار به‌روزرسانی شد.'); await refresh(false); return;
    }
    if(formType==='password') {
      await api('password','POST',data); form.reset(); toast('رمز عبور تغییر کرد.'); return;
    }
  } catch(error) { fail(error.message); }
}

root.addEventListener('pointerover', event => {
  const trigger = event.target.closest?.('[data-series-id]');
  if (!trigger) return;
  const related = event.relatedTarget?.closest?.('[data-series-id]');
  if (related === trigger) return;
  activateChartSeries(trigger);
});
root.addEventListener('pointerout', event => {
  const trigger = event.target.closest?.('[data-series-id]');
  if (!trigger) return;
  const chart = trigger.closest('[data-chart-interactive]');
  if (!chart) return;
  const related = event.relatedTarget?.closest?.('[data-series-id]');
  if (related && related.closest('[data-chart-interactive]') === chart) activateChartSeries(related);
  else resetChartSeries(chart);
});
root.addEventListener('focusin', event => {
  const trigger = event.target.closest?.('[data-series-id]');
  if (trigger) activateChartSeries(trigger);
});
root.addEventListener('focusout', event => {
  const trigger = event.target.closest?.('[data-series-id]');
  if (!trigger) return;
  const chart = trigger.closest('[data-chart-interactive]');
  if (!chart) return;
  const related = event.relatedTarget?.closest?.('[data-series-id]');
  if (related && related.closest('[data-chart-interactive]') === chart) activateChartSeries(related);
  else resetChartSeries(chart);
});

root.addEventListener('click', async event => {
  const button=event.target.closest('button');
  if(!button) return;
  const action=button.dataset.action, page=button.dataset.page;
  if(page) { state.page=page; state.kpiSearch=''; if(page==='hierarchy' && isOwner()) state.hierarchy=await api('hierarchy').catch(()=>null); draw(); return; }
  if(!action) return;
  if(action==='auth-mode') { state.authMode=button.dataset.value; draw(); return; }
  if(action==='go-page') { state.page=button.dataset.page; closeDialog(); draw(); return; }
  if(action==='close-dialog') { closeDialog(); return; }
  if(action==='logout') {
    try { await api('logout','POST',{}); } catch {}
    state.data=null; state.page='overview'; state.authMode='login'; draw(); return;
  }
  if(action==='refresh') { button.disabled=true; await refresh(); button.disabled=false; toast('اطلاعات به‌روزرسانی شد.'); return; }
  if(action==='notifications') { openNotifications(); return; }
  if(action==='search') { openSearch(); return; }
  if(action==='export') { exportCsv(); return; }
  if(action==='period') { state.period=button.dataset.value; draw(); return; }
  if(action==='calendar-month') { const value=Number(button.dataset.value); state.calendarOffset=value===0?0:state.calendarOffset+value; state.calendarSelectedDate=null; draw(); return; }
  if(action==='calendar-day') { state.calendarSelectedDate=button.dataset.date; draw(); return; }
  if(action==='toggle-series') {
    const id=Number(button.dataset.id); state.hiddenSeries=state.hiddenSeries.includes(id)?state.hiddenSeries.filter(x=>x!==id):[...state.hiddenSeries,id]; draw(); return;
  }
  if(action==='detail-kpi' || action==='submit-kpi') { openKpiDetail(button.dataset.id); if(action==='submit-kpi') setTimeout(()=>dialog.querySelector('[name="value"]')?.focus(),50); return; }
  if(action==='create') { openResourceForm(button.dataset.resource); return; }
  if(action==='edit') { openResourceForm(button.dataset.resource,button.dataset.id); return; }
  if(action==='delete') { deleteItem(button.dataset.resource,button.dataset.id); return; }
  if(action==='create-user') { openUserForm(button.dataset.role || 'employee', button.dataset.unitId || null); return; }
  if(action==='add-unit') { openUnitForm(button.dataset.type || 'department', null, button.dataset.parentId || null); return; }
  if(action==='edit-unit') { openUnitForm('department',button.dataset.id); return; }
  if(action==='open-department') { openDepartmentDialog(button.dataset.id, button.dataset.focusUnit || null); return; }
  if(action==='edit-hierarchy') { openHierarchyForm(button.dataset.id); return; }
  if(action==='feedback') { openFeedbackForm(Number(button.dataset.id)); return; }
  if(action==='my-work') { state.page='my-kpis'; draw(); return; }
});

dialog.addEventListener('click', event => {
  if(event.target===dialog) closeDialog();
  const button=event.target.closest('button[data-action]');
  if(!button) return;
  if(button.dataset.action==='detail-kpi') openKpiDetail(button.dataset.id);
  if(button.dataset.action==='add-unit') openUnitForm(button.dataset.type || 'workgroup', null, button.dataset.parentId || null);
  if(button.dataset.action==='edit-unit') openUnitForm('department', button.dataset.id);
  if(button.dataset.action==='create-user') openUserForm(button.dataset.role || 'employee', button.dataset.unitId || null);
  if(button.dataset.action==='edit-hierarchy') openHierarchyForm(button.dataset.id);
  if(button.dataset.action==='go-page') { state.page=button.dataset.page; closeDialog(); draw(); }
  if(button.dataset.action==='edit') { const {resource,id}=button.dataset; closeDialog(); openResourceForm(resource,id); }
  if(button.dataset.action==='delete') deleteItem(button.dataset.resource,button.dataset.id);
  if(button.dataset.action==='delete-unit') deleteUnit(button.dataset.id);
  if(button.dataset.action==='close-dialog') closeDialog();
});

document.addEventListener('submit', event => {
  const form=event.target.closest('form[data-form]');
  if(!form) return;
  event.preventDefault(); submitForm(form);
});

root.addEventListener('change', async event => {
  const taskId=event.target.dataset.task;
  if(taskId) {
    try { await api(`tasks/${taskId}`,'PATCH',{status:event.target.value}); toast('وضعیت وظیفه ذخیره شد.'); await refresh(false); }
    catch(error) { toast(error.message,true); await refresh(false); }
    return;
  }
  const filter=event.target.dataset.filter;
  if(filter==='kpi-status') state.kpiStatus=event.target.value;
  if(filter==='kpi-category') state.kpiCategory=event.target.value;
  if(filter) draw();
});

root.addEventListener('input', event => {
  if(event.target.dataset.filter==='org-search') {
    const cursor=event.target.selectionStart;
    state.orgSearch=event.target.value;
    draw();
    const next=root.querySelector('[data-filter="org-search"]');
    if(next) { next.focus(); next.setSelectionRange(cursor,cursor); }
    return;
  }
  if(event.target.dataset.filter==='kpi-search') {
    const cursor=event.target.selectionStart;
    state.kpiSearch=event.target.value;
    draw();
    const next=root.querySelector('[data-filter="kpi-search"]');
    if(next) { next.focus(); next.setSelectionRange(cursor,cursor); }
  }
});

document.addEventListener('keydown', event => {
  if((event.ctrlKey||event.metaKey) && event.key.toLowerCase()==='k' && state.data) {
    event.preventDefault(); openSearch();
  }
  if(event.key==='Escape' && dialog.open) closeDialog();
});

(async function bootstrap() {
  await refresh(false);
  draw();
})();
