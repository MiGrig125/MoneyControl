from pathlib import Path
import shutil,zipfile
r=Path('MoneyControl')
p=r/'js/analytics.js';s=p.read_text(encoding='utf-8-sig').replace("['#4765de','#6c92ea','#82c3c0','#a3b3db','#d9ab79','#c49dd5','#df98a8','#9facbf']","['#557a64','#89a385','#9bbcb0','#b8c6a0','#c8ad80','#ac9ab1','#ce9d95','#9cabb1']");p.write_text(s,encoding='utf-8')
p=r/'README.md';s=p.read_text(encoding='utf-8-sig');s=s.replace('## Что нового','## Обновление оформления и кабинета\n- Минималистичная монограмма M и SVG-favicon для вкладки браузера.\n- Спокойная палитра шалфея, плавное появление карточек и диалогов, реакции на наведение. Учитывается системное уменьшение движения.\n- Раздел «Личный кабинет»: имя, мотивация, цвет аватара, количество операций и целей, отключение анимаций.\n- Профиль хранится отдельно в LocalStorage под ключом moneycontrol.profile.v1; в JSON-копию финансов не включается. Профиль локальный, без серверной авторизации и синхронизации.\n\n## Что нового',1);p.write_text(s,encoding='utf-8')
p=r/'TESTING.md';s=p.read_text(encoding='utf-8-sig');s+='\n\n## Проверка кабинета и оформления — 05.11.2026\nEdge/Playwright: 9 разделов без ошибок JavaScript; имя и инициалы сохраняются после перезагрузки; выбор цвета аватара; отключение анимаций; системный prefers-reduced-motion. При ширине 390 px горизонтального переполнения нет. Сохранены снимки кабинета 1440 px и 390 px.\n';p.write_text(s,encoding='utf-8')
files=[p for p in r.rglob('*') if p.is_file() and 'MoneyControl' not in p.relative_to(r).parts]
for p in files:
 dest=r/'MoneyControl'/p.relative_to(r);dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,dest)
with zipfile.ZipFile('MoneyControl.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in files:z.write(p,p.as_posix())
print('Updated both copies and MoneyControl.zip:',len(files),'files')
