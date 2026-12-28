const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const create = require('../server');

const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}/api/`)));

test('owner can build, reparent and validate a department/workgroup/squad tree with consistent reporting lines', async t => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kpi-org-')), 'app.db');
  const server = create(file), base = await listen(server);
  t.after(() => { server.closeAllConnections(); server.close(); });
  const request = async (cookie, method, url, body) => {
    const response = await fetch(base + url, {
      method,
      headers: { ...(cookie ? { cookie } : {}), ...(method === 'GET' ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: response.status, cookie: response.headers.get('set-cookie')?.split(';')[0] || cookie, data: await response.json() };
  };
  const registered = await request('', 'POST', 'register', { org: 'RedTriangle', name: 'Owner', email: 'owner@redtriangle.test', password: 'securepass1' });
  const ownerCookie = registered.cookie;
  const department = await request(ownerCookie, 'POST', 'org-units', { type: 'department', name: 'مهندسی نرم‌افزار', code: 'ENG', description: 'توسعه محصولات دیجیتال', color: '#79A7F2' });
  assert.equal(department.status, 200);
  const departmentId = department.data.id;
  const secondDepartment = await request(ownerCookie, 'POST', 'org-units', { type: 'department', name: 'مالی و حسابداری', code: 'FIN' });
  assert.equal(secondDepartment.status, 200);
  let initialStructure = await request(ownerCookie, 'GET', 'hierarchy');
  assert.ok(initialStructure.data.units.find(unit => unit.id === secondDepartment.data.id).sort_order > initialStructure.data.units.find(unit => unit.id === departmentId).sort_order, 'new departments append after existing departments by default');
  const preHeadEmployee = await request(ownerCookie, 'POST', 'users', { name: 'Pending report line', email: 'pending@redtriangle.test', password: 'securepass1', role: 'employee', org_unit_id: secondDepartment.data.id });
  assert.equal(preHeadEmployee.status, 200);
  const manager = await request(ownerCookie, 'POST', 'users', { name: 'Manager', email: 'manager@redtriangle.test', password: 'securepass1', role: 'manager', org_unit_id: departmentId, job_title: 'مدیر مهندسی' });
  assert.equal(manager.status, 200);
  const secondManager = await request(ownerCookie, 'POST', 'users', { name: 'Finance Manager', email: 'finance@redtriangle.test', password: 'securepass1', role: 'manager', org_unit_id: secondDepartment.data.id, job_title: 'مدیر مالی' });
  assert.equal(secondManager.status, 200);
  assert.equal((await request(ownerCookie, 'POST', 'users', { name: 'No Department', email: 'no-dept@redtriangle.test', password: 'securepass1', role: 'manager' })).status, 400);

  const group = await request(ownerCookie, 'POST', 'org-units', { type: 'workgroup', parent_id: departmentId, name: 'توسعه فرانت‌اند' });
  assert.equal(group.status, 200);
  const secondGroup = await request(ownerCookie, 'POST', 'org-units', { type: 'workgroup', parent_id: departmentId, name: 'توسعه بک‌اند' });
  assert.equal(secondGroup.status, 200);
  initialStructure = await request(ownerCookie, 'GET', 'hierarchy');
  assert.ok(initialStructure.data.units.find(unit => unit.id === secondGroup.data.id).sort_order > initialStructure.data.units.find(unit => unit.id === group.data.id).sort_order, 'new groups append to their department instead of reordering existing nodes');
  const employee = await request(ownerCookie, 'POST', 'users', { name: 'Developer', email: 'developer@redtriangle.test', password: 'securepass1', role: 'employee', org_unit_id: group.data.id, manager_id: manager.data.id, job_title: 'توسعه‌دهنده فرانت‌اند' });
  assert.equal(employee.status, 200);
  const squad = await request(ownerCookie, 'POST', 'org-units', { type: 'squad', parent_id: group.data.id, name: 'دسترس‌پذیری' });
  assert.equal(squad.status, 200);
  const squadEmployee = await request(ownerCookie, 'POST', 'users', { name: 'Accessibility Engineer', email: 'a11y@redtriangle.test', password: 'securepass1', role: 'employee', org_unit_id: squad.data.id, manager_id: manager.data.id });
  assert.equal(squadEmployee.status, 200);

  let structure = await request(ownerCookie, 'GET', 'hierarchy');
  assert.equal(structure.status, 200);
  assert.equal(structure.data.units.length, 5);
  assert.equal(structure.data.users.find(user => user.id === employee.data.id).org_unit_id, group.data.id);
  assert.equal(structure.data.users.find(user => user.id === manager.data.id).department, 'مهندسی نرم‌افزار');
  assert.equal(structure.data.units.find(unit => unit.id === departmentId).lead_user_id, manager.data.id);
  assert.equal((await request(ownerCookie, 'GET', 'state')).data.users.find(user => user.id === preHeadEmployee.data.id).manager_id, secondManager.data.id, 'employees created before a department head should be adopted by the new head');
  assert.equal((await request(ownerCookie, 'PUT', `org-units/${secondDepartment.data.id}`, { type: 'department', name: 'مالی و حسابداری', lead_user_id: manager.data.id })).status, 400, 'a manager cannot lead a different department');
  assert.equal((await request(ownerCookie, 'PUT', `hierarchy/${employee.data.id}`, { role: 'manager', manager_id: registered.data.id, job_title: 'مدیر بدون دپارتمان' })).status, 400);

  const managerCookie = (await request('', 'POST', 'login', { email: 'manager@redtriangle.test', password: 'securepass1' })).cookie;
  assert.equal((await request(managerCookie, 'POST', 'org-units', { type: 'department', name: 'مالی' })).status, 403);
  assert.equal((await request(managerCookie, 'POST', 'users', { name: 'Cross Department', email: 'cross@redtriangle.test', password: 'securepass1', org_unit_id: secondDepartment.data.id })).status, 403);
  assert.equal((await request(ownerCookie, 'POST', 'org-units', { type: 'workgroup', parent_id: group.data.id, name: 'والد نامعتبر' })).status, 400);
  assert.equal((await request(ownerCookie, 'DELETE', `org-units/${group.data.id}`)).status, 400, 'non-empty unit cannot be deleted');

  const renamed = await request(ownerCookie, 'PUT', `org-units/${group.data.id}`, { type: 'workgroup', parent_id: secondDepartment.data.id, name: 'توسعه رابط کاربری', code: 'FE', description: 'توسعه رابط‌های وب' });
  assert.equal(renamed.status, 200);
  const updated = (await request(ownerCookie, 'GET', 'state')).data;
  assert.equal(updated.users.find(user => user.id === employee.data.id).team, 'توسعه رابط کاربری');
  assert.equal(updated.users.find(user => user.id === employee.data.id).department, 'مالی و حسابداری');
  assert.equal(updated.users.find(user => user.id === employee.data.id).manager_id, secondManager.data.id);
  assert.equal(updated.users.find(user => user.id === squadEmployee.data.id).team, 'توسعه رابط کاربری / دسترس‌پذیری');
  assert.equal(updated.users.find(user => user.id === squadEmployee.data.id).manager_id, secondManager.data.id);

  const movedSquadMember = await request(ownerCookie, 'PUT', `hierarchy/${squadEmployee.data.id}`, { role: 'employee', org_unit_id: group.data.id, manager_id: secondManager.data.id, job_title: 'مهندس دسترس‌پذیری' });
  assert.equal(movedSquadMember.status, 200);
  assert.equal((await request(ownerCookie, 'DELETE', `org-units/${squad.data.id}`)).status, 200);
});
