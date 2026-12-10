const {chromium} = require('C:/Users/messe/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const url = 'file:///C:/Users/messe/OneDrive/Documents/Site/MoneyControl/index.html#transactions';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1100},reducedMotion:'reduce'});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 const finances=await page.evaluate(()=>localStorage.getItem(MC.key));
 await page.locator('#add-transaction').click();
 for(const code of ['USD','EUR','RUB']) {
  await page.locator('#currency').selectOption(code);
  assert.equal(Number(await page.locator('#exchange-rate').inputValue()),await page.evaluate(code=>MC.autoRates.rates[code],code));
 }
 // Real fetch from a local-file browser: verifies provider availability and CORS.
 await page.locator('#currency').selectOption('USD');
 await page.locator('#refresh-rates').click();
 await page.waitForFunction(()=>!MC.rateLoading);
 assert.equal(await page.evaluate(()=>MC.rateLoadError),false,'live provider request failed');
 console.log('Live provider:',await page.locator('#auto-rate-status').innerText());
 assert.equal(await page.evaluate(()=>localStorage.getItem(MC.key)),finances);
 await page.locator('#type').selectOption('income');
 await page.locator('#amount').fill('100');
 const rate=Number(await page.locator('#exchange-rate').inputValue());
 await page.locator('#description').fill('Автоматический доход USD');
 await page.locator('#transaction-form .primary').click();
 const saved=await page.evaluate(()=>MC.state.transactions.at(-1));
 assert.equal(saved.amount,Math.round(100*rate*100)/100);
 assert.equal(saved.conversion.rate,rate);
 // Hold a refresh while typing a bank rate: a late response must not overwrite it.
 let release;
 let requests=0;
 const gate=new Promise(resolve=>release=resolve);
 const response={result:'success',base_code:'USD',time_last_update_unix:Math.floor(Date.now()/1000),time_next_update_unix:Math.floor(Date.now()/1000)+86400,rates:{USD:1,KZT:500,EUR:.8,RUB:100}};
 await page.route('https://open.er-api.com/**',async route=>{requests++;await gate;await route.fulfill({json:response});});
 await page.locator('#add-transaction').click();
 await page.locator('#currency').selectOption('EUR');
 await page.locator('#refresh-rates').click();
 await page.locator('#exchange-rate').fill('600');
 release();await page.waitForFunction(()=>!MC.rateLoading);
 assert.equal(await page.locator('#exchange-rate').inputValue(),'600');
 assert.match(await page.locator('#auto-rate-status').innerText(),/ваш курс/);
 assert.equal(requests,1);
 await page.locator('#currency').selectOption('RUB');
 assert.equal(await page.locator('#exchange-rate').inputValue(),'5');
 await page.locator('#currency').selectOption('EUR');
 assert.equal(await page.locator('#exchange-rate').inputValue(),'625');
 await page.keyboard.press('Escape');
 await page.locator(`[data-edit="${saved.id}"]`).click();
 assert.equal(Number(await page.locator('#exchange-rate').inputValue()),rate);
 assert.match(await page.locator('#auto-rate-status').innerText(),/сохранённой операции/);
 await page.locator('#transaction-form .primary').click();
 assert.equal(await page.evaluate(id=>MC.state.transactions.find(t=>t.id===id).amount,saved.id),saved.amount);
 // An offline refresh keeps a clearly dated cache and remains usable after reload.
 await page.unroute('https://open.er-api.com/**');
 await page.route('https://open.er-api.com/**',route=>route.abort());
 await page.locator('#add-transaction').click();
 await page.locator('#currency').selectOption('EUR');
 await page.locator('#refresh-rates').click();
 await page.waitForFunction(()=>!MC.rateLoading);
 assert.equal(await page.locator('#exchange-rate').inputValue(),'625');
 assert.match(await page.locator('#auto-rate-status').innerText(),/Не удалось.*сохранённый курс/);
 await page.reload();
 await page.locator('#add-transaction').click();
 await page.locator('#currency').selectOption('USD');
 assert.equal(await page.locator('#exchange-rate').inputValue(),'500');
 // Malformed or incomplete responses are rejected as a whole.
 await page.unroute('https://open.er-api.com/**');
 await page.route('https://open.er-api.com/**',route=>route.fulfill({json:{...response,rates:{USD:1,KZT:999}}}));
 await page.locator('#refresh-rates').click();await page.waitForFunction(()=>!MC.rateLoading);
 assert.equal(await page.locator('#exchange-rate').inputValue(),'500');
 await page.keyboard.press('Escape');
 // Screenshot the actual downloaded rates, rather than fixtures.
 await page.evaluate(()=>{MC.autoRates=MC.rateSnapshot;MC.rateLoadError=false;});
 await page.locator('#add-transaction').click();
 await page.locator('#currency').selectOption('USD');
 await page.locator('#amount').fill('100');
 await page.locator('#description').fill('Доход в долларах');
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');
 await page.screenshot({path:'work/auto-rates-desktop.png'});
 for(const width of [320,390,768,1440]) {
  await page.setViewportSize({width,height:1000});
  assert.equal(await page.locator('#transaction-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
 }
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'work/auto-rates-mobile.png'});
 // A stale cache attempts an update, and an offline first visit uses the bundled snapshot.
 const offline=await browser.newContext({offline:true});
 const offlinePage=await offline.newPage();await offlinePage.goto(url);
 await offlinePage.locator('#add-transaction').click();await offlinePage.locator('#currency').selectOption('EUR');
 assert.ok(Number(await offlinePage.locator('#exchange-rate').inputValue())>0);
 await offlinePage.evaluate(()=>{MC.autoRates.nextUpdate=Date.now()-1;MC.rateLastAttempt=0;return MC.loadExchangeRates();});
 assert.equal(await offlinePage.evaluate(()=>MC.rateLoadError),true);
 const blocked=await browser.newContext();
 await blocked.addInitScript(()=>{Storage.prototype.getItem=()=>{throw Error('blocked')};Storage.prototype.setItem=()=>{throw Error('blocked')};});
 const bp=await blocked.newPage();await bp.goto(url);await bp.locator('#add-transaction').click();await bp.locator('#currency').selectOption('RUB');
 assert.ok(Number(await bp.locator('#exchange-rate').inputValue())>0);
 assert.deepEqual(errors,[]);
 console.log('PASS: real browser fetch; all currencies; automatic totals; cache; offline bundled fallback; manual-input race; frozen saved rates; invalid response; responsive modal; storage blocked.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
