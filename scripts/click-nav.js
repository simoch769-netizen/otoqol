'use strict';
/** Open a staff-app nav item whether it is in the desktop primary bar, the More menu, the home hub, or the phone drawer. */
async function clickNavItem(page, key) {
  const btn = page.locator('[data-oq-nav-item="' + key + '"]');
  if (await btn.isVisible()) { await btn.click(); return; }
  const hub = page.locator('[data-oq-hub-item="' + key + '"]');
  if (await hub.isVisible()) { await hub.click(); return; }
  if (key === 'settings' && await page.locator('[data-oq-account]').isVisible()) { await page.locator('[data-oq-account]').click(); return; }
  if (key === 'notifs' && await page.locator('[data-oq-bell]').isVisible()) { await page.locator('[data-oq-bell]').click(); return; }
  const more = page.locator('[data-oq-nav-more]');
  if (await more.isVisible()) {
    await more.click();
    await btn.waitFor({ state: 'visible', timeout: 5000 });
    await btn.click();
    return;
  }
  const toggle = page.locator('[data-oq-nav-toggle]');
  if (await toggle.isVisible()) {
    const cls = (await page.locator('[data-oq-nav]').getAttribute('class')) || '';
    if (!/\bopen\b/.test(cls)) await toggle.click();
    await btn.waitFor({ state: 'visible', timeout: 5000 });
    await btn.click();
    return;
  }
  await btn.click();
}

async function clickNavText(page, text) {
  const btn = page.locator('.nav button[data-oq-nav-item]', { hasText: text });
  if (await btn.isVisible()) { await btn.click(); return; }
  const hub = page.locator('[data-oq-hub] button', { hasText: text });
  if (await hub.isVisible()) { await hub.click(); return; }
  const more = page.locator('[data-oq-nav-more]');
  if (await more.isVisible()) {
    await more.click();
    await btn.waitFor({ state: 'visible', timeout: 5000 });
    await btn.click();
    return;
  }
  const toggle = page.locator('[data-oq-nav-toggle]');
  if (await toggle.isVisible()) {
    const cls = (await page.locator('[data-oq-nav]').getAttribute('class')) || '';
    if (!/\bopen\b/.test(cls)) await toggle.click();
    await btn.waitFor({ state: 'visible', timeout: 5000 });
    await btn.click();
    return;
  }
  await btn.click();
}

module.exports = { clickNavItem, clickNavText };
