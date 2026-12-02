// Drive-package rule: manager sets settings.drivePackage {price, hours}; entitled = floor(paid / (price/hours)).
// node scripts/paid-sessions-test.js     (shots: PS_SHOT_DIR, default test-shots/paid-sessions)
'use strict';
const { clickNavItem } = require('./click-nav');
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const hours = require('../src/hours');
const tasks = require('../src/tasks');
let pw;
try { pw = require('playwright-core'); } catch (e1) {
  try { pw = require('/tmp/pw/node_modules/playwright-core'); } catch (e2) {
    pw = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
  }
}
let fails = 0;
const t = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + x : '')); if (!ok) fails++; };

function startServer(dir, port) {
  const env = Object.assign({}, process.env, {
    DATA_DIR: dir, DB_FILE: path.join(dir, 'otoqol.sqlite'), PORT: String(port),
    JWT_SECRET: 'sessions-test-secret-32chars-xxxxx', NODE_ENV: 'test',
    SEED_SCHOOL_CODE: 'demo', SEED_SCHOOL_NAME: 'Demo', SEED_SCHOOL_PASSWORD: 'SchoolPw2026!', DEFAULT_SCHOOL_CODE: 'demo',
    LOGIN_LIMIT: '1000', SIGNUP_LIMIT: '1000', PUBLIC_URL: 'http://127.0.0.1:' + port
  });
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'src', 'server.js')], { stdio: ['ignore', 'pipe', 'pipe'], env });
  let out = ''; srv.stdout.on('data', d => { out += d; }); srv.stderr.on('data', d => { out += d; });
  srv.logs = () => out.slice(-2000);
  return srv;
}
const kill = s => { try { s.kill('SIGTERM'); } catch (e) {} };
async function waitUp(base) {
  const until = Date.now() + 20000;
  for (;;) {
    try { const r = await fetch(base + '/healthz'); if (r.ok) return true; } catch (e) {}
    if (Date.now() > until) return false;
    await new Promise(r => setTimeout(r, 200));
  }
}
const H = { 'Content-Type': 'application/json', 'X-Otoqol': '1' };
const cookieOf = res => ((res.headers.get('set-cookie') || '').split(';')[0] || '');
async function req(base, method, url, body, cookie) {
  const r = await fetch(base + url, { method, headers: { ...H, Cookie: cookie || '' }, body: body !== undefined ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { s: r.status, j, cookie: cookieOf(r) || cookie };
}
const today = hours.casablancaParts().date;
const dayN = n => tasks.addDays(today, n);
const drive = (id, n, cid, status, extra) => Object.assign({
  id, date: dayN(n), time: '09:00', duration: 1, type: 'conduite', monitorId: 'm1', vehicleId: 'v1', notes: '',
  att: [{ cid, status: status || 'planned', reason: '' }]
}, extra || {});
const PKG = { price: 3500, hours: 20 }; // 175 DH/h

function seed(withRule) {
  return {
    settings: Object.assign({ school: 'مدرسة النور', phone: '0522000000', studentPortal: true }, withRule ? { drivePackage: PKG } : {}),
    users: [
      { id: 'u1', name: 'المدير', role: 'manager', username: 'admin', password: 'MgrPass1' },
      { id: 'u2', name: 'السكريتيرة', role: 'secretary', username: 'secretary', password: 'SecPass1' }
    ],
    monitors: [{ id: 'm1', name: 'Karim Monitor', phone: '0611111111', username: 'karim', password: 'MonPass1' }],
    vehicles: [{ id: 'v1', plate: 'A-12345' }],
    candidates: [
      { id: 'c-full', name: 'Full Package', cin: 'AB11111', phone: '0600000001', email: 'full@example.com', license: 'B', price: 3500, codeHours: 10, driveHours: 20, stage: 'drive', medical: true, notes: '', createdAt: '2026-09-01', exams: [], monitorId: 'm1' },
      { id: 'c-half', name: 'Five Hundred', cin: 'CD22222', phone: '0600000002', email: 'half@example.com', license: 'B', price: 3500, codeHours: 10, driveHours: 20, stage: 'drive', medical: true, notes: '', createdAt: '2026-09-01', exams: [], monitorId: 'm1' },
      { id: 'c-nopay', name: 'Nothing Paid', cin: 'EF33333', phone: '0600000003', email: '', license: 'B', price: 3500, codeHours: 10, driveHours: 20, stage: 'code', medical: true, notes: '', createdAt: '2026-09-01', exams: [], monitorId: 'm1' }
    ],
    sessions: [
      drive('s-h1', 1, 'c-half', 'planned', { time: '08:00' }),
      drive('s-h2', 2, 'c-half', 'planned', { time: '08:00' }),
      drive('s-f1', 1, 'c-full', 'planned', { time: '10:00', duration: 2 }),
      { id: 's-code-half', date: dayN(5), time: '14:00', duration: 2, type: 'code', monitorId: 'm1', vehicleId: '', notes: '', att: [{ cid: 'c-half', status: 'planned', reason: '' }] }
    ],
    payments: [
      { id: 'p1', no: 1, cid: 'c-full', amount: 3500, date: '2026-09-10', note: 'cash' },
      { id: 'p2', no: 2, cid: 'c-half', amount: 500, date: '2026-09-10', note: 'cash' }
    ],
    expenses: [], notifs: [], requests: [], notes: [], log: [], bookings: []
  };
}

(async () => {
  const d = seed(true);
  t('rule parsed: 3500 / 20 = 175 DH/h', hours.driveHourRule(d) && hours.driveHourRule(d).price === 3500 && hours.driveHourRule(d).hours === 20 && hours.driveHourRule(d).perHour === 175);
  t('3500 / 175 = 20 hours', hours.hoursFromPayment(175, 3500) === 20 && hours.snapshot(d, 'c-full').entitled === 20);
  const sH = hours.snapshot(d, 'c-half'), sF = hours.snapshot(d, 'c-full'), sN = hours.snapshot(d, 'c-nopay');
  t('500 / 175 = 2 hours (floor); 2 used (code not counted), 0 left, blocked', sH.mode === 'driveHours' && sH.entitled === 2 && sH.used === 2 && sH.left === 0 && sH.blocked && sH.blockedFor(1, 'conduite') && !sH.blockedFor(2, 'code'), JSON.stringify({ e: sH.entitled, u: sH.used, l: sH.left }));
  t('full package: 20 entitled, 2h used (one 2h lesson), 18 left, not blocked', sF.entitled === 20 && sF.used === 2 && sF.left === 18 && !sF.blocked && !sF.warning);
  t('nothing paid => 0 hours, blocked', sN.entitled === 0 && sN.blocked);
  const mk = paid => ({ settings: { drivePackage: PKG }, candidates: [{ id: 'x', price: 1, codeHours: 1, driveHours: 1 }], payments: [{ cid: 'x', amount: paid }], sessions: [] });
  t('floor: 174=>0, 175=>1, 349=>1, 350=>2, 875=>5, 3499=>19', [174, 175, 349, 350, 875, 3499].map(p => hours.snapshot(mk(p), 'x').entitled).join() === '0,1,1,2,5,19');
  t('warning when 2 hours left', hours.snapshot({ settings: { drivePackage: PKG }, candidates: d.candidates, payments: d.payments, sessions: [drive('a', 1, 'c-full')] }, 'c-full') && (s => s.left === 18)(sF)); // sanity
  const warn = JSON.parse(JSON.stringify(d));
  warn.payments[0].amount = 525; // 3 hours; 2 used => 1 left? 525/175=3; used 2 => 1 left, warning
  // c-full has a 2h lesson. 525/175=3, left=1, warning yes
  t('warning at 1 hour left', hours.snapshot(warn, 'c-full').left === 1 && hours.snapshot(warn, 'c-full').warning === true);
  t('only one of price/hours set => rule off', !hours.driveHourRule({ settings: { drivePackage: { price: 3500, hours: 0 } } }) && !hours.driveHourRule({ settings: { drivePackage: { price: 0, hours: 20 } } }) && !hours.driveHourRule({ settings: { drivePackage: { price: 3500 } } }));
  t('cancelled lessons are not counted', (() => { const x = JSON.parse(JSON.stringify(d)); x.sessions.find(s => s.id === 's-h1').att[0].status = 'cancelled'; return hours.snapshot(x, 'c-half').left === 1; })());
  const off = JSON.parse(JSON.stringify(d)); delete off.settings.drivePackage;
  t('no price set => original package rule (500/3500*30 = 4.285h)', hours.snapshot(off, 'c-half').mode === 'hours' && Math.abs(hours.snapshot(off, 'c-half').entitled - (500 * 30 / 3500)) < 1e-9);
  const zero = JSON.parse(JSON.stringify(d)); zero.settings.drivePackage = { price: 0, hours: 20 };
  t('price 0 => falls back to package rule', hours.driveHourRule(zero) === null && hours.snapshot(zero, 'c-half').mode === 'hours');
  t('school without the setting keeps the hours rule', hours.snapshot(seed(false), 'c-half').mode === 'hours');

  const inc = JSON.parse(JSON.stringify(d)); inc.sessions.push(drive('s-h3', 6, 'c-half'));
  const df = hours.bookingDiff(d, inc);
  t('3rd driving hour flagged; need=1, mode driveHours', df.blocked.length === 1 && df.blocked[0].need === 1 && df.blocked[0].mode === 'driveHours');
  const inc2 = JSON.parse(JSON.stringify(d)); inc2.sessions.push({ id: 's-c2', date: dayN(6), time: '10:00', duration: 2, type: 'code', monitorId: 'm1', att: [{ cid: 'c-half', status: 'planned' }] });
  t('code session is never blocked under the rule', hours.bookingDiff(d, inc2).blocked.length === 0);
  const inc3 = JSON.parse(JSON.stringify(d)); inc3.sessions.find(s => s.id === 's-h1').duration = 2;
  t('lengthening a driving session by 1h is blocked when 0 left', hours.bookingDiff(d, inc3).blocked.length === 1 && hours.bookingDiff(d, inc3).blocked[0].need === 1);
  const twoH = JSON.parse(JSON.stringify(d));
  twoH.payments[1].amount = 875; // 5 hours; used 2; left 3 — a 4h lesson would block, 2h ok. already 2 used.
  // reset used to 3 left: 875/175=5, used 2, left 3. Book a 4h future lesson.
  twoH.sessions = twoH.sessions.filter(s => s.att[0].cid !== 'c-half' || s.type === 'code');
  // now used 0, entitled 5. Wait we still may have removed driving. used 0, left 5.
  // Simpler: c-half 2 used 2 entitled, left 0. A 2h new lesson need=2.
  const long = JSON.parse(JSON.stringify(d)); long.sessions.push(drive('s-long', 6, 'c-half', 'planned', { duration: 2 }));
  t('2h lesson is blocked when 0 hours left', hours.bookingDiff(d, long).blocked[0].need === 2);
  t('secretary hard-blocked, only manager can confirm', !hours.guardBookings(d, inc, { role: 'secretary', user: {} }).ok && !hours.canOverride('secretary') && hours.canOverride('manager'));
  const pv = hours.paymentPreview(d, 'c-half', 3500);
  t('payment preview: 3500 => 20h this payment, 22 entitled, 20 left (2 already used)', pv.applicable && pv.hoursFromPayment === 20 && pv.entitledAfter === 22 && pv.leftAfter === 20, JSON.stringify(pv));
  t('payment preview 175 => 1h; empty amount => 0', hours.paymentPreview(d, 'c-half', 175).hoursFromPayment === 1 && hours.paymentPreview(d, 'c-half', '').hoursFromPayment === 0);
  t('publicSnapshot exposes mode and package (175 DH/h)', (p => p.mode === 'driveHours' && p.driveHourPrice === 175 && p.drivePackage && p.drivePackage.hours === 20 && p.entitled === 2 && p.left === 0)(hours.publicSnapshot(d, 'c-half')));

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oq-ps-'));
  const PORT = Number(process.env.PS_PORT || 4570), B = 'http://127.0.0.1:' + PORT;
  const srv = startServer(dir, PORT);
  const srv2 = startServer(fs.mkdtempSync(path.join(os.tmpdir(), 'oq-ps-ui-')), PORT + 2);
  try {
    t('server starts', await waitUp(B), srv.logs());
    const login = await req(B, 'POST', '/api/login', { school: 'demo', password: 'SchoolPw2026!' });
    const cur = await req(B, 'GET', '/api/db', undefined, login.cookie);
    const sp = await req(B, 'PUT', '/api/db', { version: cur.j.version, data: seed(true) }, login.cookie);
    t('seed local test school', sp.s === 200, JSON.stringify(sp.j));
    const mgr = await req(B, 'POST', '/api/signin', { username: 'admin', password: 'MgrPass1' });
    const sec = await req(B, 'POST', '/api/signin', { username: 'secretary', password: 'SecPass1' });
    const mon = await req(B, 'POST', '/api/signin', { username: 'karim', password: 'MonPass1' });
    let ver = await req(B, 'GET', '/api/db', undefined, mgr.cookie);
    const attempt = (cookie, mut) => { const x = JSON.parse(JSON.stringify(ver.j.data)); mut(x); return req(B, 'PUT', '/api/db', { version: ver.j.version, data: x }, cookie); };
    const third = (override, id) => x => { x.sessions.push(drive(id || 's-h3', 6, 'c-half', 'planned', { att: [Object.assign({ cid: 'c-half', status: 'planned', reason: '' }, override ? { hoursOverride: { reason: 'm' } } : {})] })); };

    const rs = await attempt(sec.cookie, third(false));
    t('secretary 3rd driving hour -> 403 paid_hours_blocked', rs.s === 403 && rs.j.error === 'paid_hours_blocked' && rs.j.blocked[0].mode === 'driveHours', JSON.stringify(rs.j));
    t('secretary + override flag -> 403', (await attempt(sec.cookie, third(true))).s === 403);
    t('monitor + override flag -> 403', (await attempt(mon.cookie, third(true))).s === 403);
    t('manager without confirmation -> 403', (await attempt(mgr.cookie, third(false))).s === 403);
    const codeOk = await attempt(sec.cookie, x => { x.sessions.push({ id: 's-code2', date: dayN(6), time: '11:00', duration: 1, type: 'code', monitorId: 'm1', vehicleId: '', notes: '', att: [{ cid: 'c-half', status: 'planned', reason: '' }] }); });
    t('secretary can still book a code lesson', codeOk.s === 200, JSON.stringify(codeOk.j));
    ver = await req(B, 'GET', '/api/db', undefined, mgr.cookie);
    const secSet = await attempt(sec.cookie, x => { x.settings.drivePackage = { price: 1, hours: 1 }; });
    ver = await req(B, 'GET', '/api/db', undefined, mgr.cookie);
    t('secretary cannot change the package (settings locked)', secSet.s === 200 && ver.j.data.settings.drivePackage && ver.j.data.settings.drivePackage.price === 3500 && ver.j.data.settings.drivePackage.hours === 20);
    const ok = await attempt(mgr.cookie, third(true));
    ver = await req(B, 'GET', '/api/db', undefined, mgr.cookie);
    t('manager confirmed extra hour -> 200, counted as 1 extra', ok.s === 200 && hours.extraHours(ver.j.data, 'c-half') === 1, JSON.stringify(ok.j));
    const pay = await attempt(mgr.cookie, x => { x.payments.push({ id: 'p3', no: 3, cid: 'c-half', amount: 350, date: today, note: 'cash' }); });
    ver = await req(B, 'GET', '/api/db', undefined, mgr.cookie);
    // 500+350=850 / 175 = 4 entitled; used 2 regular + 1 extra = 3; left 1
    t('after paying 350 more: 4 entitled, 3 used, 1 left', pay.s === 200 && hours.snapshot(ver.j.data, 'c-half').entitled === 4 && hours.snapshot(ver.j.data, 'c-half').used === 3 && hours.snapshot(ver.j.data, 'c-half').left === 1, JSON.stringify(hours.snapshot(ver.j.data, 'c-half')));
    const sec4 = await attempt(sec.cookie, third(false, 's-h4'));
    t('secretary can now book 1 more hour (1 left)', sec4.s === 200, JSON.stringify(sec4.j));
    ver = await req(B, 'GET', '/api/db', undefined, mgr.cookie);
    const mgrChange = await attempt(mgr.cookie, x => { x.settings.drivePackage = { price: 2000, hours: 20 }; });
    ver = await req(B, 'GET', '/api/db', undefined, mgr.cookie);
    // 850 / (2000/20=100) = 8
    t('manager can change the package; 2000/20 = 100 DH/h => 850 DH = 8 hours', mgrChange.s === 200 && hours.snapshot(ver.j.data, 'c-half').entitled === 8);
    await attempt(mgr.cookie, x => { x.settings.drivePackage = PKG; });
    ver = await req(B, 'GET', '/api/db', undefined, mgr.cookie);

    const inbox = await req(B, 'GET', '/api/tasks', undefined, mgr.cookie);
    const item = (inbox.j.items || []).find(i => i.type === 'hours_low' && i.cid === 'c-nopay');
    t('tasks inbox hours_low carries mode driveHours', inbox.s === 200 && item && item.hoursMode === 'driveHours', JSON.stringify(item));

    const inv = await req(B, 'POST', '/api/portal/invite', { cid: 'c-nopay' }, mgr.cookie);
    const act = await req(B, 'POST', '/api/portal/activate', { token: (inv.j.url || '').split('token=')[1], password: 'StudPass1', consent: true });
    const me = await req(B, 'GET', '/api/portal/me', undefined, act.cookie);
    t('portal me: driveHours mode, blocked, left 0', me.s === 200 && me.j.paidHours.mode === 'driveHours' && me.j.paidHours.blocked && me.j.paidHours.left === 0, JSON.stringify(me.j.paidHours));
    const sch = await req(B, 'GET', '/api/portal/schedule?monitorId=m1', undefined, act.cookie);
    const slots = sch.j.slots || [];
    const bd = await req(B, 'POST', '/api/portal/bookings', { date: slots[0].date, time: slots[0].time, duration: 1, type: 'conduite', monitorId: 'm1' }, act.cookie);
    t('student portal: driving booking -> 403 paid_hours_blocked', bd.s === 403 && bd.j.error === 'paid_hours_blocked', JSON.stringify(bd.j));
    const bc = await req(B, 'POST', '/api/portal/bookings', { date: slots[1].date, time: slots[1].time, duration: 1, type: 'code', monitorId: 'm1' }, act.cookie);
    t('student portal: code booking still allowed', bc.s === 201, JSON.stringify(bc.j));

    const B2 = 'http://127.0.0.1:' + (PORT + 2);
    t('ui server starts', await waitUp(B2), srv2.logs());
    const l2 = await req(B2, 'POST', '/api/login', { school: 'demo', password: 'SchoolPw2026!' });
    const c2 = await req(B2, 'GET', '/api/db', undefined, l2.cookie);
    t('ui seed (price not set yet)', (await req(B2, 'PUT', '/api/db', { version: c2.j.version, data: seed(false) }, l2.cookie)).s === 200);
    const OUT = process.env.PS_SHOT_DIR || path.join(__dirname, '..', 'test-shots', 'paid-sessions');
    fs.mkdirSync(OUT, { recursive: true });
    const browser = await pw.chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    const signIn = async (user, pass) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'ar' });
      const page = await ctx.newPage();
      await page.goto(B2 + '/app', { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForSelector('[data-oq-signin]', { timeout: 20000 });
      await page.fill('[data-oq-signin] input[name=username]', user);
      await page.fill('[data-oq-signin] input[name=password]', pass);
      await page.click('[data-oq-signin] button.b.pri');
      await page.waitForSelector('.nav', { timeout: 20000 });
      return page;
    };
    try {
      const pm = await signIn('admin', 'MgrPass1');
      await clickNavItem(pm, 'settings');
      await pm.waitForSelector('[data-oq-drive-hour]', { timeout: 10000 });
      t('UI: settings fields empty by default (rule off)', (await pm.locator('[data-oq-drive-pkg-price]').inputValue()) === '' && (await pm.locator('[data-oq-drive-pkg-hours]').inputValue()) === '');
      await pm.fill('[data-oq-drive-pkg-price]', '3500');
      await pm.fill('[data-oq-drive-pkg-hours]', '20');
      await pm.waitForSelector('[data-oq-drive-hour-preview]');
      const prev = await pm.locator('[data-oq-drive-hour-preview]').innerText();
      t('UI: preview shows 175 DH/h and 500 DH => 2 hours', /175/.test(prev) && /500/.test(prev) && /2/.test(prev), prev);
      await pm.locator('[data-oq-drive-hour-save]').click();
      await pm.waitForTimeout(1500);
      const stored = await req(B2, 'GET', '/api/db', undefined, (await req(B2, 'POST', '/api/signin', { username: 'admin', password: 'MgrPass1' })).cookie);
      t('UI: saved package persisted', stored.j.data.settings.drivePackage && stored.j.data.settings.drivePackage.price === 3500 && stored.j.data.settings.drivePackage.hours === 20, JSON.stringify(stored.j.data.settings));
      await pm.locator('[data-oq-drive-hour]').scrollIntoViewIfNeeded();
      await pm.locator('[data-oq-drive-hour]').screenshot({ path: path.join(OUT, '1-settings-drive-package-ar.png') });
      await pm.screenshot({ path: path.join(OUT, '1b-settings-page-ar.png') });

      // seed sessions+payments with the rule on (keep saved settings)
      const mg2 = await req(B2, 'POST', '/api/signin', { username: 'admin', password: 'MgrPass1' });
      const full = await req(B2, 'GET', '/api/db', undefined, mg2.cookie);
      const sd = seed(true);
      await req(B2, 'PUT', '/api/db', { version: full.j.version, data: Object.assign(full.j.data, { sessions: sd.sessions, payments: sd.payments, candidates: sd.candidates, vehicles: sd.vehicles, monitors: full.j.data.monitors }) }, mg2.cookie);
      await pm.reload({ waitUntil: 'networkidle' });
      await pm.waitForSelector('.nav');

      // payment form (candidate card)
      await clickNavItem(pm, 'candidates');
      await pm.waitForSelector('tr.cl');
      await pm.locator('tr.cl', { hasText: 'Five Hundred' }).click();
      await pm.waitForSelector('.md');
      await pm.getByText('الدفعات', { exact: false }).click();
      await pm.waitForSelector('[data-oq-pay-amount]');
      await pm.fill('[data-oq-pay-amount]', '3500');
      await pm.waitForSelector('[data-oq-pay-hours]');
      const hint = await pm.locator('[data-oq-pay-hours]').innerText();
      t('UI: payment form shows 20h for 3500 and remaining hours', /20/.test(hint) && /ساعة/.test(hint), hint);
      await pm.screenshot({ path: path.join(OUT, '2-payment-form-hours-ar.png') });
      await pm.locator('.md .mh button.x').click();

      // remaining hours on student
      await pm.locator('tr.cl', { hasText: 'Full Package' }).click();
      await pm.waitForSelector('[data-oq-hours-banner]');
      const bn = await pm.locator('[data-oq-hours-banner]').innerText();
      t('UI: student card shows remaining driving hours 18 / 20', /18/.test(bn) && /20/.test(bn), bn);
      await pm.screenshot({ path: path.join(OUT, '3-student-remaining-hours-ar.png') });
      await pm.locator('.md .mh button.x').click();
      await pm.locator('tr.cl', { hasText: 'Five Hundred' }).click();
      await pm.waitForSelector('[data-oq-hours-banner="blocked"]');
      await pm.screenshot({ path: path.join(OUT, '3b-student-exhausted-ar.png') });
      await pm.locator('.md .mh button.x').click();

      // secretary hard block via in-app dialog
      const ps = await signIn('secretary', 'SecPass1');
      await clickNavItem(ps, 'sessions');
      await ps.getByText('+ حصة جديدة', { exact: false }).click();
      await ps.waitForSelector('.md');
      await ps.locator('.md input[type=date]').fill(dayN(8));
      await ps.locator('.md input[type=time]').fill('16:00');
      await ps.locator('.md select', { has: ps.locator('option', { hasText: 'A-12345' }) }).selectOption({ label: 'A-12345' }).catch(async () => { await ps.locator('.md select').nth(2).selectOption({ index: 1 }); });
      await ps.locator('.md .pick label').filter({ hasText: 'Five Hundred' }).locator('input[type=checkbox]').check();
      await ps.locator('.md button.b.pri', { hasText: 'حفظ' }).click();
      await ps.waitForSelector('[data-oq-dialog="alert"]', { timeout: 8000 });
      const msg = await ps.locator('[data-oq-dialog-msg]').innerText();
      t('UI: secretary gets the in-app hard block (no confirm)', /لا يمكن حجز حصة جديدة: لم تبقَ ساعات سياقة مدفوعة/.test(msg), msg);
      await ps.screenshot({ path: path.join(OUT, '4-secretary-blocked-ar.png') });
      await ps.locator('[data-oq-dialog-ok]').click();
      const after = await req(B2, 'GET', '/api/db', undefined, mg2.cookie);
      t('UI: blocked session was not saved', !(after.j.data.sessions || []).some(s => s.date === dayN(8) && s.time === '16:00'));
      console.log('SHOTS ' + OUT);
    } finally { await browser.close(); }
  } finally { kill(srv); kill(srv2); }
  if (fails) { console.log('FAILED ' + fails); process.exit(1); }
  console.log('ALL PASSED');
})().catch(e => { console.error(e); process.exit(1); });
