const test = require('node:test');
const assert = require('node:assert/strict');

test('management and employee shells render as distinct, data-driven experiences', async () => {
  const { renderManagement } = await import('../public/js/management.js');
  const { renderEmployee } = await import('../public/js/employee.js');
  const common = { users: [], goals: [], kpis: [], tasks: [], projects: [], activity: [], feedback: [], org: 'Northstar' };
  const owner = { ...common, me: { id: 1, name: 'Owner', email: 'owner@example.test', role: 'owner', owner: true } };
  const ownerHtml = renderManagement(owner, { page: 'hierarchy', period: '365', hiddenSeries: [], isOwner: true, isAdmin: true });
  assert.match(ownerHtml, /management-shell/);
  assert.match(ownerHtml, /ساختار سازمانی/);
  assert.match(ownerHtml, /org-chart-tree/);
  assert.match(ownerHtml, /org-company-node/);
  assert.match(ownerHtml, /REDTRIANGLE/);
  assert.match(ownerHtml, /data-action="add-unit"/);
  assert.match(ownerHtml, /hierarchy/);
  assert.match(ownerHtml, /aria-label=\"ساختار سازمانی\"/);

  const employee = { ...common, me: { id: 2, name: 'Employee', email: 'employee@example.test', role: 'employee', owner: false } };
  const employeeHtml = renderEmployee(employee, { page: 'workspace', period: '365', hiddenSeries: [], isOwner: false, isAdmin: false });
  assert.match(employeeHtml, /employee-shell/);
  assert.match(employeeHtml, /employee-topbar/);
  assert.match(employeeHtml, /شاخص‌های من/);
  assert.match(employeeHtml, /aria-label=\"خانه\"/);
  assert.doesNotMatch(employeeHtml, /management-shell|ساختار سازمانی/);
});


test('management overview includes a Jalali calendar populated from task and KPI due dates', async () => {
  const { renderManagement } = await import('../public/js/management.js');
  const today = new Date().toLocaleDateString('en-CA');
  const state = {
    me: { id: 1, name: 'Owner', email: 'owner@example.test', role: 'owner', owner: true },
    org: 'Northstar', users: [{ id: 1, name: 'Owner', role: 'owner' }], goals: [], projects: [], activity: [], feedback: [],
    kpis: [{ id: 7, title: 'نرخ حفظ مشتری', due: today, status: 'warn', target: 100, actual: 80, history: [] }],
    tasks: [{ id: 9, title: 'بازبینی گزارش ماهانه', due: today, status: 'todo', priority: 'high', owner_id: 1 }]
  };
  const html = renderManagement(state, { page: 'overview', period: '365', hiddenSeries: [], isOwner: true, isAdmin: true, calendarOffset: 0 });
  assert.match(html, /تقویم موعدها/);
  assert.match(html, /بازبینی گزارش ماهانه/);
  assert.match(html, /نرخ حفظ مشتری/);
  assert.match(html, /data-action="calendar-month"/);
  assert.match(html, /assets\/brand-logo\.webp/);
});

test('signal charts use smooth marker-free curves and expose series descriptions for hover focus', async () => {
  const { trendChart, lineChart } = await import('../public/js/charts.js');
  const kpis = [
    { id: 11, title: 'نرخ تبدیل', category: 'بازاریابی', description: 'سهم بازدیدکنندگانی که خرید می‌کنند.', target: 5, actual: 4.2, direction: 'up', history: [
      { date: '2026-01-01', value: 3.1 }, { date: '2026-02-01', value: 3.8 }, { date: '2026-03-01', value: 4.2 }
    ] }
  ];
  const markup = trendChart(kpis, 'all', []);
  assert.match(markup, / C /);
  assert.match(markup, /data-series-id="11"/);
  assert.match(markup, /data-series-description="[^"]*سهم بازدیدکنندگانی/);
  assert.doesNotMatch(markup, /<circle/);
  const single = lineChart(kpis[0].history, 5, 'up', '٪');
  assert.match(single, / C /);
  assert.doesNotMatch(single, /<circle/);
});

test('management analytics page includes executive report metrics, status, performance and data coverage', async () => {
  const { renderManagement } = await import('../public/js/management.js');
  const owner = {
    me: { id: 1, name: 'Owner', email: 'owner@example.test', role: 'owner', owner: true },
    org: 'Northstar', users: [{ id: 1, name: 'Owner', role: 'owner' }, { id: 2, name: 'Member', role: 'employee' }], goals: [], projects: [], activity: [], feedback: [],
    kpis: [
      { id: 1, title: 'نرخ تبدیل', category: 'بازاریابی', description: 'تبدیل بازدید به خرید', target: 5, actual: 4, direction: 'up', attainment: 80, status: 'warn', history: [{ date: '2026-01-01', value: 3 }, { date: '2026-02-01', value: 4 }] },
      { id: 2, title: 'زمان پاسخ', category: 'پشتیبانی', target: 4, actual: 3, direction: 'down', attainment: 100, status: 'ok', history: [{ date: '2026-01-01', value: 5 }, { date: '2026-02-01', value: 3 }] }
    ],
    tasks: []
  };
  const html = renderManagement(owner, { page: 'analytics', period: 'all', hiddenSeries: [], isOwner: true, isAdmin: true });
  assert.match(html, /report-metric-grid/);
  assert.match(html, /توزیع وضعیت شاخص‌ها/);
  assert.match(html, /برترین‌ها و نیازمند بهبود/);
  assert.match(html, /پوشش اطلاعات شاخص‌ها/);
  assert.match(html, /data-chart-interactive/);
  assert.match(html, /data-chart-info/);
});

test('organizational overview is compact and interactive while department details remain available on demand', async () => {
  const { renderManagement, renderDepartmentDetail } = await import('../public/js/management.js');
  const owner = { id: 1, name: 'Owner', email: 'owner@redtriangle.local', role: 'owner', owner: true };
  const manager = { id: 2, name: 'مدیر طراحی', email: 'design@redtriangle.local', role: 'manager', job_title: 'مدیر دپارتمان', org_unit_id: 10, manager_id: 1 };
  const member = { id: 3, name: 'گرافیست ارشد', email: 'designer@redtriangle.local', role: 'employee', job_title: 'طراح برند', org_unit_id: 11, manager_id: 2 };
  const units = [
    { id: 10, type: 'department', name: 'طراحی و هویت برند', code: 'DES', description: 'طراحی هویت، گرافیک و تجربه بصری.', color: '#B68BF1', status: 'active', lead_user_id: 2, sort_order: 1, parent_id: null },
    { id: 11, type: 'workgroup', name: 'طراحی گرافیک', code: 'GFX', description: 'طراحی کمپین و اقلام بصری.', color: '#54D6DF', status: 'active', lead_user_id: 2, sort_order: 1, parent_id: 10 },
    { id: 12, type: 'squad', name: 'طراحی شبکه‌های اجتماعی', code: 'SOC', description: 'قالب و محتوای شبکه‌های اجتماعی.', color: '#7B9FEF', status: 'active', lead_user_id: 2, sort_order: 1, parent_id: 11 }
  ];
  const state = {
    me: owner, org: 'RedTriangle', orgUnits: units, users: [owner, manager, member], goals: [], projects: [], activity: [], feedback: [], kpis: [], tasks: []
  };
  const html = renderManagement(state, { page: 'hierarchy', period: '365', hiddenSeries: [], isOwner: true, isAdmin: true, hierarchy: { units, users: state.users } });
  assert.match(html, /org-network-map/);
  assert.match(html, /org-network-department-hit/);
  assert.match(html, /org-network-group-hit/);
  assert.match(html, /org-network-squad/);
  assert.match(html, /org-root-gradient/);
  assert.match(html, /org-root-desktop/);
  assert.match(html, /org-root-tablet/);
  assert.match(html, /org-root-mobile/);
  assert.doesNotMatch(html, /class="org-unit-card org-unit-department/);
  assert.match(html, /data-action="open-department" data-id="10"/);

  const detail = renderDepartmentDetail(state, { units, users: state.users }, 10);
  assert.match(detail, /org-detail-hero/);
  assert.match(detail, /org-unit-card org-unit-department/);
  assert.match(detail, /طراحی گرافیک/);
  assert.match(detail, /طراحی شبکه‌های اجتماعی/);
  assert.match(detail, /data-action="add-unit" data-type="workgroup" data-parent-id="10"/);
  assert.match(detail, /data-org-unit-id="12"/);
});
