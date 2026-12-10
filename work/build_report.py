from pathlib import Path
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
import re

doc=Document()
s=doc.sections[0]
s.page_width=Cm(21);s.page_height=Cm(29.7)
s.top_margin=Cm(2);s.bottom_margin=Cm(2);s.left_margin=Cm(2.5);s.right_margin=Cm(2)
n=doc.styles['Normal'];n.font.name='Times New Roman';n.font.size=Pt(12);n.font.color.rgb=RGBColor(0,0,0)
n.paragraph_format.line_spacing=1.2;n.paragraph_format.space_after=Pt(5);n.paragraph_format.first_line_indent=Cm(1)
for name,size in [('Title',24),('Subtitle',14),('Heading 1',15),('Heading 2',13)]:
 st=doc.styles[name];st.font.name='Times New Roman';st.font.size=Pt(size);st.font.color.rgb=RGBColor(0,0,0)
 st.paragraph_format.first_line_indent=Cm(0);st.paragraph_format.space_before=Pt(10);st.paragraph_format.space_after=Pt(6)
 if name.startswith('Heading'):st.font.bold=True
fp=s.footer.paragraphs[0];fp.alignment=WD_ALIGN_PARAGRAPH.CENTER;fp.paragraph_format.first_line_indent=Cm(0)
f=OxmlElement('w:fldSimple');f.set(qn('w:instr'),'PAGE');fp._p.append(f)
doc.core_properties.title='MoneyControl — аналитический отчёт';doc.core_properties.author='Учебная проектная группа'

def p(text):
 para=doc.add_paragraph();para.alignment=WD_ALIGN_PARAGRAPH.JUSTIFY
 # External sources remain active hyperlinks in Word.
 if 'https://' in text:
  para.alignment=WD_ALIGN_PARAGRAPH.LEFT;para.paragraph_format.first_line_indent=Cm(0);para.paragraph_format.line_spacing=1.15
 parts=re.split(r'(https://\S+)',text)
 for part in parts:
  if part.startswith('https://'):
   h=OxmlElement('w:hyperlink');h.set(qn('r:id'),para.part.relate_to(part,RT.HYPERLINK,is_external=True))
   r=OxmlElement('w:r');pr=OxmlElement('w:rPr');c=OxmlElement('w:color');c.set(qn('w:val'),'24478A');pr.append(c)
   u=OxmlElement('w:u');u.set(qn('w:val'),'single');pr.append(u);r.append(pr);t=OxmlElement('w:t');t.text=part;r.append(t);h.append(r);para._p.append(h)
  else:para.add_run(part)
 return para

def table(lines,caption):
 cp=doc.add_paragraph(caption);cp.paragraph_format.first_line_indent=Cm(0);cp.paragraph_format.keep_with_next=True;cp.runs[0].italic=True;cp.runs[0].font.size=Pt(11)
 rows=[[x.strip() for x in line.strip('|').split('|')] for line in lines]
 cols=len(rows[0]);widths={2:[4,12.5],3:[3.6,10.2,2.7],4:[3.1,4.45,4.45,4.5]}[cols]
 if caption.startswith('Таблица 1'):widths=[3.5,6,7]
 tb=doc.add_table(rows=0,cols=cols);tb.alignment=WD_TABLE_ALIGNMENT.CENTER;tb.autofit=False
 for col,w in zip(tb.columns,widths):col.width=Cm(w)
 for ri,row in enumerate(rows):
  cells=tb.add_row().cells
  trpr=tb.rows[-1]._tr.get_or_add_trPr();trpr.append(OxmlElement('w:cantSplit'))
  if ri==0:trpr.append(OxmlElement('w:tblHeader'))
  for ci,text in enumerate(row):
   cell=cells[ci];cell.text=text;cell.width=Cm(widths[ci]);cell.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
   pr=cell._tc.get_or_add_tcPr();bd=OxmlElement('w:tcBorders')
   for edge in ['top','left','bottom','right']:
    e=OxmlElement('w:'+edge);e.set(qn('w:val'),'single');e.set(qn('w:sz'),'5');e.set(qn('w:color'),'D9D9D9');bd.append(e)
   pr.append(bd);mar=OxmlElement('w:tcMar')
   for edge in ['top','left','bottom','right']:
    e=OxmlElement('w:'+edge);e.set(qn('w:w'),'90');e.set(qn('w:type'),'dxa');mar.append(e)
   pr.append(mar);sh=OxmlElement('w:shd');sh.set(qn('w:fill'),'E8EDF4' if ri==0 else ('F7F9FC' if ri%2==0 else 'FFFFFF'));pr.append(sh)
   for para in cell.paragraphs:
    para.paragraph_format.first_line_indent=Cm(0);para.paragraph_format.line_spacing=1.15;para.paragraph_format.space_after=Pt(1);para.paragraph_format.space_before=Pt(1)
    for r in para.runs:r.font.name='Times New Roman';r.font.size=Pt(10 if cols!=3 or caption.startswith('Таблица 3') else 11);r.bold=ri==0

