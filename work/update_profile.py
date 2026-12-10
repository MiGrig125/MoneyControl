from pathlib import Path
r=Path('MoneyControl')
p=r/'index.html';s=p.read_text(encoding='utf-8-sig')
s=s.replace('<link rel="stylesheet"', '<meta name="theme-color" content="#224b42"><link rel="icon" type="image/svg+xml" href="assets/favicon.svg"><link rel="stylesheet"',1)
s=s.replace('<span class="brand-icon"><span data-icon="chart"></span></span>','<span class="brand-icon"><img src="assets/favicon.svg" width="36" height="36" alt=""></span>')
s=s.replace('<a href="#settings" data-page="settings"','<a href="#account" data-page="account" title="Личный кабинет"><span data-icon="user"></span><span>Личный кабинет</span></a>\n<a href="#settings" data-page="settings"',1)
s=s.replace('<div class="profile"><span>Я</span><div><b>Личный кабинет</b><small>Локальный профиль · KZT</small></div></div>','<a href="#account" class="profile"><span data-profile-initial>Я</span><div><b data-profile-name>Личный кабинет</b><small>Локальный профиль · KZT</small></div></a>')
s=s.replace('<span class="avatar">Я</span>','<a href="#account" class="avatar" data-profile-initial aria-label="Открыть личный кабинет">Я</a>')
account='''<section data-view="account" class="account-layout">
<article class="card account-summary"><div class="account-cover"><span class="eyebrow">ВАШЕ ПРОСТРАНСТВО</span><span data-icon="spark"></span></div><div class="account-avatar" data-profile-initial>Я</div><h2 data-profile-name>Мой профиль</h2><p id="profile-caption">Личный финансовый маршрут</p><span class="account-tag"><i class="dot income"></i> Локальный профиль</span><div class="account-metrics"><div><strong id="account-transactions">0</strong><span>операций</span></div><div><strong id="account-goals">0</strong><span>целей</span></div></div><a href="#settings" class="secondary"><span data-icon="shield"></span> Резервные копии</a><p class="disclaimer">Профиль и финансы хранятся в этом браузере. Вход по паролю и синхронизация между устройствами не подключены.</p></article>
<article class="card account-editor"><div class="card-heading"><div><div class="eyebrow">ПУСТЬ БУДЕТ ПО-ВАШЕМУ</div><h2>Настройки профиля</h2><p>Небольшие детали, которые делают кабинет вашим.</p></div><span class="card-icon" data-icon="user"></span></div><form id="profile-form"><label>Как вас называть<input id="profile-name" maxlength="50" placeholder="Ваше имя" autocomplete="given-name" required></label><label>Ваша финансовая мотивация<input id="profile-motto" maxlength="100" placeholder="Например, больше свободы для важного"></label><fieldset class="avatar-picker"><legend>Цвет аватара</legend><label><input type="radio" name="avatar-color" value="sage" checked><span class="swatch sage">Аа</span><span class="sr-only">Шалфей</span></label><label><input type="radio" name="avatar-color" value="sand"><span class="swatch sand">Аа</span><span class="sr-only">Песочный</span></label><label><input type="radio" name="avatar-color" value="slate"><span class="swatch slate">Аа</span><span class="sr-only">Графитовый</span></label></fieldset><label class="motion-setting"><input id="profile-motion" type="checkbox"><span>Плавные анимации<small>Мягкое появление карточек и переходы</small></span></label><div class="profile-form-footer"><span id="profile-status" role="status"></span><button class="primary" type="submit"><span data-icon="check"></span> Сохранить профиль</button></div></form></article></section>'''
s=s.replace('<footer>',account+'<footer>')
s=s.replace('<script src="js/app.js"></script>','<script src="js/app.js"></script><script src="js/profile.js"></script>')
p.write_text(s,encoding='utf-8')
p=r/'js/app.js';s=p.read_text(encoding='utf-8-sig').replace("pages:{goals:","pages:{account:['Личный кабинет','Ваш профиль, ваши привычки, ваши планы.','Личный кабинет'],goals:")
s=s.replace("['goals','trash','settings']","['goals','trash','settings','account']")
p.write_text(s,encoding='utf-8')
p=r/'js/icons.js';s=p.read_text(encoding='utf-8-sig').replace('paths: {',"paths: {\n    user:'M20 21v-2a6 6 0 0 0-6-6h-4a6 6 0 0 0-6 6v2 M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0',")
p.write_text(s,encoding='utf-8')
(r/'assets/favicon.svg').write_text('''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="#224b42"/><path d="M17 43V22l15 15 15-15v21" fill="none" stroke="#f5f5ed" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>''',encoding='utf-8')
(r/'js/profile.js').write_text(''' 'use strict';
(()=>{
 const key='moneycontrol.profile.v1';
 const defaults={name:'',motto:'',color:'sage',motion:true};
 let profile={...defaults};
 try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&typeof saved==='object')profile={name:typeof saved.name==='string'?saved.name.slice(0,50):'',motto:typeof saved.motto==='string'?saved.motto.slice(0,100):'',color:['sage','sand','slate'].includes(saved.color)?saved.color:'sage',motion:saved.motion!==false};}catch(e){}
 const form=document.getElementById('profile-form');
 const apply=()=>{
  document.querySelectorAll('[data-profile-name]').forEach(el=>el.textContent=profile.name||'Мой профиль');
  const initials=profile.name.trim().split(/\\s+/).slice(0,2).map(s=>Array.from(s)[0]||'').join('').toLocaleUpperCase('ru')||'Я';
  document.querySelectorAll('[data-profile-initial]').forEach(el=>el.textContent=initials);
  document.getElementById('profile-caption').textContent=profile.motto||'Личный финансовый маршрут';
  document.body.dataset.avatar=profile.color;document.body.classList.toggle('motion-off',!profile.motion);
  document.getElementById('account-transactions').textContent=MC.state.transactions.length;
  document.getElementById('account-goals').textContent=(MC.state.goals||[]).length;
 };
 document.getElementById('profile-name').value=profile.name;
 document.getElementById('profile-motto').value=profile.motto;
 form.querySelector('[value="'+profile.color+'"]').checked=true;
 document.getElementById('profile-motion').checked=profile.motion;
 form.addEventListener('submit',e=>{
  e.preventDefault();const name=document.getElementById('profile-name').value.trim();
  if(!name){document.getElementById('profile-name').setCustomValidity('Введите имя');document.getElementById('profile-name').reportValidity();return;}
  profile={name,motto:document.getElementById('profile-motto').value.trim(),color:form.querySelector('[name="avatar-color"]:checked').value,motion:document.getElementById('profile-motion').checked};
  apply();try{localStorage.setItem(key,JSON.stringify(profile));document.getElementById('profile-status').textContent='Изменения сохранены';MC.toast('Профиль обновлён');}catch(e){document.getElementById('profile-status').textContent='Не удалось сохранить. Изменения действуют до закрытия страницы.';}
 });
 document.getElementById('profile-name').addEventListener('input',e=>{e.target.setCustomValidity('');document.getElementById('profile-status').textContent='';});
 window.addEventListener('hashchange',apply);
 const render=MC.render;MC.render=function(){render.call(this);apply();};
 apply();
})();
'''.lstrip(),encoding='utf-8')
