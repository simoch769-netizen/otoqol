'use strict';
/** Open a staff-app nav item whether it is in the desktop primary bar, the More menu, the home hub, or the phone sheet. */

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

async function firstInViewport(loc) {
  const n = await loc.count();
  for (let i = 0; i < n; i++) {
    const one = loc.nth(i);
    if (await inViewport(one)) return one;
  }
  return null;
}

async function openPhoneDrawer(page) {
  const sheet = page.locator('[data-oq-more-sheet]');
  if (await inViewport(sheet)) return;
  const moreTab = page.locator('[data-oq-tab="more"]');
  if (await inViewport(moreTab)) {
    await moreTab.click();
    await sheet.waitFor({ state: 'visible', timeout: 5000 });
    return;
  }
  const toggle = page.locator('[data-oq-nav-toggle]');
  if (await inViewport(toggle)) { await toggle.click(); }
}

async function clickNavItem(page, key) {
  const tab = await firstInViewport(page.locator('[data-oq-tab="' + key + '"]'));
  if (tab) { await tab.click(); return; }
  const btnVisible = await firstInViewport(page.locator('[data-oq-nav-item="' + key + '"]'));
  if (btnVisible) { await btnVisible.click(); return; }
  const hub = await firstInViewport(page.locator('[data-oq-hub-item="' + key + '"]'));
  if (hub) { await hub.click(); return; }
  if (key === 'settings' && await inViewport(page.locator('[data-oq-account]'))) { await page.locator('[data-oq-account]').click(); return; }
  if (key === 'notifs' && await inViewport(page.locator('[data-oq-bell]'))) { await page.locator('[data-oq-bell]').click(); return; }
  const more = page.locator('[data-oq-nav-more]');
  if (await inViewport(more)) {
    await more.click();
    const inMore = await firstInViewport(page.locator('[data-oq-nav-item="' + key + '"]'));
    if (inMore) { await inMore.click(); return; }
  }
  await openPhoneDrawer(page);
  const inSheet = await firstInViewport(page.locator('[data-oq-nav-item="' + key + '"]'));
  if (!inSheet) throw new Error('nav item not visible: ' + key);
  await inSheet.click();
}

async function clickNavText(page, text) {
  const btnVisible = await firstInViewport(page.locator('[data-oq-nav-item]', { hasText: text }));
  if (btnVisible) { await btnVisible.click(); return; }
  const hub = await firstInViewport(page.locator('[data-oq-hub] button', { hasText: text }));
  if (hub) { await hub.click(); return; }
  const more = page.locator('[data-oq-nav-more]');
  if (await inViewport(more)) {
    await more.click();
    const inMore = await firstInViewport(page.locator('[data-oq-nav-item]', { hasText: text }));
    if (inMore) { await inMore.click(); return; }
  }
  await openPhoneDrawer(page);
  const inSheet = await firstInViewport(page.locator('[data-oq-nav-item]', { hasText: text }));
  if (!inSheet) throw new Error('nav text not visible: ' + text);
  await inSheet.click();
}

module.exports = { clickNavItem, clickNavText, inViewport, firstInViewport, openPhoneDrawer };
