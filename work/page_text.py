from pypdf import PdfReader
from docx import Document
from docx.oxml.ns import qn
r=PdfReader('work/render/qa.pdf')
for i,p in enumerate(r.pages):
 t=p.extract_text();print(i+1,len(t),t[:80].replace('\n',' / '),t[-100:].replace('\n',' / '))
d=Document('MoneyControl_Отчёт.docx');print('paragraphs',len(list(d.element.iter(qn('w:p')))))
