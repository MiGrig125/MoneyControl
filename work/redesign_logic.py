from pathlib import Path
p=Path('MoneyControl/js/transactions.js');s=p.read_text(encoding='utf-8-sig')
s=s.replace("const list=this.state.transactions.filter", "const list=this.state.transactions.filter")
s=s.replace("innerHTML=list.map(t=>", "innerHTML=(location.hash==='#transactions'?list:list.slice(0,6)).map(t=>")
s=s.replace('${this.escape(t.description)}">✎</button>', '${this.escape(t.description)}">${this.icon("edit")}</button>')
s=s.replace('${this.escape(t.description)}">×</button>', '${this.escape(t.description)}">${this.icon("trash")}</button>')
s=s.replace('<td><button class="row-button" data-edit=', '<td><button class="row-button" data-copy="${this.escape(t.id)}" aria-label="Повторить ${this.escape(t.description)}">${this.icon("copy")}</button><button class="row-button" data-edit=')
start=s.index("    document.getElementById('transaction-list').onclick=");end=s.index("    document.getElementById('clear-demo').onclick=",start)
s=s[:start]+'''    document.getElementById('transaction-list').onclick=e=>{
      const edit=e.target.closest('[data-edit]'),del=e.target.closest('[data-delete]'),copy=e.target.closest('[data-copy]');
      if(edit)this.openTransaction(edit.dataset.edit);
      if(copy){this.openTransaction(copy.dataset.copy);document.getElementById('transaction-id').value='';document.getElementById('date').value=this.today();document.getElementById('form-title').textContent='Повторить операцию';}
      if(del&&confirm('Переместить операцию в корзину? Её можно будет восстановить.'))this.moveToTrash([del.dataset.delete]);
    };
'''+s[end:]
s=s.replace('this.state.transactions.push(...restored);','this.state.transactions.push(...restored);\n        const restoredIds=new Set(restored.map(t=>t.id));this.state.trash=this.state.trash.filter(t=>!restoredIds.has(t.id));')
s=s.replace('this.state.transactions=this.state.transactions.filter(t=>!t.demo);\n        const saved=this.save();this.render();\n        this.toast(saved?\'Демонстрационные операции удалены\':\'Примеры удалены только из памяти — сохранение недоступно\');', 'this.moveToTrash(this.state.transactions.filter(t=>t.demo).map(t=>t.id));')
p.write_text(s,encoding='utf-8')
p=Path('MoneyControl/js/app.js');s=p.read_text(encoding='utf-8-sig')
s=s.replace("pages:{overview:","pages:{goals:['Ближе к вашим целям','У каждой мечты может быть понятный финансовый план.','Цели накоплений'],trash:['Ничего важного не потеряется','Верните случайно удалённые операции вместе с их историей.','Корзина'],settings:['Ваши данные — в ваших руках','Сохраняйте резервные копии и переносите историю между устройствами.','Мои данные'],overview:")
s=s.replace("document.getElementById('all-transactions').hidden=page==='transactions';", "document.getElementById('all-transactions').hidden=page==='transactions';document.querySelector('.stats').hidden=['goals','trash','settings'].includes(page);document.querySelector('.period-toolbar').hidden=['goals','trash','settings'].includes(page);document.body.dataset.page=page;document.getElementById('range-form').hidden=this.state.period!=='custom'||['goals','trash','settings'].includes(page);this.renderTransactions();")
s=s.replace("document.getElementById('clear-demo').textContent=this.state.transactions.some(t=>t.demo)?'Убрать демоданные':'Вернуть демоданные';", "document.getElementById('clear-demo').textContent=this.state.transactions.some(t=>t.demo)?'Убрать демоданные':'Вернуть демоданные';this.renderFeatures();const custom=this.state.period==='custom';document.getElementById('range-form').hidden=!custom||['goals','trash','settings'].includes(document.body.dataset.page);if(custom)document.getElementById('period-label').textContent=this.state.range.from.split('-').reverse().join('.')+' — '+this.state.range.to.split('-').reverse().join('.');if(this.state.period==='lastmonth')document.getElementById('period-label').textContent=new Date(this.lastMonth()+'-01T12:00:00').toLocaleDateString('ru-RU',{month:'long',year:'numeric'});")
s=s.replace('this.load();this.initTransactions();','this.load();this.initFeatures();this.initTransactions();')
p.write_text(s,encoding='utf-8')
p=Path('MoneyControl/js/analytics.js');s=p.read_text(encoding='utf-8-sig')
s=s.replace("if(this.state.period==='month') { const days=new Date(Number(this.month().slice(0,4)),Number(this.month().slice(5)),0).getDate();", "if(['month','lastmonth'].includes(this.state.period)) { const month=this.state.period==='lastmonth'?this.lastMonth():this.month();const days=new Date(Number(month.slice(0,4)),Number(month.slice(5)),0).getDate();")
s=s.replace("else { const years=", "else if(this.state.period==='custom'){const months=[...new Set(list.map(t=>t.date.slice(0,7)))].sort();buckets=(months.length?months:[this.state.range.from.slice(0,7)]).map(m=>({label:m.slice(5)+'.'+m.slice(2,4),match:t=>t.date.slice(0,7)===m}));}\n    else { const years=")
s=s.replace('font-size="9" fill="#95a0b5"','font-size="10" fill="#7b88a1"').replace('W=620,H=220','W=660,H=245')
s=s.replace('font-size="${this.money(tot.expense).length>13?12:16}"','font-size="${this.money(tot.expense).length>13?12:17}"')
s=s.replace('<b>${Math.round(c.value/tot.expense*100)}%</b>', '<b>${this.money(c.value)} <small>${Math.round(c.value/tot.expense*100)}%</small></b>')
p.write_text(s,encoding='utf-8')
p=Path('MoneyControl/js/tips.js');s=p.read_text(encoding='utf-8-sig');s=s.replace('${t.icon}</span>', '${this.icon("spark")}</span>');p.write_text(s,encoding='utf-8')
