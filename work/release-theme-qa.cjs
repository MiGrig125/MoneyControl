const { chromium } = require('C:/Users/messe/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'msedge', headless:true});
  const context = await browser.newContext({colorScheme:'dark', reducedMotion:'reduce', viewport:{width:1440,height:1000}});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const url = 'file:///C:/Users/messe/OneDrive/Documents/Site/MoneyControl/index.html';
  await page.goto(url);
  const theme = () => page.locator('html').getAttribute('data-theme');
  assert.equal(await theme(), 'dark');
  assert.equal(await page.locator('#theme-toggle').getAttribute('aria-pressed'), 'true');
  const finances = await page.evaluate(() => localStorage.getItem('moneycontrol.v1'));
  await page.locator('#theme-toggle').focus();
  await page.keyboard.press('Enter');
  assert.equal(await theme(), 'light');
  await page.reload();
  assert.equal(await theme(), 'light');
  await page.emulateMedia({colorScheme:'dark'});
  assert.equal(await theme(), 'light');
  await page.locator('#theme-toggle').click();
  await page.reload();
  assert.equal(await theme(), 'dark');
  assert.equal(await page.evaluate(() => localStorage.getItem('moneycontrol.v1')), finances);
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:1000});
    for (const section of ['overview','transactions','analytics','budget','goals','tips','trash','settings','account']) {
      await page.goto(url+'#'+section);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${width}: ${section}`);
      assert.equal(await page.locator('.topbar').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(28, 40, 35)');
      assert.equal(await page.locator('#theme-toggle').isVisible(), true);
    }
  }
  await page.goto(url+'#overview');
  await page.screenshot({path:'work/night-overview.png',fullPage:true});
  await page.locator('#add-transaction').click();
  assert.equal(await page.locator('#transaction-dialog').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(28, 40, 35)');
  await page.screenshot({path:'work/night-dialog.png'});
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'work/night-mobile.png',fullPage:true});
  if (require('node:fs').existsSync('MoneyControl/MoneyControl/index.html')) {
    await page.goto(url.replace('/index.html','/MoneyControl/index.html'));
    assert.equal(await page.locator('#theme-toggle').count(),1);
  }
  const fresh = await browser.newContext({colorScheme:'light'});
  const systemPage = await fresh.newPage();
  await systemPage.goto(url);
  assert.equal(await systemPage.locator('html').getAttribute('data-theme'),'light');
  await systemPage.emulateMedia({colorScheme:'dark'});
  await systemPage.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  const blocked = await browser.newContext({colorScheme:'light'});
  await blocked.addInitScript(() => {
    Storage.prototype.getItem = () => { throw Error('blocked'); };
    Storage.prototype.setItem = () => { throw Error('blocked'); };
  });
  const blockedPage = await blocked.newPage();
  await blockedPage.goto(url);
  await blockedPage.locator('#theme-toggle').click();
  assert.equal(await blockedPage.locator('html').getAttribute('data-theme'),'dark');
  assert.deepEqual(errors, []);
  console.log('PASS: theme persistence, system theme changes, keyboard, blocked storage, financial data preserved, 9 pages at 5 widths, dark dialog, nested copy; no JavaScript errors.');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
