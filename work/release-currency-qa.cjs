const {chromium} = require('C:/Users/messe/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
(async () => {
 const browser = await chromium.launch({channel:'msedge',headless:true});
 const page = await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog', d=>d.accept());
 await page.goto('file:///C:/Users/messe/OneDrive/Documents/Site/MoneyControl/index.html#transactions');
 const baseline=await page.evaluate(()=>MC.totals(MC.state.transactions).balance);
 async function add(currency,amount,rate,type='income') {
   await page.locator('#add-transaction').click();
   await page.locator('#type').selectOption(type);
   await page.locator('#amount').fill(amount);
   await page.locator('#currency').selectOption(currency);
   if(currency!=='KZT') await page.locator('#exchange-rate').fill(rate);
   await page.locator('#description').fill('QA '+currency);
   const preview=await page.locator('#conversion-preview').innerText();
   await page.locator('#transaction-form .primary').click();
   assert.equal(await page.locator('#transaction-dialog').isVisible(),false);
   return preview;
 }
 assert.match(await add('USD','100','500'),/50\s000/);
 assert.equal(await page.evaluate(()=>MC.totals(MC.state.transactions).balance),baseline+50000);
 await add('EUR','20','550','expense');
 await add('RUB','1000','5.5');
 await add('KZT','123.45');
 await add('USD','0.01','501.5');
 const all = await page.evaluate(()=>MC.state.transactions.filter(t=>t.description.startsWith('QA')));
 assert.deepEqual(all.map(t=>t.amount),[50000,11000,5500,123.45,5.02]);
 const usd=all[0];
 await page.locator(`[data-edit="${usd.id}"]`).click();
 assert.equal(await page.locator('#amount').inputValue(),'100');
 assert.equal(await page.locator('#currency').inputValue(),'USD');
 assert.equal(await page.locator('#exchange-rate').inputValue(),'500');
 await page.locator('#transaction-form .primary').click();
 assert.equal(await page.evaluate(id=>MC.state.transactions.find(t=>t.id===id).amount,usd.id),50000);
 await page.locator(`[data-copy="${usd.id}"]`).click();
 assert.equal(await page.locator('#amount').inputValue(),'100');
 await page.locator('#transaction-form .primary').click();
 assert.equal(await page.evaluate(()=>MC.state.transactions.at(-1).amount),50000);
 await page.reload();
 assert.equal(await page.evaluate(id=>MC.state.transactions.find(t=>t.id===id).conversion.rate,usd.id),500);
 await page.evaluate(id=>MC.moveToTrash([id]),usd.id);
 await page.reload();
 assert.equal(await page.evaluate(id=>MC.state.trash.find(t=>t.id===id).conversion.currency,usd.id),'USD');
 await page.evaluate(id=>MC.restoreTrash([id]),usd.id);
 await page.evaluate(()=>{
   const data=JSON.parse(JSON.stringify(MC.state));
   MC.validateBackup(data);
   data.transactions.find(t=>t.conversion).conversion.rate=-5;
   let rejected=false;try{MC.validateBackup(data)}catch(_){rejected=true}
   if(!rejected)throw Error('Invalid conversion accepted');
 });
 await page.evaluate(async()=>{
   const record = {...MC.state.transactions.find(t=>t.conversion), id:'imported-currency-qa'};
   const backup = {transactions:[record],budgets:{}};
   await MC.importBackup(new File([JSON.stringify(backup)],'test.json',{type:'application/json'}));
   const imported = MC.state.transactions.find(t=>t.id===record.id);
   if(!imported || imported.amount!==record.amount || imported.conversion.rate!==record.conversion.rate)throw Error('Currency import failed');
 });
 const csvPromise=page.waitForEvent('download');
 await page.evaluate(()=>document.getElementById('export-csv').click());
 const csv=await csvPromise;await csv.saveAs('work/currency-export.csv');
 const text=require('node:fs').readFileSync('work/currency-export.csv','utf8');
 assert.match(text,/Исходная сумма/);assert.match(text,/USD/);
 await page.locator('#add-transaction').click();
 await page.locator('#currency').selectOption('USD');
 assert.equal(Number(await page.locator('#exchange-rate').inputValue()),await page.evaluate(()=>MC.autoRates.rates.USD));
 await page.locator('#amount').fill('100');await page.locator('#exchange-rate').fill('0');
 assert.equal(await page.locator('#exchange-rate').evaluate(el=>el.checkValidity()),false);
 await page.locator('#exchange-rate').fill('999999');await page.locator('#amount').fill('999999999999');
 await page.locator('#description').fill('overflow');await page.locator('#transaction-form .primary').click();
 assert.match(await page.locator('#form-error').innerText(),/Проверьте/);
 await page.locator('#amount').fill('100');await page.locator('#exchange-rate').fill('500');
 // Change theme directly while the modal blocks the header button.
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');
 assert.equal(await page.locator('#transaction-dialog').isVisible(),true);
 await page.screenshot({path:'work/currency-desktop.png'});
 for(const width of [320,390,768,1440]) {
   await page.setViewportSize({width,height:900});
   assert.equal(await page.locator('#transaction-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'work/currency-mobile.png'});
 assert.deepEqual(errors,[]);
 console.log('PASS: USD/EUR/RUB/KZT; KZT totals; rounding; edit/copy; persistence; trash/restore; backup validation; CSV metadata; remembered rates; invalid/overflow amounts; responsive dialog.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
