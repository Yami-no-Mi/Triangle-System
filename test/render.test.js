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
  assert.match(ownerHtml, /org-tree/);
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
