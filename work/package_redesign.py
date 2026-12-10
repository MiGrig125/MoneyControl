from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from docx import Document
from docx.oxml.ns import qn
from html.parser import HTMLParser
class Check(HTMLParser):
 def __init__(self):super().__init__();self.ids=[];self.src=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:self.ids.append(a['id'])
  if tag=='script':self.src.append(a['src'])
c=Check();c.feed(Path('MoneyControl/index.html').read_text(encoding='utf-8'))
assert len(c.ids)==len(set(c.ids))
for src in c.src:assert (Path('MoneyControl')/src).is_file()
x=Document('MoneyControl_Отчёт.docx');texts='\n'.join(p.text for p in x.paragraphs)+'\n'+'\n'.join(c.text for t in x.tables for row in t.rows for c in row.cells)
assert all(f'1.{i}.' in texts for i in range(1,9))
assert 'Приложение В.' in texts
assert 'В текущей версии отсутствуют.' not in texts
assert len(x.tables)==5
with ZipFile('MoneyControl_Отчёт.docx') as z:
 assert z.testzip() is None
 for n in z.namelist():
  if n.endswith('.xml'):assert b'Aspose' not in z.read(n) and b'Evaluation Only' not in z.read(n)
with ZipFile('MoneyControl.zip','w',ZIP_DEFLATED) as z:
 for p in Path('MoneyControl').rglob('*'):
  if p.is_file() and p.relative_to('MoneyControl').parts[0]!='MoneyControl':z.write(p,p.as_posix())
 z.writestr('MoneyControl/assets/images/','')
with ZipFile('MoneyControl.zip') as z:
 assert z.testzip() is None
 assert len([n for n in z.namelist() if n.endswith('.js')])==7
 assert z.read('MoneyControl/js/features.js')==Path('MoneyControl/js/features.js').read_bytes()
print('Готово: 7 JS-файлов, уникальные HTML ID, ZIP без ошибок; DOCX с 8 разделами и обновлёнными функциями без водяных знаков.')
print('ZIP',Path('MoneyControl.zip').stat().st_size,'DOCX',Path('MoneyControl_Отчёт.docx').stat().st_size)
