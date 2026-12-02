// Manager "Accounts" page + /api/staff: API rules (manager-only, school scoping, hashing, uniqueness, no manager creation,
// no self-touch, disable/enable, delete) + Playwright UI (AR + FR screenshots).
//   node scripts/staff-accounts-test.js            (local temp DB only; never touches real data)
//   STAFF_SHOT_DIR=/path node scripts/staff-accounts-test.js   (where screenshots go)
'use strict';
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const { clickNavItem } = require('./click-nav');

let pw;
try { pw = require('playwright-core'); } catch (e1) {
  try { pw = require('/tmp/pw/node_modules/playwright-core'); } catch (e2) {
    pw = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
  }
}
let fails = 0;
const t = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + x : '')); if (!ok) fails++; };

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oq-staff-'));
process.env.DATA_DIR = dir; process.env.DB_FILE = path.join(dir, 'otoqol.sqlite');
const store = require('../src/db');
const bcrypt = require('bcryptjs');

const seed = (extraUsers, extraMonitors) => ({
  settings: { school: 'مدرسة النور', phone: '0522000000' },
  users: [
    { id: 'u1', name: 'المدير', role: 'manager', username: 'admin-a', password: 'MgrPass1' },
    { id: 'u2', name: 'السكريتيرة', role: 'secretary', username: 'secretary-a', password: 'SecPass1' },
  ].concat(extraUsers || []),
  monitors: [
    { id: 'm1', name: 'Karim Monitor', phone: '0611111111', licenseNo: 'L1', username: 'karim', password: 'MonPass1' },
    { id: 'm2', name: 'Salma (sans accès)', phone: '0622222222', licenseNo: 'L2', username: '', password: '' },
    { id: 'm3', name: 'Youssef Lessons', phone: '0633333333', licenseNo: 'L3', username: 'youssef', password: 'MonPass3' },
    { id: 'm4', name: 'Hamid (sans accès)', phone: '0644444441', licenseNo: 'L4', username: '', password: '' },
  ].concat(extraMonitors || []),
  vehicles: [], candidates: [],
  sessions: [{ id: 's1', date: '2026-10-01', time: '10:00', duration: 1, type: 'conduite', monitorId: 'm3', vehicleId: '', notes: '', att: [] }],
  payments: [], expenses: [], notifs: [], requests: [], notes: [], log: [],
});
const A = store.createSchool({ code: 'alpha', name: 'Alpha', password: 'SchoolPw2026!' });
const Bs = store.createSchool({ code: 'beta', name: 'Beta', password: 'SchoolPw2026!' });
store.putData(A.id, 0, JSON.stringify(seed()), 'seed');
store.putData(Bs.id, 0, JSON.stringify({
  settings: { school: 'Beta' },
  users: [{ id: 'b1', name: 'Beta Manager', role: 'manager', username: 'admin-b', password: 'BetaPass1' },
          { id: 'b2', name: 'Beta Sec', role: 'secretary', username: 'sec-b', password: 'BetaSec1' }],
  monitors: [{ id: 'bm1', name: 'Beta Mon', username: 'mon-b', password: 'BetaMon1' }],
  vehicles: [], candidates: [], sessions: [], payments: [], expenses: [], notifs: [], requests: [], notes: [], log: [],
}), 'seed');
// realistic, separate schools for the UI screenshots (one per language, so the runs don't pollute each other)
const uiSeed = (L) => {
  const n = L === 'ar'
    ? { school: 'مدرسة النور لتعليم السياقة', mgr: 'محمد الإدريسي', sec: 'فاطمة بنعلي', m1: 'يوسف العلمي', m2: 'كريم الفاسي', m3: 'سناء المرابط' }
    : { school: 'Auto-école Atlas', mgr: 'Mohamed Idrissi', sec: 'Fatima Benali', m1: 'Youssef Alami', m2: 'Karim Fassi', m3: 'Sanae Mrabet' };
  return { settings: { school: n.school }, users: [
    { id: 'u1', name: n.mgr, role: 'manager', username: 'directeur-' + L, password: 'MgrPass1' },
    { id: 'u2', name: n.sec, role: 'secretary', username: 'secretaire-' + L, password: 'SecPass1', email: 'secretariat@example.ma' }],
  monitors: [
    { id: 'm1', name: n.m1, phone: '0661000001', licenseNo: 'P-1001', username: 'youssef.' + L, password: 'MonPass1' },
    { id: 'm2', name: n.m2, phone: '0661000002', licenseNo: 'P-1002', username: 'karim.' + L, password: 'MonPass2', active: false },
    { id: 'm3', name: n.m3, phone: '0661000003', licenseNo: 'P-1003', username: '', password: '' }],
  vehicles: [], candidates: [], sessions: [], payments: [], expenses: [], notifs: [], requests: [], notes: [], log: [] };
};
for (const L of ['ar', 'fr', 'en']) { const sc = store.createSchool({ code: 'ui' + L, name: 'UI ' + L, password: 'SchoolPw2026!' }); store.putData(sc.id, 0, JSON.stringify(uiSeed(L)), 'seed'); }
store.db.close();

