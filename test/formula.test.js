const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const create = require('../server');

const KPI = (title, owner_id, extra = {}) => ({
  title, category: 'Operations', unit: 'score', target: 5, direction: 'up', warn: 80,
  start: '2026-01-01', due: '2027-12-31', owner_id, ...extra
});

test('composite KPI formulas are evaluated from in-scope source KPIs and weights affect averages', async t => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kpi-formula-')), 'app.db');
  const server = create(file);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}/api/`;
  const request = async (cookie, method, url, body) => {
    const response = await fetch(base + url, {
      method,
      headers: { ...(cookie ? { cookie } : {}), ...(method === 'GET' ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: response.status, cookie: response.headers.get('set-cookie')?.split(';')[0] || cookie, data: await response.json() };
  };
  const owner = await request('', 'POST', 'register', { org: 'Formula Co', name: 'Owner', email: 'owner@formula.test', password: 'securepass1' });
  const department = await request(owner.cookie, 'POST', 'org-units', { type: 'department', name: 'عملیات', code: 'OPS' });
  const manager = await request(owner.cookie, 'POST', 'users', { name: 'Manager', email: 'manager@formula.test', password: 'securepass1', role: 'manager', org_unit_id: department.data.id });
  assert.equal(manager.status, 200);
  const managerCookie = (await request('', 'POST', 'login', { email: 'manager@formula.test', password: 'securepass1' })).cookie;
  const employee = await request(managerCookie, 'POST', 'users', { name: 'Employee', email: 'employee@formula.test', password: 'securepass1', org_unit_id: department.data.id });
  const employeeCookie = (await request('', 'POST', 'login', { email: 'employee@formula.test', password: 'securepass1' })).cookie;

  const source = await request(managerCookie, 'POST', 'kpis', KPI('Source KPI', employee.data.id, { weight: 2 }));
  assert.equal(source.status, 200, JSON.stringify(source.data));
  await request(employeeCookie, 'POST', `kpis/${source.data.id}/measurements`, { date: '2026-12-27', value: 2.5 });
  const composite = await request(managerCookie, 'POST', 'kpis', KPI('Composite KPI', employee.data.id, { weight: 3, formula: `KPI_${source.data.id} * 2` }));
  assert.equal(composite.status, 200, JSON.stringify(composite.data));

  const employeeState = (await request(employeeCookie, 'GET', 'state')).data;
  const calculated = employeeState.kpis.find(k => k.id === composite.data.id);
  assert.equal(calculated.actual, 5);
  assert.equal(calculated.attainment, 100);
  assert.equal(calculated.weight, 3);
  assert.equal(employeeState.kpis.find(k => k.id === source.data.id).attainment, 50);
  const { averageAttainment } = await import('../public/js/selectors.js');
  assert.equal(averageAttainment(employeeState.kpis), 80);

  const ownerId = (await request(owner.cookie, 'GET', 'state')).data.me.id;
  const ownerKpi = await request(owner.cookie, 'POST', 'kpis', KPI('Private source', ownerId));
  assert.equal(ownerKpi.status, 200);
  const blocked = await request(managerCookie, 'POST', 'kpis', KPI('Out of scope formula', employee.data.id, { formula: `KPI_${ownerKpi.data.id}` }));
  assert.equal(blocked.status, 403);
  const invalidFormula = await request(managerCookie, 'POST', 'kpis', KPI('Invalid formula', employee.data.id, { formula: 'KPI_ + 2' }));
  assert.equal(invalidFormula.status, 400);

  const cycle = await request(managerCookie, 'PUT', `kpis/${composite.data.id}`, KPI('Composite KPI', employee.data.id, { weight: 3, formula: `KPI_${composite.data.id}` }));
  assert.equal(cycle.status, 200);
  const withCycle = (await request(employeeCookie, 'GET', 'state')).data.kpis.find(k => k.id === composite.data.id);
  assert.equal(withCycle.status, 'nodata');
  assert.ok(withCycle.formula_error);
});
