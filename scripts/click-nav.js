'use strict';
/** Open a staff-app nav item whether it is in the desktop primary bar, the More menu, the home hub, or the phone drawer. */

async function inViewport(loc) {
  if (!(await loc.count())) return false;
  return loc.evaluate(el => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    return r.width > 0 && r.height > 0 && r.right > 2 && r.bottom > 2 && r.left < vw - 2 && r.top < vh - 2;
  }).catch(() => false);
}

async function openPhoneDrawer(page) {
  const nav = page.locator('[data-oq-nav]');
  const cls = (await nav.getAttribute('class')) || '';
  if (/\bopen\b/.test(cls)) return;
  const moreTab = page.locator('[data-oq-tab="more"]');
  if (await inViewport(moreTab)) { await moreTab.click(); return; }
  const toggle = page.locator('[data-oq-nav-toggle]');
  if (await inViewport(toggle)) { await toggle.click(); }
}

async function clickNavItem(page, key) {
  const tab = page.locator('[data-oq-tab="' + key + '"]');
  if (await inViewport(tab)) { await tab.click(); return; }
  const btn = page.locator('[data-oq-nav-item="' + key + '"]');
  if (await inViewport(btn)) { await btn.click(); return; }
  const hub = page.locator('[data-oq-hub-item="' + key + '"]');
  if (await inViewport(hub)) { await hub.click(); return; }
  if (key === 'settings' && await inViewport(page.locator('[data-oq-account]'))) { await page.locator('[data-oq-account]').click(); return; }
  if (key === 'notifs' && await inViewport(page.locator('[data-oq-bell]'))) { await page.locator('[data-oq-bell]').click(); return; }
  const more = page.locator('[data-oq-nav-more]');
  if (await inViewport(more)) {
    await more.click();
    await btn.waitFor({ state: 'visible', timeout: 5000 });
    if (!(await inViewport(btn))) await openPhoneDrawer(page);
    await btn.waitFor({ state: 'visible', timeout: 5000 });
    await btn.click();
    return;
  }
  await openPhoneDrawer(page);
  await btn.waitFor({ state: 'visible', timeout: 5000 });
  await btn.click();
}

async function clickNavText(page, text) {
  const btn = page.locator('.nav button[data-oq-nav-item]', { hasText: text });
  if (await inViewport(btn)) { await btn.click(); return; }
  const hub = page.locator('[data-oq-hub] button', { hasText: text });
  if (await inViewport(hub)) { await hub.click(); return; }
  const more = page.locator('[data-oq-nav-more]');
  if (await inViewport(more)) {
    await more.click();
    await btn.waitFor({ state: 'visible', timeout: 5000 });
    await btn.click();
    return;
  }
  await openPhoneDrawer(page);
  await btn.waitFor({ state: 'visible', timeout: 5000 });
  await btn.click();
}

module.exports = { clickNavItem, clickNavText, inViewport };
