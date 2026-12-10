from pathlib import Path
import shutil
root=Path('MoneyControl');nested=root/'MoneyControl'
files=[p for p in root.iterdir() if p.is_file()]+list((root/'css').glob('*.css'))+list((root/'js').glob('*.js'))
for p in files:
 dest=nested/p.relative_to(root);dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,dest)
(nested/'assets/images').mkdir(parents=True,exist_ok=True)
p=Path('work/package_redesign.py');s=p.read_text(encoding='utf-8-sig');s=s.replace("if p.is_file():z.write(p,p.as_posix())","if p.is_file() and p.relative_to('MoneyControl').parts[0]!='MoneyControl':z.write(p,p.as_posix())");p.write_text(s,encoding='utf-8')
print('Вложенная копия обновлена без изменения путей страниц.')
