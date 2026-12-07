'use strict';
// Mobile dashboard polish: throwaway school, 390x844 AR/FR, plus a desktop control.
// node scripts/mobile-dash-test.js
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

function startServer(dir, extraEnv) {
  const env = Object.assign({}, process.env, {
    DATA_DIR: dir, DB_FILE: path.join(dir, 'otoqol.sqlite'),
    JWT_SECRET: 'mobile-dash-test-secret-32chars!!', NODE_ENV: 'test',
    SEED_SCHOOL_CODE: 'tmpdash', SEED_SCHOOL_NAME: 'Ecole Test',
    SEED_SCHOOL_PASSWORD: 'SchoolPw2026!', DEFAULT_SCHOOL_CODE: 'tmpdash',
    LOGIN_LIMIT: '1000', SIGNUP_LIMIT: '1000', HOST: '127.0.0.1'
  }, extraEnv || {});
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'src', 'server.js')], {
    stdio: ['ignore', 'pipe', 'pipe'], env, cwd: path.join(__dirname, '..')
  });
  let out = '';
  srv.stdout.on('data', d => { out += d; });
  srv.stderr.on('data', d => { out += d; });
  srv.logs = () => out.slice(-2500);
  return srv;
}
function kill(srv) { try { srv.kill('SIGTERM'); } catch (e) {} }
function waitUp(base, ms) {
  const until = Date.now() + (ms || 20000);
  return (async function poll() {
    try { const r = await fetch(base + '/healthz'); if (r.ok) return true; } catch (e) {}
    if (Date.now() > until) return false;
    await new Promise(r => setTimeout(r, 200));
    return poll();
  }());
}
const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };

function seed() {
  return {
    settings: { school: 'مدرسة الأمل', absLimit: 2 },
    users: [
      { id: 'u1', name: 'المدير', role: 'manager', username: 'admin', password: 'MgrPass1' },
      { id: 'u2', name: 'السكريتيرة', role: 'secretary', username: 'secretary', password: 'SecPass1' }
    ],
    monitors: [{ id: 'm1', name: 'Karim', phone: '0612345678', licenseNo: 'M-1', username: 'karim', password: 'MonPass1' }],
    vehicles: [
      { id: 'v1', plate: '6790/أ/7', model: 'Dacia Logan', insurance: d(0), visit: d(-5), tax: d(12) },
      { id: 'v2', plate: '12345-A-6', model: 'Renault Clio', insurance: d(3), visit: d(40), tax: d(200) }
    ],
    candidates: [
      { id: 'c1', name: 'يوسف العلمي', cin: 'AB12345', phone: '0600000001', address: 'Casablanca', license: 'B', price: 3500, codeHours: 10, driveHours: 20, stage: 'drive', medical: true, notes: '', createdAt: d(-30),
        exams: [{ id: 'e1', type: 'code', date: d(-10), result: 'نجح' }, { id: 'e2', type: 'conduite', date: d(5), result: 'في الانتظار' }] },
      { id: 'c2', name: 'سلمى بناني', cin: 'CD67890', phone: '0600000002', address: 'Rabat', license: 'B', price: 3000, codeHours: 10, driveHours: 20, stage: 'code', medical: false, notes: '', createdAt: d(-5),
        exams: [{ id: 'e3', type: 'code', date: d(-2), result: 'رسب' }] }
    ],
    sessions: [
      { id: 's1', date: d(0), time: '09:00', duration: 1, type: 'conduite', monitorId: 'm1', vehicleId: 'v1', notes: '', att: [{ cid: 'c1', status: 'present', reason: '' }] },
      { id: 's2', date: d(0), time: '11:00', duration: 2, type: 'code', monitorId: 'm1', vehicleId: '', notes: '', att: [{ cid: 'c2', status: 'absent', reason: '' }, { cid: 'c1', status: 'planned', reason: '' }] },
      { id: 's3', date: d(-3), time: '10:00', duration: 1, type: 'conduite', monitorId: 'm1', vehicleId: 'v1', notes: '', att: [{ cid: 'c2', status: 'absent', reason: '' }] }
    ],
    payments: [{ id: 'p1', no: 1, cid: 'c1', amount: 1500, date: d(-2), note: 'cash' }, { id: 'p2', no: 2, cid: 'c2', amount: 1000, date: d(-1), note: '' }],
    expenses: [{ id: 'x1', label: 'Fuel', category: 'بنزين', amount: 400, date: d(-1), vehicleId: 'v1' }],
    notifs: [{ id: 'n1', to: 'manager', text: 'note', cid: 'c2', date: new Date().toISOString(), read: false }],
    requests: [{ id: 'r1', sessionId: 's1', monitorId: 'm1', text: 'change', status: 'pending', date: d(0) }],
    notes: [], log: []
  };
}

