from pathlib import Path
from zipfile import ZipFile
from lxml import etree
from pypdf import PdfReader
from docx import Document
from docx.oxml.ns import qn
import json
import re

root = Path(__file__).parent
path = root.parent / "MoneyControl_Competition_Report.docx"
document = Document(path)
section = document.sections[0]
margins = [section.left_margin.mm, section.right_margin.mm, section.top_margin.mm, section.bottom_margin.mm]
assert [round(v) for v in margins] == [25, 18, 20, 25]
assert [round(section.page_width.mm), round(section.page_height.mm)] == [210, 297]
assert section.different_first_page_header_footer
style = document.styles['Normal']
assert style.font.name == "Times New Roman" and style.font.size.pt == 14
assert round(style.paragraph_format.first_line_indent.cm, 2) == 1.25
assert style.paragraph_format.line_spacing == 1
assert len(document.tables) == 1 and len(document.tables[0].rows) == 7
assert len(document.inline_shapes) == 1
sources = json.loads((root / "sources.json").read_text(encoding="utf-8"))
with ZipFile(path) as arc:
    assert arc.testzip() is None
    main = arc.read("word/document.xml")
    assert "Aspose".encode() not in main
    names = [n for n in arc.namelist() if n.startswith("word/media/")]
    assert len(names) == 1
    assert arc.read(names[0]) == (Path.home() / "Downloads" / "20240816213846!AUES_logo.png").read_bytes()
    refs = etree.fromstring(arc.read("word/_rels/document.xml.rels"))
    targets = {r.get("Target") for r in refs if (r.get("Type") or "").endswith("/hyperlink")}
    assert targets == {r[1] for r in sources if r[1]}
    xml = etree.fromstring(main)
    visible = "\n".join(t.text or "" for t in xml.iter(qn("w:t")))
    citations = [int(i) for i in re.findall(r"\[(\d+)\]", visible)]
    first = list(dict.fromkeys(citations))
    assert first == list(range(1, len(sources) + 1)), first
    cached = []
    for p in document.paragraphs:
        if p.style.name == 'Report Contents':
            cached.append((p.runs[0].text.strip(), p.runs[-2].text))
    expected = json.loads((root / 'toc_pages.json').read_text(encoding='utf-8'))
    assert cached == [(k, str(v)) for k, v in expected.items()]
    for i in range(1, len(document.tables[0].rows[0].cells)+1):
        cell = document.tables[0].cell(0,i-1)
        assert cell._tc.find('.//' + qn('w:bottom')).get(qn('w:val')) == 'double'
pdf = PdfReader(root / "preview" / "report-preview.pdf")
assert len(pdf.pages) == 8
print(f"Verified: A4, margins, typography, embedded original logo, 18 ordered citations, "
      f"16 external hyperlinks, 15 TOC entries, table header and {len(pdf.pages)} rendered pages.")
