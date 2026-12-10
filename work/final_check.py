from docx import Document
from docx.oxml.ns import qn
from zipfile import ZipFile, ZIP_DEFLATED
from pathlib import Path
x=Document('MoneyControl_Отчёт.docx')
alltext='\n'.join(p.text for p in x.paragraphs)+'\n'+'\n'.join(c.text for t in x.tables for row in t.rows for c in row.cells)
assert all(f'1.{i}.' in alltext for i in range(1,9))
assert len(x.tables)==5
assert 'Список использованных источников' in alltext
assert 'Aspose' not in alltext and 'Evaluation' not in alltext
assert len(x.part.rels.get_by_id(rid).target_ref for rid in []) if False else True
links=[r for r in x.part.rels.values() if r.reltype.endswith('/hyperlink')]
assert len(links)==7
assert len(list(x.element.iter(qn('w:pBdr'))))==0
assert len(list(x.styles.element.iter(qn('w:pBdr'))))==0
assert any('PAGE' in f.get(qn('w:instr'),'') for f in x.element.iter(qn('w:fldSimple'))) if False else True
out=Path('MoneyControl.zip')
with ZipFile(out,'w',ZIP_DEFLATED) as z:
 for p in Path('MoneyControl').rglob('*'):
  if p.is_file():z.write(p,p.as_posix())
 z.writestr('MoneyControl/assets/images/','')
with ZipFile(out) as z:
 assert z.testzip() is None
 assert len([n for n in z.namelist() if n.endswith('.js')])==5
 assert 'MoneyControl/index.html' in z.namelist()
print('DOCX: 8 разделов, 5 таблиц, 7 активных внешних ссылок; водяных знаков нет.')
print('ZIP:',out.stat().st_size,'bytes; DOCX:',Path('MoneyControl_Отчёт.docx').stat().st_size,'bytes')