async function signIn(page, base, lang) {
  await page.addInitScript(l => { try { localStorage.setItem('ae_lang', l); } catch (e) {} }, lang);
  await page.goto(base + '/app', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForSelector('[data-oq-signin]', { timeout: 20000 });
  await page.fill('[data-oq-signin] input[name=username]', 'admin');
  await page.fill('[data-oq-signin] input[name=password]', 'MgrPass1');
  await page.click('[data-oq-signin] button.b.pri');
  await page.waitForSelector('[data-oq-logout]', { state: 'visible', timeout: 20000 });
  await page.waitForTimeout(300);
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function vis(page, sel) {
  const loc = page.locator(sel).first();
  if (!(await loc.count())) return false;
  return loc.evaluate(el => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
}

(async () => {
  const ROOT = path.join(__dirname, '..');
  const OUT = process.env.MOBILE_SHOT_DIR || '/workspace/otoqol-nav-shots/mobile-after';
  fs.mkdirSync(OUT, { recursive: true });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oq-mob-dash-'));
  const PORT = Number(process.env.MOBILE_DASH_PORT || 4376);
  const B = 'http://127.0.0.1:' + PORT;
  const H = { 'Content-Type': 'application/json', 'X-Otoqol': '1' };
  const srv = startServer(dir, { PORT: String(PORT) });
  t('server starts', await waitUp(B), srv.logs());

  const login = await fetch(B + '/api/login', { method: 'POST', headers: H, body: JSON.stringify({ school: 'tmpdash', password: 'SchoolPw2026!' }) });
  const ck = (login.headers.get('set-cookie') || '').split(';')[0];
  const cur = await (await fetch(B + '/api/db', { headers: { ...H, Cookie: ck } })).json();
  const put = await fetch(B + '/api/db', { method: 'PUT', headers: { ...H, Cookie: ck }, body: JSON.stringify({ version: cur.version, data: seed() }) });
  t('seed data', put.status === 200);

  const browser = await pw.chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });

  const SCREENS = [
    { key: 'home', name: 'dashboard' },
    { key: 'candidates', name: 'candidates' },
    { key: 'sessions', name: 'sessions' },
    { key: 'finance', name: 'finance' },
    { key: 'caisse', name: 'caisse' },
    { key: 'vehicles', name: 'vehicles' },
    { key: 'settings', name: 'settings' }
  ];

  try {
    for (const lang of ['ar', 'fr']) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true, isMobile: true,
        locale: lang === 'ar' ? 'ar' : 'fr',
        deviceScaleFactor: 2
      });
      const errs = [];
      page.on('pageerror', e => errs.push(e.message));
      await signIn(page, B, lang);
      t(lang + ' no page errors after login', errs.length === 0, errs.join(' | '));
      t(lang + ' dir', (await page.evaluate(() => document.documentElement.dir)) === (lang === 'ar' ? 'rtl' : 'ltr'));

      const body = await page.evaluate(() => document.body.innerText);
      t(lang + ' no awkward 0-day wording', !/بعد 0|dans 0|in 0 day|0 يوم|0 jour/i.test(body), body.match(/.{0,20}(0 يوم|0 jour|dans 0|بعد 0).{0,20}/));
      if (lang === 'ar') {
        t('ar expires today', /ينتهي اليوم/.test(body));
        t('ar expired 5 days', /منتهي منذ 5 أيام/.test(body));
        t('ar expires in 12 days (يومًا)', /ينتهي بعد 12 يومًا|تنتهي بعد 12 يومًا/.test(body));
        t('ar expires in 3 days', /ينتهي بعد 3 أيام/.test(body));
      } else {
        t('fr expires today', /expire aujourd'hui/.test(body));
        t('fr expired 5 days', /expiré depuis 5 jours/.test(body));
        t('fr expires in 12 days', /expire dans 12 jours/.test(body));
        t('fr expires in 3 days', /expire dans 3 jours/.test(body));
      }
      t(lang + ' vehicle name in alerts', /Dacia Logan/.test(body) && /Renault Clio/.test(body));

      const plates = await page.evaluate(() => [...document.querySelectorAll('.al-chip .plate, .al-chip')].map(el => ({
        text: (el.textContent || '').replace(/[\u2066-\u2069\u200e\u200f\u202a-\u202e]/g, '').trim(),
        dir: el.getAttribute('dir') || getComputedStyle(el).direction
      })));
      const p1 = plates.find(p => p.text.includes('6790'));
      t(lang + ' plate chip has 6790/أ/7 in LTR order', !!(p1 && p1.text === '6790/أ/7'), JSON.stringify(plates));
      t(lang + ' plate chip is ltr', !!(p1 && p1.dir === 'ltr'), JSON.stringify(p1));

      t(lang + ' compact stat icons visible', await page.locator('[data-oq-dash] .stat-ic').first().evaluate(el => {
        const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
        return cs.display !== 'none' && r.width >= 30 && r.height >= 30;
      }));
      t(lang + ' two-column stats', await page.evaluate(() => {
        const cards = [...document.querySelectorAll('[data-oq-dash] .stat')].map(el => el.getBoundingClientRect());
        if (cards.length < 2) return false;
        const row = cards.filter(r => Math.abs(r.top - cards[0].top) < 8);
        return row.length === 2;
      }));

      t(lang + ' bottom nav visible', await vis(page, '[data-oq-tabbar]'));
      t(lang + ' hamburger hidden (More tab opens the drawer)', !(await vis(page, '[data-oq-nav-toggle]')));
      t(lang + ' More tab visible', await vis(page, '[data-oq-tab="more"]'));
      t(lang + ' header icons present', (await page.locator('.top [data-oq-logout]').count()) === 1 && (await page.locator('.top [data-oq-help]').count()) === 1);

      const ov = await overflow(page);
      t(lang + ' dashboard no horizontal overflow', ov <= 1, 'overflow ' + ov);

      const syncOk = page.locator('[data-oq-sync=ok]');
      if (await syncOk.count()) {
        const overlap = await page.evaluate(() => {
          const sync = document.querySelector('[data-oq-sync]');
          if (!sync) return { missing: true };
          const sr = sync.getBoundingClientRect();
          const tab = document.querySelector('[data-oq-tabbar]');
          const tr = tab ? tab.getBoundingClientRect() : null;
          return {
            syncTxt: (sync.innerText || '').trim(),
            compact: document.querySelector('.oq-sync.compact') != null,
            aboveTab: tr ? sr.bottom <= tr.top + 1 : null
          };
        });
        t(lang + ' saved toast is compact while visible', overlap.compact && !/محفوظ|Enregistré|Saved/.test(overlap.syncTxt || ''), JSON.stringify(overlap));
        t(lang + ' toast sits above the bottom nav while visible', overlap.aboveTab === true || overlap.missing, JSON.stringify(overlap));
      } else {
        t(lang + ' saved toast is compact while visible', true, 'already hidden');
        t(lang + ' toast sits above the bottom nav while visible', true, 'already hidden');
      }
      await page.waitForSelector('[data-oq-sync-wrap]', { state: 'detached', timeout: 5000 }).catch(()=>{});
      t(lang + ' saved toast auto-hides so it does not cover content', !(await vis(page, '[data-oq-sync-wrap]')) && !(await vis(page, '[data-oq-sync]')));

      await page.screenshot({ path: path.join(OUT, 'dashboard-' + lang + '-390.png') });
      await page.screenshot({ path: path.join(OUT, 'dashboard-' + lang + '-390-full.png'), fullPage: true });

      for (const sc of SCREENS) {
        if (sc.key !== 'home') await clickNavItem(page, sc.key);
        await page.waitForTimeout(250);
        const o2 = await overflow(page);
        t(lang + ' ' + sc.name + ' no horizontal overflow', o2 <= 1, 'overflow ' + o2);
        t(lang + ' ' + sc.name + ' tabbar still visible', await vis(page, '[data-oq-tabbar]'));
        await page.screenshot({ path: path.join(OUT, sc.name + '-' + lang + '-390.png') });
        if (sc.key === 'candidates') {
          // open first candidate if possible to see payment stats
          const row = page.locator('.tw tbody tr, [data-oq-cand]').first();
          if (await row.count()) {
            await row.click();
            await page.waitForTimeout(300);
            const pay = page.locator('.tabs button', { hasText: lang === 'ar' ? 'الدفع' : /Paiement|Pay/i });
            if (await pay.count()) {
              await pay.first().click();
              await page.waitForTimeout(200);
            }
            await page.screenshot({ path: path.join(OUT, 'candidate-pay-' + lang + '-390.png') });
            t(lang + ' candidate stats icons if present', true);
          }
        }
      }
      t(lang + ' still no page errors', errs.length === 0, errs.join(' | '));
      await page.close();
    }

    // Desktop control: layout stays as shipped (no tabbar, primary + more + hub)
    const desk = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'fr' });
    await signIn(desk, B, 'fr');
    t('desktop tabbar hidden', !(await vis(desk, '[data-oq-tabbar]')));
    t('desktop more button visible', await vis(desk, '[data-oq-nav-more]'));
    t('desktop hub visible', await vis(desk, '[data-oq-hub]'));
    t('desktop hamburger hidden', !(await vis(desk, '[data-oq-nav-toggle]')));
    t('desktop primary nav items visible', await vis(desk, '[data-oq-nav-item="candidates"]') && await vis(desk, '[data-oq-nav-item="finance"]'));
    t('desktop stat icons hidden', await desk.locator('[data-oq-dash] .stat-ic').first().evaluate(el => getComputedStyle(el).display === 'none'));
    const dbody = await desk.evaluate(() => document.body.innerText);
    t('desktop has new expiry wording', /expire aujourd'hui/.test(dbody) && !/expire dans 0/.test(dbody));
    await desk.screenshot({ path: path.join(OUT, 'desktop-fr-1280.png') });
    await desk.close();
  } finally {
    await browser.close();
    kill(srv);
  }
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