x=doc.add_paragraph('Совместная учебная работа двух студентов');x.alignment=WD_ALIGN_PARAGRAPH.CENTER;x.paragraph_format.first_line_indent=Cm(0)
doc.add_paragraph('\n\n')
x=doc.add_paragraph('Аналитический отчёт\nпо проекту MoneyControl',style='Title');x.alignment=WD_ALIGN_PARAGRAPH.CENTER
x=doc.add_paragraph('MoneyControl — умный контроль финансов',style='Subtitle');x.alignment=WD_ALIGN_PARAGRAPH.CENTER
x=doc.add_paragraph('Этап 1. Предпроектный анализ\nВеб-проект на HTML5, CSS3 и JavaScript');x.alignment=WD_ALIGN_PARAGRAPH.CENTER;x.paragraph_format.first_line_indent=Cm(0)
doc.add_paragraph('\n\n')
p('Работа посвящена обоснованию и разработке локального финансового менеджера. В отчёте определены проблема, аудитория, аналоги, требования и ограничения проекта. Реализованная версия позволяет вручную учитывать операции в тенге, анализировать расходы, задавать месячный лимит и получать подсказки по данным пользователя.')
p('Проект представляет собой учебный инструмент индивидуального учёта. Он не подключается к банковским счетам и не выполняет денежные переводы. Аналитическая часть и описание реализации относятся к одной версии исходного кода.')
x=doc.add_paragraph('2026');x.alignment=WD_ALIGN_PARAGRAPH.CENTER;x.paragraph_format.first_line_indent=Cm(0)
doc.add_page_break()
lines=Path('work/report.md').read_text(encoding='utf-8').splitlines();i=0;caption='';pending_break=False
while i<len(lines):
 line=lines[i].strip()
 if not line:i+=1;continue
 if line=='---':pending_break=True
 elif line.startswith('# '):
  para=doc.add_heading(line[2:],1);para.paragraph_format.page_break_before=pending_break;pending_break=False
 elif line.startswith('## '):
  para=doc.add_heading(line[3:],2);para.paragraph_format.page_break_before=pending_break;pending_break=False
 elif line.startswith('Таблица '):caption=line
 elif line.startswith('|'):
  block=[]
  while i<len(lines) and lines[i].startswith('|'):block.append(lines[i]);i+=1
  table(block,caption)
  if pending_break:
   doc.paragraphs[-1].paragraph_format.page_break_before=True;pending_break=False
  continue
 else:p(line)
 i+=1
for b in list(doc.styles.element.iter(qn('w:pBdr'))): b.getparent().remove(b)
for b in list(doc.element.iter(qn('w:pBdr'))): b.getparent().remove(b)
doc.save('MoneyControl_Отчёт.docx')
print(Path('MoneyControl_Отчёт.docx').resolve())



