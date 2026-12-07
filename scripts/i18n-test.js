// Crawls every screen in AR/FR/EN with seeded Latin-named data and reports any Arabic text left in FR/EN.
// node scripts/i18n-test.js [baseUrl] [school] [password]
const { clickNavItem } = require('./click-nav');
let pw; try { pw = require('playwright-core'); } catch (e) { pw = require('/tmp/pw/node_modules/playwright-core'); }
const B = process.argv[2] || 'http://localhost:3000', SC = process.argv[3] || 'demo', SP = process.argv[4] || 'Demo2026!';
const SHOTS = __dirname + '/../test-shots/';
const AR = /[\u0600-\u06FF]/;
let fails = 0; const t = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + x : '')); if (!ok) fails++; };
const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const seed = () => ({
  settings: { school: 'Auto Ecole Demo', absLimit: 2 },
  users: [{ id: 'u1', name: 'Samir Director', role: 'manager', username: 'admin', password: 'Staff1234' }, { id: 'u2', name: 'Nadia Secretary', role: 'secretary', username: 'secretary', password: 'Staff1234' }],
  monitors: [{ id: 'm1', name: 'Karim Monitor', phone: '0612345678', licenseNo: 'M-1', username: 'karim', password: 'Staff1234' }],
  vehicles: [{ id: 'v1', plate: '12345-A-6', model: 'Dacia Logan', insurance: d(10), visit: d(-3), tax: d(200) }],
  candidates: [
    { id: 'c1', name: 'Youssef Alami', cin: 'AB12345', phone: '0600000001', address: 'Casablanca', license: 'B', price: 3500, codeHours: 10, driveHours: 20, stage: 'drive', medical: true, notes: '', createdAt: d(-30),
      exams: [{ id: 'e1', type: 'code', date: d(-10), result: 'نجح' }, { id: 'e2', type: 'conduite', date: d(5), result: 'في الانتظار' }] },
    { id: 'c2', name: 'Salma Bennani', cin: 'CD67890', phone: '0600000002', address: 'Rabat', license: 'B', price: 3000, codeHours: 10, driveHours: 20, stage: 'code', medical: false, notes: '', createdAt: d(-5), exams: [{ id: 'e3', type: 'code', date: d(-2), result: 'رسب' }] }],
  sessions: [
    { id: 's1', date: d(0), time: '09:00', duration: 1, type: 'conduite', monitorId: 'm1', vehicleId: 'v1', notes: '', att: [{ cid: 'c1', status: 'present', reason: '' }] },
    { id: 's2', date: d(0), time: '11:00', duration: 2, type: 'code', monitorId: 'm1', vehicleId: '', notes: '', att: [{ cid: 'c2', status: 'absent', reason: 'sick' }, { cid: 'c1', status: 'planned', reason: '' }] },
    { id: 's3', date: d(2), time: '10:00', duration: 1, type: 'conduite', monitorId: 'm1', vehicleId: 'v1', notes: '', att: [{ cid: 'c2', status: 'planned', reason: '' }] },
    { id: 's4', date: d(-3), time: '10:00', duration: 1, type: 'conduite', monitorId: 'm1', vehicleId: 'v1', notes: '', att: [{ cid: 'c2', status: 'absent', reason: '' }] }],
  payments: [{ id: 'p1', no: 1, cid: 'c1', amount: 1500, date: d(-20), note: 'cash' }, { id: 'p2', no: 2, cid: 'c2', amount: 1000, date: d(-1), note: '' }],
  expenses: [{ id: 'x1', label: 'Fuel Logan', category: 'بنزين', amount: 400, date: d(-1), vehicleId: 'v1' }, { id: 'x2', label: 'Rent', category: 'كراء', amount: 2000, date: d(-2), vehicleId: '' }],
  notifs: [{ id: 'n1', to: 'secretary', text: 'note one', cid: 'c2', date: new Date().toISOString(), read: false }, { id: 'n2', to: 'manager', text: 'note two', cid: 'c2', date: new Date().toISOString(), read: false }],
  requests: [{ id: 'r1', sessionId: 's3', monitorId: 'm1', text: 'change to 14:00', status: 'pending', date: d(0) }],
  notes: [{ id: 'nt1', cid: 'c1', monitorId: 'm1', text: 'good driver', date: d(-1) }],
  log: [{ id: 'l1', date: new Date().toISOString(), user: 'admin', text: 'seed' }],
});
async function api(m, u, body, cookie) { const r = await fetch(B + u, { method: m, headers: { 'Content-Type': 'application/json', 'X-Otoqol': '1', Cookie: cookie || '' }, body: body && JSON.stringify(body) }); return { r, j: await r.json().catch(() => null) }; }
// visible text with Arabic, ignoring the language-name option and data we know is Arabic by design (none in seed)
const arabicLeft = page => page.evaluate(() => {
  const AR = /[\u0600-\u06FF]/; const out = new Set();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode; const el = n.parentElement; if (!el || el.closest('option') || el.closest('select') || el.closest('[data-oq-tpl-ar]')) continue;
    const st = getComputedStyle(el); if (st.display === 'none' || st.visibility === 'hidden') continue;
    if (AR.test(n.nodeValue)) out.add(n.nodeValue.trim().slice(0, 80)); }
  document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(i => { if (AR.test(i.placeholder)) out.add('[placeholder] ' + i.placeholder); });
  document.querySelectorAll('[title]').forEach(i => { if (AR.test(i.title)) out.add('[title] ' + i.title); });
  document.querySelectorAll('select:not(.lg) option').forEach(o => { if (AR.test(o.textContent)) out.add('[option] ' + o.textContent); });
  return [...out];
});
(async () => {
  // seed data
  const lg = await api('POST', '/api/login', { school: SC, password: SP }); const cookie = (lg.r.headers.get('set-cookie') || '').split(';')[0];
  const cur = await api('GET', '/api/db', null, cookie);
  const put = await api('PUT', '/api/db', { version: cur.j.version, data: seed() }, cookie); t('seed data', put.r.ok, JSON.stringify(put.j));
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const lang of ['ar', 'fr', 'en']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 820 } }); const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    page.on('dialog', dlg => dlg.dismiss());
    await page.addInitScript(l => { try { localStorage.setItem('ae_lang', l); } catch (e) {} }, lang);
    const leftovers = {}; let scanned = 0; const add = (where, arr) => { scanned++; arr = arr.filter(x => x !== 'مدرسة الديمو'); /* school name = data */ if (lang !== 'ar' && arr.length) leftovers[where] = arr; };
    // landing page (/) in this language
    await page.goto(B + '/'); await page.waitForSelector('a[data-login]');
    t(`[${lang}] landing dir`, (await page.evaluate(() => document.documentElement.dir)) === (lang === 'ar' ? 'rtl' : 'ltr'));
    t(`[${lang}] landing login button`, (await page.locator('header a[data-login]').innerText()).trim() === { ar: 'تسجيل الدخول', fr: 'Connexion', en: 'Log in' }[lang]);
    t(`[${lang}] landing has no pricing`, !/درهم|\bMAD\b|\bDH\b|\bprix\b|tarif|\bprices?\b|pricing/i.test(await page.evaluate(() => document.body.innerText)));
    add('landing', (await arabicLeft(page)).filter(x => !/^(العربية|دليل برنامج تسيير مدرسة السياقة)$/.test(x)));
    t(`[${lang}] landing: no horizontal overflow`, (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1);
    await page.screenshot({ path: SHOTS + `landing-${lang}-desktop.png`, fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    t(`[${lang}] landing mobile: no horizontal overflow`, (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1);
    await page.screenshot({ path: SHOTS + `landing-${lang}-mobile.png`, fullPage: true });
    await page.setViewportSize({ width: 1280, height: 820 });
    await page.goto(B + '/app'); await page.waitForSelector('[data-oq-signin]', { timeout: 30000 });
    t(`[${lang}] dir=${lang === 'ar' ? 'rtl' : 'ltr'}`, (await page.evaluate(() => document.documentElement.dir)) === (lang === 'ar' ? 'rtl' : 'ltr'));
    add('sign-in', await arabicLeft(page)); await page.screenshot({ path: SHOTS + `i18n-${lang}-0-signin.png` });
    const signIn = async (u, p) => { await page.waitForSelector('[data-oq-signin]', { timeout: 30000 });
      await page.fill('[data-oq-signin] input[name=username]', u); await page.fill('[data-oq-signin] input[name=password]', p); await page.click('[data-oq-signin] button.b.pri'); };
    // wrong password: error message on the single screen must be translated too
    await signIn('admin', 'wrong'); await page.waitForSelector('[data-oq-signin] .al.bad'); add('sign-in error', await arabicLeft(page));
    await signIn('admin', 'Staff1234');
    await page.waitForSelector('.nav'); await page.waitForTimeout(300);
    t(`[${lang}] one sign-in goes straight to the app`, (await page.locator('.login').count()) === 0);
    t(`[${lang}] header logout button translated`, (await page.locator('[data-oq-logout]').getAttribute('aria-label') || '').includes({ ar: 'تسجيل الخروج', fr: 'Déconnexion', en: 'Log out' }[lang]));
    const navBtns = page.locator('.nav button[data-oq-nav-item]');
    const navCount = await navBtns.count();
    for (let i = 0; i < navCount; i++) {
      const b = navBtns.nth(i);
      const name = (await b.evaluate(el => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim()));
      const navKey = await b.getAttribute('data-oq-nav-item');
      await clickNavItem(page, navKey); await page.waitForTimeout(150);
      add('page ' + name, await arabicLeft(page));
      const tabs = page.locator('.wrap .tabs button'); const tc = await tabs.count();
      for (let k = 0; k < tc; k++) { await tabs.nth(k).click(); await page.waitForTimeout(100); add('page ' + name + ' / tab ' + (await tabs.nth(k).innerText()).trim(), await arabicLeft(page));
        if (navKey === 'finance' && k === 0) await page.screenshot({ path: SHOTS + `i18n-${lang}-4-finance.png`, fullPage: true }); }
      // open any "add / new" modal on this page (primary buttons in the toolbar), scan it, close it
      const adds = page.locator('.wrap .bar button.b.pri, .wrap > div > .row > button.b.pri');
      if (await adds.count()) { await adds.first().click(); await page.waitForTimeout(150);
        if (await page.locator('.md').count()) { add('page ' + name + ' / new-form', await arabicLeft(page)); await page.locator('.md .mh button.x').click(); } }
      if (navKey === 'home') await page.screenshot({ path: SHOTS + `i18n-${lang}-2-dashboard.png`, fullPage: true });
      if (navKey === 'candidates') { await page.screenshot({ path: SHOTS + `i18n-${lang}-3-candidates.png`, fullPage: true });
        // candidate modal + tabs + receipt
        await page.locator('tr.cl').first().click(); await page.waitForTimeout(200); add('candidate modal', await arabicLeft(page));
        const mt = page.locator('.md .tabs button'); const mc = await mt.count();
        for (let k = 0; k < mc; k++) { await mt.nth(k).click(); await page.waitForTimeout(100); add('candidate modal / tab ' + (await mt.nth(k).innerText()).trim(), await arabicLeft(page)); }
        for (let k = 0; k < mc; k++) { await mt.nth(k).click(); await page.waitForTimeout(100);
          if (await page.locator('button:has-text("🖨")').count()) { await page.screenshot({ path: SHOTS + `i18n-${lang}-5-payments.png` });
            const [pop] = await Promise.all([page.waitForEvent('popup'), page.locator('button:has-text("🖨")').first().click()]);
            await pop.waitForLoadState(); await pop.evaluate(() => { window.print = () => {}; });
            const rt = await pop.evaluate(() => ({ t: document.body.innerText, dir: document.documentElement.dir }));
            await pop.screenshot({ path: SHOTS + `i18n-${lang}-6-receipt.png` });
            if (lang !== 'ar' && AR.test(rt.t)) leftovers['receipt'] = rt.t.split('\n').filter(x => AR.test(x));
            t(`[${lang}] receipt dir`, rt.dir === (lang === 'ar' ? 'rtl' : 'ltr')); await pop.close(); break; } }
        await page.locator('.md .mh button.x').click(); await page.waitForTimeout(100);
      }
    }
    // WhatsApp templates (all modes)
    const msgs = await page.evaluate(uiLang => { const db = JSON.parse(localStorage.autoecole_db_v1); const s = db.sessions[1], c = Object.assign({}, db.candidates[1], { msgLang: uiLang });
      return ['confirm', 'update', 'cancel'].map(m => sessionMsg(db, s, c, m)).concat([absMsg(db, c, s), absMsg(db, c, null)]); }, lang);
    if (lang !== 'ar') { const bad = msgs.filter(m => AR.test(m)); if (bad.length) leftovers['whatsapp'] = bad; } else t('[ar] WhatsApp templates in Arabic', msgs.every(m => AR.test(m)));
    console.log(`--- [${lang}] sample WhatsApp: ` + JSON.stringify(msgs[0]));
    // monitor role
    await page.evaluate(() => OQ.logoutSchool(true)); await page.waitForSelector('[data-oq-signin]', { timeout: 15000 });
    add('sign-in (after logout)', await arabicLeft(page));
    await signIn('karim', 'Staff1234');
    await page.waitForSelector('.nav'); const monBtns = page.locator('.nav button[data-oq-nav-item]'); const mn = await monBtns.count();
    for (let i = 0; i < mn; i++) { const b = monBtns.nth(i); const name = (await b.evaluate(el => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim())); const navKey = await b.getAttribute('data-oq-nav-item'); await clickNavItem(page, navKey); await page.waitForTimeout(150); add('monitor ' + name, await arabicLeft(page));
      const tabs = page.locator('.wrap .tabs button'); const tc = await tabs.count(); for (let k = 0; k < tc; k++) { await tabs.nth(k).click(); await page.waitForTimeout(100); add('monitor ' + name + ' / tab ' + k, await arabicLeft(page)); } }
    // The saved toast hides itself. A small local edit brings it back so the menu can be scanned.
    await page.evaluate(() => {
      const db = JSON.parse(localStorage.autoecole_db_v1);
      db.log = db.log || [];
      db.log.push({ id: 'i18n-sync', date: new Date().toISOString(), user: 'test', text: 'sync-check' });
      OQ.changed(db);
    });
    await page.waitForSelector('[data-oq-sync]', { state: 'visible', timeout: 8000 });
    await page.click('[data-oq-sync]'); add('sync badge', await arabicLeft(page));
    // horizontal overflow check (layout)
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); t(`[${lang}] no horizontal overflow`, ov <= 1, 'overflow ' + ov);
    t(`[${lang}] no page errors`, errs.length === 0, errs.join(' | '));
    t(`[${lang}] no leftover Arabic text (${scanned} screens/modals/tabs scanned)`, lang === 'ar' || Object.keys(leftovers).length === 0, JSON.stringify(leftovers, null, 1));
    await ctx.close();
  }
  await browser.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
