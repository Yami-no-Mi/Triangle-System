const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const create = require('../server');

test('serves the rebuilt modular frontend and removes the old presentation entry points', async t => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kpi-frontend-')), 'app.db');
  const server = create(file);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const paths = ['/', '/css/tokens.css', '/css/base.css', '/css/components.css', '/css/layout.css', '/css/responsive.css', '/js/app.js', '/js/api.js', '/js/management.js', '/js/employee.js', '/js/charts.js', '/js/selectors.js', '/js/ui.js', '/assets/brand-logo.png', '/assets/favicon.png', '/assets/login-background.webp', '/assets/dashboard-header.webp'];
  for (const pathname of paths) {
    const response = await fetch(base + pathname);
    assert.equal(response.status, 200, pathname);
  }
  const html = await (await fetch(base + '/')).text();
  const componentCss = await (await fetch(base + '/css/components.css')).text();
  const responsiveCss = await (await fetch(base + '/css/responsive.css')).text();
  assert.match(componentCss, /url\(\"\/assets\/login-background\.webp\"\)/);
  assert.match(componentCss, /center center \/ cover no-repeat/);
  assert.match(responsiveCss, /\.auth-shell::before, \.auth-intro \{ display: none; \}/);
  assert.match(html, /<script type="module" src="\/js\/app\.js"><\/script>/);
  for (const legacy of ['/next.html', '/styles.css', '/app.js', '/views.js', '/ui.js', '/charts.js']) {
    assert.equal((await fetch(base + legacy)).status, 404, legacy);
  }
});
