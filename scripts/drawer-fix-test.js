// Drawer hotfix: narrower RTL menu + scroll lock.
// node scripts/drawer-fix-test.js
'use strict';
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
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
    JWT_SECRET: 'drawer-hotfix-test-secret-32chars', NODE_ENV: 'test',
    SEED_SCHOOL_CODE: 'demo', SEED_SCHOOL_NAME: 'Demo',
    SEED_SCHOOL_PASSWORD: 'SchoolPw2026!', DEFAULT_SCHOOL_CODE: 'demo',
    LOGIN_LIMIT: '1000', SIGNUP_LIMIT: '1000', HOST: '127.0.0.1'
  }, extraEnv || {});
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'src', 'server.js')], {
    stdio: ['ignore', 'pipe', 'pipe'], env, cwd: path.join(__dirname, '..')
  });
  let out = '';
  srv.stdout.on('data', d => { out += d; });
  srv.stderr.on('data', d => { out += d; });
  srv.logs = () => out.slice(-2000);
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

async function signIn(page, base) {
  if (!page.url().includes('/app')) await page.goto(base + '/app', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForSelector('[data-oq-signin]', { timeout: 20000 });
  await page.fill('[data-oq-signin] input[name=username]', 'admin');
  await page.fill('[data-oq-signin] input[name=password]', 'SchoolPw2026!');
  await page.click('[data-oq-signin] button.b.pri');
  await page.waitForSelector('[data-oq-logout]', { state: 'visible', timeout: 20000 });
  const setupOk = page.locator('[data-oq-dialog-ok]');
  if (await setupOk.isVisible().catch(() => false)) await setupOk.click();
}

async function makePageTall(page) {
  await page.evaluate(() => {
    const w = document.querySelector('.wrap') || document.body;
    w.style.minHeight = '2400px';
  });
}

async function scrollMetrics(page) {
  return page.evaluate(() => ({
    y: window.scrollY || window.pageYOffset || 0,
    bodyPos: document.body.style.position,
    bodyTop: document.body.style.top,
    bodyOverflow: document.body.style.overflow,
    htmlOverflow: document.documentElement.style.overflow
  }));
}

async function drawerInfo(page, sel) {
  return page.evaluate((s) => {
    const nav = document.querySelector(s);
    const back = document.querySelector('[data-oq-nav-back], .nav-back');
    if (!nav) return null;
    const r = nav.getBoundingClientRect();
    const br = back ? back.getBoundingClientRect() : null;
    const cs = getComputedStyle(nav);
    const bcs = back ? getComputedStyle(back) : null;
    const buttons = [...nav.querySelectorAll('button')].map(b => {
      const br2 = b.getBoundingClientRect();
      return { text: (b.textContent || '').replace(/\s+/g, ' ').trim(), w: br2.width, h: br2.height, wrap: b.scrollHeight > br2.height + 2 };
    });
    return {
      className: nav.className,
      width: r.width,
      left: r.left,
      right: r.right,
      top: r.top,
      height: r.height,
      position: cs.position,
      overflowY: cs.overflowY,
      overscroll: cs.overscrollBehavior || cs.overscrollBehaviorY,
      transform: cs.transform,
      vw: window.innerWidth,
      vh: window.innerHeight,
      backDisplay: bcs ? bcs.display : 'missing',
      backWidth: br ? br.width : 0,
      backHeight: br ? br.height : 0,
      backTouch: bcs ? bcs.touchAction : '',
      buttons
    };
  }, sel);
}

(async () => {
  const ROOT = path.join(__dirname, '..');
  const OUT = process.env.DRAWER_SHOT_DIR || path.join(ROOT, 'screenshots');
  fs.mkdirSync(OUT, { recursive: true });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oq-drawer-'));
  const PORT = Number(process.env.DRAWER_PORT || 4360);
  const B = 'http://127.0.0.1:' + PORT;
  const srv = startServer(dir, { PORT: String(PORT) });
  t('server starts', await waitUp(B), srv.logs());

  const browser = await pw.chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });

  const PHONES = [
    { name: 'phone-390', width: 390, height: 844 },
    { name: 'phone-360', width: 360, height: 740 }
  ];
  const results = {};

  try {
    for (const v of PHONES) {
      const page = await browser.newPage({
        viewport: { width: v.width, height: v.height },
        hasTouch: true,
        isMobile: true,
        locale: 'ar',
        deviceScaleFactor: 2
      });
      const label = v.name;

      await signIn(page, B);
      await makePageTall(page);

      t(label + ' bottom bar is visible', await page.locator('[data-oq-tabbar]').isVisible());
      t(label + ' hamburger stays hidden', await page.locator('[data-oq-nav-toggle]').evaluate(el => getComputedStyle(el).display) === 'none');
      await page.screenshot({ path: path.join(OUT, 'app-drawer-' + label + '.png') });
      t(label + ' more sheet starts closed', await page.locator('[data-oq-more-sheet]').count() === 0);

      await page.evaluate(() => window.scrollTo(0, 280));
      await page.waitForTimeout(100);
      const before = await scrollMetrics(page);
      t(label + ' page is scrollable before open', before.y >= 200, 'scrollY=' + before.y);

      await page.locator('[data-oq-tab="more"]').click();
      await page.waitForSelector('[data-oq-more-sheet]', { state: 'visible', timeout: 8000 });
      const sheetBox = await page.locator('[data-oq-more-sheet]').evaluate(el => {
        const r = el.getBoundingClientRect();
        return { w: r.width, h: r.height, top: r.top };
      });
      t(label + ' more sheet covers the phone width', sheetBox.w >= v.width - 2 && sheetBox.h >= 120, JSON.stringify(sheetBox));
      results[label] = sheetBox;
      const itemH = await page.locator('[data-oq-more-sheet] [data-oq-sheet-item]').first().evaluate(el => el.getBoundingClientRect().height);
      t(label + ' sheet item is at least 44px', itemH >= 44, 'h=' + itemH);
      const backOn = await page.locator('[data-oq-nav-back]').evaluate(el => getComputedStyle(el).display !== 'none');
      t(label + ' backdrop is shown while the sheet is open', backOn);
      const locked = await page.evaluate(() => document.body.style.overflow);
      t(label + ' page scroll is locked while the sheet is open', locked === 'hidden', 'overflow=' + locked);

      await page.mouse.click(Math.floor(v.width / 2), 24);
      await page.waitForTimeout(250);
      t(label + ' backdrop tap closes the sheet', await page.locator('[data-oq-more-sheet]').count() === 0);
      const restored = await scrollMetrics(page);
      t(label + ' closing restores previous scroll position', Math.abs(restored.y - before.y) <= 2, 'restored=' + restored.y + ' expected=' + before.y);

      await page.close();
    }

    // Desktop: drawer behaviour must stay unchanged (no hamburger, no fixed 270px panel)
    const desk = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'ar' });
    await signIn(desk, B);
    const toggleDisplay = await desk.locator('[data-oq-nav-toggle]').evaluate(el => getComputedStyle(el).display);
    t('desktop hides hamburger', toggleDisplay === 'none');
    const dInfo = await drawerInfo(desk, '[data-oq-nav]');
    t('desktop nav is not a fixed full-height drawer', dInfo && dInfo.position !== 'fixed' && dInfo.height < 120, JSON.stringify({ pos: dInfo && dInfo.position, h: dInfo && dInfo.height, w: dInfo && dInfo.width }));
    t('desktop nav is wider than the phone drawer', dInfo && dInfo.width > 500, 'width=' + (dInfo && dInfo.width));
    const backDisplay = await desk.evaluate(() => {
      const b = document.querySelector('[data-oq-nav-back], .nav-back');
      return b ? getComputedStyle(b).display : 'missing';
    });
    t('desktop overlay stays hidden', backDisplay === 'none');
    await desk.screenshot({ path: path.join(OUT, 'app-desktop-1280.png') });
    await desk.close();

    // Also 1024px (still >900)
    const tab = await browser.newPage({ viewport: { width: 1024, height: 768 }, locale: 'ar' });
    await signIn(tab, B);
    const tDisp = await tab.locator('[data-oq-nav-toggle]').evaluate(el => getComputedStyle(el).display);
    t('1024px hides hamburger', tDisp === 'none');
    const tInfo = await drawerInfo(tab, '[data-oq-nav]');
    t('1024px nav is not the phone drawer', tInfo && tInfo.position !== 'fixed' && Math.abs(tInfo.width - 270) > 20, JSON.stringify({ pos: tInfo && tInfo.position, w: tInfo && tInfo.width }));
    await tab.close();

    // Portal: CSS + JS are present in the served file even if we don't have a student session.
    const portalHtml = fs.readFileSync(path.join(ROOT, 'public/portal/index.html'), 'utf8');
    t('portal CSS uses min(270px, 75vw)', portalHtml.includes('width:min(270px,75vw)'));
    t('portal CSS has overscroll-behavior contain', portalHtml.includes('overscroll-behavior:contain'));
    t('portal JS locks body position fixed', portalHtml.includes("body.style.position='fixed'"));
    t('portal overlay has data-oq-nav-back', portalHtml.includes('data-oq-nav-back'));

    console.log('SHOTS ' + OUT);
    console.log('WIDTHS ' + JSON.stringify(results));
  } finally {
    await browser.close();
    kill(srv);
  }
  if (fails) { console.log('FAILED ' + fails); process.exit(1); }
  console.log('ALL PASSED');
})().catch(e => { console.error(e); process.exit(1); });