const PORT = Number(process.env.STAFF_PORT || 4431);
const B = 'http://127.0.0.1:' + PORT;
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'src', 'server.js')], {
  stdio: ['ignore', 'pipe', 'pipe'],
  env: Object.assign({}, process.env, { PORT: String(PORT), JWT_SECRET: 'staff-test-secret-32chars-xxxxxxxx', NODE_ENV: 'test', DEFAULT_SCHOOL_CODE: 'alpha', LOGIN_LIMIT: '1000', LOGIN_PER_15MIN: '1000', LOGIN_PER_ACCOUNT_15MIN: '1000', RATE_PER_MIN: '5000' }),
});
let logs = ''; srv.stdout.on('data', d => { logs += d; }); srv.stderr.on('data', d => { logs += d; });
const H = { 'Content-Type': 'application/json', 'X-Otoqol': '1' };
async function req(method, url, body, cookie) {
  const r = await fetch(B + url, { method, headers: { ...H, Cookie: cookie || '' }, body: body !== undefined ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { s: r.status, j, cookie: ((r.headers.get('set-cookie') || '').split(';')[0]) || cookie };
}
async function waitUp() {
  for (let i = 0; i < 100; i++) { try { if ((await fetch(B + '/healthz')).ok) return true; } catch (e) {} await new Promise(r => setTimeout(r, 200)); }
  return false;
}
const signin = async (u, p) => (await req('POST', '/api/signin', { username: u, password: p }));

(async () => {
  t('server starts', await waitUp(), logs.slice(-500));
  const mgr = await signin('admin-a', 'MgrPass1'); t('manager signs in', mgr.s === 200, JSON.stringify(mgr.j));
  const sec = await signin('secretary-a', 'SecPass1'); t('secretary signs in', sec.s === 200);
  const mon = await signin('karim', 'MonPass1'); t('monitor signs in', mon.s === 200);
  const M = mgr.cookie;

  // ---- access control
  t('anonymous cannot list', (await req('GET', '/api/staff')).s === 401);
  t('secretary cannot list', (await req('GET', '/api/staff', undefined, sec.cookie)).s === 403);
  t('monitor cannot list', (await req('GET', '/api/staff', undefined, mon.cookie)).s === 403);
  t('secretary cannot create', (await req('POST', '/api/staff', { role: 'secretary', name: 'X', username: 'xx1', password: 'Passw0rd' }, sec.cookie)).s === 403);
  t('monitor cannot reset a password', (await req('POST', '/api/staff/secretary/u2/password', { password: 'Passw0rd' }, mon.cookie)).s === 403);
  t('missing CSRF header rejected', (await fetch(B + '/api/staff', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: M }, body: '{}' })).status === 403);

  // ---- list
  const ls = await req('GET', '/api/staff', undefined, M);
  t('manager lists his school staff only', ls.s === 200 && ls.j.accounts.length === 6 && !ls.j.accounts.some(a => /b\d|beta|-b$/i.test(a.id + a.username)), JSON.stringify(ls.j && ls.j.accounts.map(a => a.username)));
  t('list never carries a password', !/password|\$2[aby]\$/.test(JSON.stringify(ls.j)));
  t('list marks self and flags monitors without login', ls.j.accounts.find(a => a.id === 'u1').self === true && ls.j.accounts.find(a => a.id === 'm2').hasLogin === false && ls.j.unlinkedMonitors.length === 2 && ls.j.unlinkedMonitors.some(m => m.id === 'm2'));

  // ---- create secretary
  const c1 = await req('POST', '/api/staff', { role: 'secretary', name: 'Nadia Secretary', username: '  Nadia.S ', password: 'Init-Pass1', email: 'nadia@example.com', phone: '0600000000' }, M);
  t('create secretary -> 201', c1.s === 201 && c1.j.account.kind === 'secretary' && c1.j.account.username === 'nadia.s', JSON.stringify(c1.j));
  t('create response has no password', !/Init-Pass1|password/.test(JSON.stringify(c1.j)));
  const nadia = await signin('NADIA.S', 'Init-Pass1');
  t('new secretary signs in (username case-insensitive) as secretary', nadia.s === 200 && nadia.j.user.role === 'secretary', JSON.stringify(nadia.j));
  const dbRaw = await req('GET', '/api/db', undefined, M);
  const stored = dbRaw.j.data.users.find(u => u.username === 'nadia.s');
  t('stored via same scheme: password redacted for clients', stored && stored.password === '' && stored.role === 'secretary' && stored.email === 'nadia@example.com');

  // ---- validation / security
  const bad = async (body, code, name) => { const r = await req('POST', '/api/staff', body, M); t(name, r.s === 400 && r.j.error === code, r.s + ' ' + JSON.stringify(r.j)); };
  await bad({ role: 'manager', name: 'Evil', username: 'evil1', password: 'Passw0rd' }, 'invalid_role', 'cannot create a manager');
  await bad({ role: 'owner', name: 'Evil', username: 'evil2', password: 'Passw0rd' }, 'invalid_role', 'cannot create an owner');
  await bad({ role: 'student', name: 'Evil', username: 'evil3', password: 'Passw0rd' }, 'invalid_role', 'cannot create a student login here');
  await bad({ name: 'NoRole', username: 'norole', password: 'Passw0rd' }, 'invalid_role', 'role is required');
  await bad({ role: 'secretary', name: 'Dup', username: 'NADIA.S', password: 'Passw0rd' }, 'username_taken', 'duplicate username in the same school (case-insensitive)');
  await bad({ role: 'secretary', name: 'Dup', username: 'karim', password: 'Passw0rd' }, 'username_taken', 'username used by a monitor of the same school');
  await bad({ role: 'secretary', name: 'Dup', username: 'sec-b', password: 'Passw0rd' }, 'username_taken', 'username used in ANOTHER school');
  await bad({ role: 'secretary', name: 'Adm', username: 'admin', password: 'Passw0rd' }, 'reserved_username', '"admin" is reserved');
  await bad({ role: 'secretary', name: 'Sp', username: 'a b', password: 'Passw0rd' }, 'bad_username', 'username with space rejected');
  await bad({ role: 'secretary', name: 'Sh', username: 'ab', password: 'Passw0rd' }, 'bad_username', 'username too short rejected');
  await bad({ role: 'secretary', name: 'Pw', username: 'okuser1', password: '123' }, 'weak_password', 'short password rejected');
  await bad({ role: 'secretary', name: 'Pw', username: 'okuser1' }, 'weak_password', 'missing password rejected');
  await bad({ role: 'secretary', name: '', username: 'okuser2', password: 'Passw0rd' }, 'name_required', 'name required');
  await bad({ role: 'secretary', name: 'Em', username: 'okuser3', password: 'Passw0rd', email: 'not-an-email' }, 'invalid_email', 'bad email rejected');
  const inj = await req('POST', '/api/staff', { role: 'secretary', name: 'Inj', username: 'inj-user', password: 'Passw0rd', id: 'u1', schoolId: Bs.id, school: 'beta' }, M);
  t('client-supplied id / school ignored', inj.s === 201 && inj.j.account.id !== 'u1', JSON.stringify(inj.j));
  const afterInj = await req('GET', '/api/staff', undefined, M);
  t('manager u1 untouched by id injection', afterInj.j.accounts.find(a => a.id === 'u1').kind === 'manager');
  const betaMgr = await signin('admin-b', 'BetaPass1');
  const betaList = await req('GET', '/api/staff', undefined, betaMgr.cookie);
  t('other school did not receive the new accounts', betaList.s === 200 && betaList.j.accounts.length === 3 && !betaList.j.accounts.some(a => /nadia|inj-user/.test(a.username)));
  const cross = await req('POST', '/api/staff/secretary/u2/password', { password: 'Hacked-123' }, betaMgr.cookie);
  t("another school's manager cannot reset my secretary (not_found in his own school)", cross.s === 404);
  t('...and the secretary password did not change', (await signin('secretary-a', 'SecPass1')).s === 200);

  // ---- create monitor: new + link
  const m1 = await req('POST', '/api/staff', { role: 'monitor', name: 'Omar Monitor', username: 'omar.m', password: 'MonInit-1', phone: '0644444444' }, M);
  t('create new monitor -> record + login', m1.s === 201 && m1.j.account.kind === 'monitor' && m1.j.account.hasLogin, JSON.stringify(m1.j));
  const omar = await signin('omar.m', 'MonInit-1'); t('new monitor signs in as monitor', omar.s === 200 && omar.j.user.role === 'monitor');
  const dbN = await req('GET', '/api/db', undefined, M);
  t('monitor appears in the Monitors page data', dbN.j.data.monitors.some(m => m.name === 'Omar Monitor'));
  const lk = await req('POST', '/api/staff', { role: 'monitor', monitorId: 'm4', name: 'Hamid', username: 'hamid.m', password: 'Salma-Pass1' }, M);
  t('link login to existing monitor record m4 (no duplicate record)', lk.s === 200 && lk.j.account.id === 'm4', JSON.stringify(lk.j));
  const dbL = await req('GET', '/api/db', undefined, M);
  t('monitors count unchanged by linking', dbL.j.data.monitors.length === 5 && (await signin('hamid.m', 'Salma-Pass1')).s === 200);
  const lk2 = await req('POST', '/api/staff', { role: 'monitor', monitorId: 'm1', name: 'Karim', username: 'karim2', password: 'Karim-Pass2' }, M);
  t('cannot overwrite the login of a monitor that already has one', lk2.s === 409 && lk2.j.error === 'already_has_login');
  t('...old karim login still works', (await signin('karim', 'MonPass1')).s === 200);
  const lk3 = await req('POST', '/api/staff', { role: 'monitor', monitorId: 'zzz', name: 'x', username: 'zzz-user', password: 'Passw0rd' }, M);
  t('unknown monitor id -> 404', lk3.s === 404);
  const lk4 = await req('POST', '/api/staff', { role: 'secretary', monitorId: 'm4', name: 'x', username: 'zzz-user', password: 'Passw0rd' }, M);
  t('monitorId only valid for role monitor', lk4.s === 400);

  // ---- edit
  const ed = await req('PATCH', '/api/staff/secretary/' + c1.j.account.id, { name: 'Nadia B.', username: 'nadia.b', email: '', phone: '0655555555' }, M);
  t('edit name/username/email/phone', ed.s === 200 && ed.j.account.username === 'nadia.b' && ed.j.account.name === 'Nadia B.' && ed.j.account.email === '', JSON.stringify(ed.j));
  t('...password unchanged after edit (old password still works under the new username)', (await signin('nadia.b', 'Init-Pass1')).s === 200);
  t('edit cannot change role', (await req('PATCH', '/api/staff/secretary/' + c1.j.account.id, { role: 'manager' }, M)).s === 400);
  t('edit cannot set password (use reset)', (await req('PATCH', '/api/staff/secretary/' + c1.j.account.id, { password: 'Newpass123' }, M)).s === 400);
  t('edit to a taken username rejected', (await req('PATCH', '/api/staff/secretary/' + c1.j.account.id, { username: 'karim' }, M)).j.error === 'username_taken');

  // ---- cannot touch managers / self
  t('cannot touch own account', (await req('POST', '/api/staff/secretary/u1/disabled', { disabled: true }, M)).s === 403);
  t('cannot delete own account', (await req('DELETE', '/api/staff/secretary/u1', undefined, M)).s === 403);
  t('secretary route cannot reach another manager record in data.users', (await req('POST', '/api/staff/secretary/u1/password', { password: 'Passw0rd' }, betaMgr.cookie)).s === 404);
  const dbFresh = await req('GET', '/api/db', undefined, M);
  const twoMgr = await req('PUT', '/api/db', { version: dbFresh.j.version, data: (() => { const d = JSON.parse(JSON.stringify(dbFresh.j.data)); d.users.push({ id: 'u9', name: 'Co-Director', role: 'manager', username: 'codir', password: 'CoDir-Pass1' }); return d; })() }, M);
  t('(fixture) a second manager exists', twoMgr.s === 200, JSON.stringify(twoMgr.j));
  t('cannot disable another manager through /api/staff', (await req('POST', '/api/staff/secretary/u9/disabled', { disabled: true }, M)).s === 403);
  t('cannot reset another manager password through /api/staff', (await req('POST', '/api/staff/secretary/u9/password', { password: 'Passw0rd' }, M)).s === 403);
  t('cannot delete another manager through /api/staff', (await req('DELETE', '/api/staff/secretary/u9', undefined, M)).s === 403);
  t('unknown kind rejected', (await req('POST', '/api/staff/manager/u9/disabled', { disabled: true }, M)).s === 400);

  // ---- reset password (+ session ends)
  const naC = (await signin('nadia.b', 'Init-Pass1')).cookie;
  t('before reset: secretary session works', (await req('GET', '/api/me', undefined, naC)).s === 200);
  const rp = await req('POST', '/api/staff/secretary/' + c1.j.account.id + '/password', { password: 'Reset-Pass2' }, M);
  t('reset password -> ok', rp.s === 200, JSON.stringify(rp.j));
  t('old password rejected, new accepted', (await signin('nadia.b', 'Init-Pass1')).s === 401 && (await signin('nadia.b', 'Reset-Pass2')).s === 200);
  t('existing session of that user is ended', (await req('GET', '/api/me', undefined, naC)).s === 401);
  t('reset: weak password rejected', (await req('POST', '/api/staff/secretary/' + c1.j.account.id + '/password', { password: 'abc' }, M)).j.error === 'weak_password');
  t('reset on a monitor without a login -> 409 no_login', (await req('POST', '/api/staff/monitor/m2/password', { password: 'Passw0rd' }, M)).s === 409);
  t('reset on unknown id -> 404', (await req('POST', '/api/staff/monitor/m2x/password', { password: 'Passw0rd' }, M)).s === 404);
  const rm = await req('POST', '/api/staff/monitor/m3/password', { password: 'Youssef-New3' }, M);
  t('reset monitor password', rm.s === 200 && (await signin('youssef', 'Youssef-New3')).s === 200 && (await signin('youssef', 'MonPass3')).s === 401);

  // ---- disable / enable
  const kar = await signin('karim', 'MonPass1');
  const dis = await req('POST', '/api/staff/monitor/m1/disabled', { disabled: true }, M);
  t('disable monitor', dis.s === 200 && dis.j.account.disabled === true);
  t('disabled user cannot sign in', (await signin('karim', 'MonPass1')).s === 401);
  t('disabled user is signed out at once', (await req('GET', '/api/me', undefined, kar.cookie)).s === 401);
  t('disabled flag shows in list', (await req('GET', '/api/staff', undefined, M)).j.accounts.find(a => a.id === 'm1').disabled === true);
  t('disabled needs a boolean', (await req('POST', '/api/staff/monitor/m1/disabled', { disabled: 'yes' }, M)).s === 400);
  const en = await req('POST', '/api/staff/monitor/m1/disabled', { disabled: false }, M);
  t('enable monitor again', en.s === 200 && (await signin('karim', 'MonPass1')).s === 200);
  const dS = await req('POST', '/api/staff/secretary/' + c1.j.account.id + '/disabled', { disabled: true }, M);
  t('disable secretary blocks sign-in', dS.s === 200 && (await signin('nadia.b', 'Reset-Pass2')).s === 401);
  await req('POST', '/api/staff/secretary/' + c1.j.account.id + '/disabled', { disabled: false }, M);
  t('re-enabled secretary signs in', (await signin('nadia.b', 'Reset-Pass2')).s === 200);

  // ---- delete
  t('delete monitor with sessions refused', (await req('DELETE', '/api/staff/monitor/m3', undefined, M)).j.error === 'has_sessions');
  const dm = await req('DELETE', '/api/staff/monitor/' + m1.j.account.id, undefined, M);
  t('delete monitor without sessions', dm.s === 200 && (await signin('omar.m', 'MonInit-1')).s === 401);
  const ds = await req('DELETE', '/api/staff/secretary/' + inj.j.account.id, undefined, M);
  t('delete secretary', ds.s === 200 && (await signin('inj-user', 'Passw0rd')).s === 401);
  t('deleted username is free again', (await req('POST', '/api/staff', { role: 'secretary', name: 'Again', username: 'inj-user', password: 'Passw0rd' }, M)).s === 201);
  t('delete unknown -> 404', (await req('DELETE', '/api/staff/secretary/nope', undefined, M)).s === 404);

  // ---- audit log + legacy PUT /api/db keeps working with the new fields
  const fin = await req('GET', '/api/db', undefined, M);
  t('audit log entries written', fin.j.data.log.some(l => /^إنشاء حساب/.test(l.text)) && fin.j.data.log.some(l => /^تعطيل حساب/.test(l.text)));
  const put = await req('PUT', '/api/db', { version: fin.j.version, data: fin.j.data }, M);
  t('PUT /api/db round trip keeps hashes (blank = unchanged) and logins work', put.s === 200 && (await signin('nadia.b', 'Reset-Pass2')).s === 200 && (await signin('hamid.m', 'Salma-Pass1')).s === 200);
  const secPut = await req('PUT', '/api/db', { version: put.j.version, data: (() => { const d = JSON.parse(JSON.stringify(fin.j.data)); d.users.push({ id: 'ux', name: 'Sneaky', role: 'manager', username: 'sneaky', password: 'Sneaky-1' }); return d; })() }, (await signin('secretary-a', 'SecPass1')).cookie);
  t('secretary still cannot add users through PUT /api/db (locked)', secPut.s === 200 && (await signin('sneaky', 'Sneaky-1')).s === 401);

  // ---- UI (AR + FR)
  const OUT = process.env.STAFF_SHOT_DIR || path.join(__dirname, '..', 'test-shots', 'staff-accounts');
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await pw.chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    for (const lang of ['ar', 'fr', 'en']) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: lang });
      await ctx.addInitScript(l => { try { localStorage.setItem('ae_lang', l); } catch (e) {} }, lang);
      const page = await ctx.newPage();
      page.on('dialog', d => d.accept());
      await page.goto(B + '/app', { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForSelector('[data-oq-signin]', { timeout: 20000 });
      await page.fill('[data-oq-signin] input[name=username]', 'directeur-' + lang);
      await page.fill('[data-oq-signin] input[name=password]', 'MgrPass1');
      await page.click('[data-oq-signin] button.b.pri');
      await page.waitForSelector('.nav', { timeout: 20000 });
      await clickNavItem(page, 'accounts');
      await page.waitForSelector('[data-oq-accounts] tbody tr', { timeout: 15000 });
      await page.waitForSelector('[data-oq-staff-row="youssef.' + lang + '"]', { timeout: 15000 });
      t(lang + ' UI: page lists staff (manager, secretary, 3 monitors)', await page.locator('[data-oq-accounts] tbody tr').count() === 5);
      t(lang + ' UI: nav label', /الحسابات|Comptes|Accounts/.test(await page.locator('[data-oq-accounts] h3').first().innerText()));
      if (lang !== 'ar') t(lang + ' UI: no Arabic text left on the page', !/[\u0600-\u06FF]/.test(await page.locator('[data-oq-accounts]').innerText()));
      await page.screenshot({ path: path.join(OUT, lang + '-1-list.png'), fullPage: true });
      await page.click('[data-oq-staff-new]');
      await page.waitForSelector('.md [data-oq-staff-username]');
      await page.selectOption('[data-oq-staff-role]', 'monitor');
      await page.waitForSelector('[data-oq-staff-link]');
      if (lang !== 'ar') t(lang + ' UI: no Arabic text left in the create form', !/[\u0600-\u06FF]/.test(await page.locator('.md').innerText()));
      await page.fill('[data-oq-staff-name]', lang === 'ar' ? 'سعيد المدرب' : 'Said Moniteur');
      await page.fill('[data-oq-staff-username]', 'said.' + lang);
      await page.screenshot({ path: path.join(OUT, lang + '-2-create-form.png'), fullPage: true });
      const pwv = await page.inputValue('[data-oq-staff-pw]');
      await page.click('[data-oq-staff-create]');
      await page.waitForSelector('[data-oq-staff-done]', { timeout: 15000 });
      t(lang + ' UI: credentials shown once', (await page.locator('[data-oq-staff-done]').innerText()).includes('said.' + lang) && (await page.locator('[data-oq-staff-done]').innerText()).includes(pwv));
      await page.screenshot({ path: path.join(OUT, lang + '-3-created.png'), fullPage: true });
      await page.keyboard.press('Escape'); await page.locator('.md .mh button.x').click();
      await page.waitForSelector('[data-oq-staff-row="said.' + lang + '"]', { timeout: 15000 });
      t(lang + ' UI: new account can sign in', (await signin('said.' + lang, pwv)).s === 200);
      await page.click('[data-oq-staff-reset="said.' + lang + '"]');
      await page.waitForSelector('[data-oq-staff-reset-ok]');
      await page.screenshot({ path: path.join(OUT, lang + '-4-reset-password.png'), fullPage: true });
      await page.fill('[data-oq-staff-pw]', 'UiReset-' + lang + '9');
      await page.click('[data-oq-staff-reset-ok]');
      await page.waitForSelector('[data-oq-staff-done]', { timeout: 15000 });
      await page.locator('.md .mh button.x').click();
      t(lang + ' UI: reset password works', (await signin('said.' + lang, 'UiReset-' + lang + '9')).s === 200);
      await page.click('[data-oq-staff-toggle="said.' + lang + '"]');
      await page.waitForSelector('[data-oq-dialog="confirm"]', { timeout: 8000 });
      await page.locator('[data-oq-dialog-ok]').click();
      await page.locator('[data-oq-dialog]').waitFor({ state: 'detached', timeout: 8000 });
      await page.waitForFunction(l => /معطّل|Désactivé|Disabled/.test(document.querySelector('[data-oq-staff-row="said.' + l + '"]').innerText), lang, { timeout: 15000 });
      t(lang + ' UI: disable works', (await signin('said.' + lang, 'UiReset-' + lang + '9')).s === 401);
      await page.screenshot({ path: path.join(OUT, lang + '-5-list-after.png'), fullPage: true });
      await ctx.close();
    }
    // secretary does not see the page
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const p2 = await ctx2.newPage();
    await p2.goto(B + '/app', { waitUntil: 'networkidle', timeout: 30000 });
    await p2.waitForSelector('[data-oq-signin]');
    await p2.fill('[data-oq-signin] input[name=username]', 'secretary-a');
    await p2.fill('[data-oq-signin] input[name=password]', 'SecPass1');
    await p2.click('[data-oq-signin] button.b.pri');
    await p2.waitForSelector('.nav', { timeout: 20000 });
    t('UI: secretary has no Accounts tab', (await p2.locator('[data-oq-nav-item="accounts"], [data-oq-tab="accounts"]').count()) === 0);
  } finally { await browser.close(); }

  try { srv.kill('SIGTERM'); } catch (e) {}
  console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); try { srv.kill('SIGTERM'); } catch (x) {} console.log(logs.slice(-1500)); process.exit(1); });
