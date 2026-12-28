const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const create = require('../server');

const listen = server => new Promise(resolve => server.listen(0, () => resolve(`http://localhost:${server.address().port}/api/`)));

test('owner controls hierarchy; managers are scoped; employees stay personal', async t => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kpi-rbac-')), 'app.db');
  let server = create(file), base = await listen(server);
  t.after(() => { server.closeAllConnections(); server.close(); });
  const request = async (cookie, method, url, body) => {
    const response = await fetch(base + url, {
      method,
      headers: { ...(cookie ? { cookie } : {}), ...(method === 'GET' ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: response.status, cookie: response.headers.get('set-cookie')?.split(';')[0] || cookie, data: await response.json() };
  };
  const register = await request('', 'POST', 'register', { org: 'Northstar', name: 'Owner', email: 'owner@northstar.test', password: 'securepass1' });
  assert.equal(register.status, 200);
  const ownerCookie = register.cookie;
  const department = await request(ownerCookie, 'POST', 'org-units', { type: 'department', name: 'عملیات', code: 'OPS' });
  const manager = await request(ownerCookie, 'POST', 'users', { name: 'Manager', email: 'manager@northstar.test', password: 'securepass1', role: 'manager', org_unit_id: department.data.id });
  assert.equal(manager.status, 200);
  const managerId = manager.data.id;
  const managerCookie = (await request('', 'POST', 'login', { email: 'manager@northstar.test', password: 'securepass1' })).cookie;
  const employee = await request(managerCookie, 'POST', 'users', { name: 'Employee', email: 'employee@northstar.test', password: 'securepass1', org_unit_id: department.data.id });
  assert.equal(employee.status, 200, JSON.stringify(employee.data));
  const employeeId = employee.data.id;
  const employeeCookie = (await request('', 'POST', 'login', { email: 'employee@northstar.test', password: 'securepass1' })).cookie;

  const ownerState = (await request(ownerCookie, 'GET', 'state')).data;
  assert.equal(ownerState.me.role, 'owner');
  assert.deepEqual(ownerState.users.map(x => x.role), ['owner', 'manager', 'employee']);
  assert.equal((await request(managerCookie, 'GET', 'hierarchy')).status, 403);
  assert.equal((await request(managerCookie, 'PUT', 'org', { name: 'Changed' })).status, 403);
  assert.equal((await request(managerCookie, 'PUT', `hierarchy/${employeeId}`, { role: 'manager', manager_id: managerId })).status, 403);

  const scopedKpi = { title: 'Team response', category: 'Support', unit: 'hours', target: 4, direction: 'down', warn: 80, start: '2026-01-01', due: '2027-12-31', owner_id: employeeId };
  const createdKpi = await request(managerCookie, 'POST', 'kpis', scopedKpi);
  assert.equal(createdKpi.status, 200);
  const outsideKpi = await request(managerCookie, 'POST', 'kpis', { ...scopedKpi, title: 'Out of scope', owner_id: (await request(ownerCookie, 'POST', 'users', { name: 'Other', email: 'other@northstar.test', password: 'securepass1' })).data.id });
  assert.equal(outsideKpi.status, 403);
  assert.equal((await request(managerCookie, 'POST', 'users', { name: 'Forbidden manager', email: 'forbidden@northstar.test', password: 'securepass1', role: 'manager' })).status, 403);
  const managerState = (await request(managerCookie, 'GET', 'state')).data;
  assert.equal(managerState.users.length, 2);
  assert.ok(managerState.users.some(x => x.id === employeeId));

  const employeeState = (await request(employeeCookie, 'GET', 'state')).data;
  assert.equal(employeeState.me.role, 'employee');
  assert.deepEqual(employeeState.users.map(x => x.id), [employeeId]);
  assert.equal((await request(employeeCookie, 'POST', 'kpis', scopedKpi)).status, 403);
  assert.equal((await request(employeeCookie, 'POST', `kpis/${createdKpi.data.id}/measurements`, { date: '2026-06-01', value: 3.5 })).status, 200);
  const feedback = await request(managerCookie, 'POST', 'feedback', { to_user_id: employeeId, kpi_id: createdKpi.data.id, body: 'لطفاً روند پاسخ‌گویی را با هدف مقایسه کن.' });
  assert.equal(feedback.status, 200);
  assert.equal((await request(employeeCookie, 'GET', 'state')).data.feedback[0].body, 'لطفاً روند پاسخ‌گویی را با هدف مقایسه کن.');
  assert.equal((await request(employeeCookie, 'POST', 'feedback', { to_user_id: employeeId, body: 'نامعتبر' })).status, 403);

  const hierarchy = await request(ownerCookie, 'GET', 'hierarchy');
  assert.equal(hierarchy.status, 200);
  const change = await request(ownerCookie, 'PUT', `hierarchy/${employeeId}`, { role: 'employee', manager_id: managerId });
  assert.equal(change.status, 200);
  const updated = (await request(ownerCookie, 'GET', 'hierarchy')).data;
  assert.equal(updated.users.find(x => x.id === employeeId).manager_id, managerId);
  assert.ok(Array.isArray(updated.units));
  assert.equal((await request(ownerCookie, 'DELETE', `users/${managerId}`)).status, 200);
});
