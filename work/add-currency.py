from pathlib import Path
root = Path(__file__).resolve().parents[1] / 'MoneyControl'
path = root / 'index.html'
html = path.read_text(encoding='utf-8-sig')
html = html.replace('<script src="js/app.js">', '<script src="js/currency.js"></script><script src="js/app.js">')
old = '<div class="form-grid"><label>Сумма, ₸<input id="amount"'
new = '<label>Валюта операции<select id="currency"><option value="KZT">KZT — Тенге</option><option value="USD">USD — Доллар США</option><option value="EUR">EUR — Евро</option><option value="RUB">RUB — Российский рубль</option></select></label><div class="form-grid"><label>Сумма в выбранной валюте<input id="amount"'
assert old in html
html = html.replace(old,new)
old = '</label></div><label>Категория<select id="category"'
new = '</label></div><div id="conversion-fields" class="conversion-fields" hidden><label>Курс: тенге за 1 <span id="rate-currency">USD</span><input id="exchange-rate" type="number" min="0.000001" max="1000000" step="0.000001" inputmode="decimal" placeholder="Укажите курс" aria-describedby="rate-help"></label><p id="rate-help">Введите фактический курс вашего банка или обмена. Курс задаётся вручную; последний использованный курс подставляется для новых операций. Проверьте его перед сохранением.</p></div><p id="conversion-preview" class="conversion-preview" role="status" aria-live="polite"></p><label>Категория<select id="category"'
assert old in html
html = html.replace(old,new)
path.write_text(html,encoding='utf-8')
path = root / 'js/transactions.js'
js = path.read_text(encoding='utf-8-sig')
js = js.replace("typeof t.id==='string';", "typeof t.id==='string' && this.validConversion(t);")
js = js.replace("document.getElementById('transaction-dialog').showModal();", "this.openCurrency(t);document.getElementById('transaction-dialog').showModal();")
js = js.replace("${t.demo?' · демо':''}</small>", "${t.demo?' · демо':''}</small>${t.conversion?`<small class=\"conversion-note\">${this.escape(this.conversionNote(t))}</small>`:''}")
js = js.replace('  initTransactions() {', '  initTransactions() {\n    this.initCurrency();')
old = "e.preventDefault();const id=document.getElementById('transaction-id').value;const t="
new = "e.preventDefault();const converted=this.readCurrency();if(!converted){document.getElementById('form-error').textContent='Проверьте сумму и курс: итог в тенге должен быть от 0,01 до 999 999 999 999. Курс — больше нуля, до 6 знаков после запятой.';return;}const id=document.getElementById('transaction-id').value;const t="
assert old in js
js = js.replace(old,new)
js = js.replace("amount:Number(document.getElementById('amount').value),category:", "...converted,category:")
js = js.replace("const saved=this.save();this.render();document.getElementById('transaction-dialog').close();", "const saved=this.save();this.rememberRate(t.conversion);this.render();document.getElementById('transaction-dialog').close();")
path.write_text(js,encoding='utf-8')
path = root / 'js/features.js'
js = path.read_text(encoding='utf-8-sig')
js = js.replace(".toLocaleDateString('ru-RU')}</small></div><b class=", ".toLocaleDateString('ru-RU')}</small>${t.conversion?`<small>${this.escape(this.conversionNote(t))}</small>`:''}</div><b class=")
js = js.replace("['Дата','Тип','Категория','Описание','Сумма, ₸']", "['Дата','Тип','Категория','Описание','Сумма, ₸','Исходная сумма','Валюта','Курс, ₸ за 1 ед.']")
js = js.replace("t.amount.toFixed(2).replace('.',',')])", "t.amount.toFixed(2).replace('.',','),(t.conversion?t.conversion.amount:t.amount).toFixed(2).replace('.',','),t.conversion?t.conversion.currency:'KZT',String(t.conversion?t.conversion.rate:1).replace('.',',')])")
path.write_text(js,encoding='utf-8')
path = root / 'css/theme.css'
with path.open('a',encoding='utf-8') as f:
    f.write('''\n/* Currency entry keeps the saved KZT total visible before confirmation. */
.conversion-fields{padding:0 15px 13px;border:1px solid var(--line);border-radius:12px;background:var(--surface);margin-top:16px}
.conversion-fields label{display:block}.conversion-fields input{display:block;margin-top:8px}
.conversion-fields p{font-size:11px;margin:0}
.conversion-preview{padding:12px 15px;border-radius:9px;background:var(--surface);color:var(--ink);font-size:12px;font-weight:600;margin:16px 0}
.transaction-name .conversion-note{display:block;max-width:240px;overflow-wrap:anywhere;color:var(--muted);font-size:10px}
''')
