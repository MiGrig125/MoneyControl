from zipfile import ZipFile
from lxml import etree
z=ZipFile('MoneyControl_Отчёт.docx')
for f in ['word/document.xml','word/styles.xml']:
 r=etree.fromstring(z.read(f));print(f, len(r.findall('.//{http://schemas.openxmlformats.org/wordprocessingml/2006/main}pBdr')))
import importlib.util
for x in ['pypdf','pypdfium2','pdfplumber']:print(x, bool(importlib.util.find_spec(x)))
