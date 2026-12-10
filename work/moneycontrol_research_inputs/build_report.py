from pathlib import Path
import json
import re
import sys

from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.opc.constants import RELATIONSHIP_TYPE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Mm, Pt, RGBColor

HERE = Path(__file__).parent
WORK = HERE.parent
LOGO = Path.home() / "Downloads" / "20240816213846!AUES_logo.png"
OUTPUT = WORK / "MoneyControl_Competition_Report.docx"
COLORS = {"black": RGBColor(0, 0, 0)}
CONTENT_WIDTH = Mm(167)
CONTENTS_DATA = HERE / "toc_pages.json"


def element(tag, **attributes):
    node = OxmlElement("w:" + tag)
    for key, value in attributes.items():
        node.set(qn("w:" + key), str(value))
    return node


def font_style(style, size, bold=False):
    style.font.name = "Times New Roman"
    style.font.size = Pt(size)
    style.font.color.rgb = COLORS["black"]
    style.font.bold = bold
    style.font.italic = False
    fonts = style._element.get_or_add_rPr().rFonts
    for name in ("ascii", "hAnsi", "eastAsia", "cs"):
        fonts.set(qn("w:" + name), "Times New Roman")
    for name in ("asciiTheme", "hAnsiTheme", "eastAsiaTheme", "cstheme"):
        fonts.attrib.pop(qn("w:" + name), None)
    style._element.get_or_add_rPr().append(element("lang", val="ru-RU"))


def paragraph_style(doc, name, size=14, bold=False, alignment=WD_ALIGN_PARAGRAPH.JUSTIFY,
                    indent=1.25, before=0, after=0, next_paragraph=False):
    styles = doc.styles
    style = styles[name] if name in styles else styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH)
    if name != "Normal":
        style.base_style = styles["Normal"]
    font_style(style, size, bold)
    settings = style.paragraph_format
    settings.alignment = alignment
    settings.first_line_indent = Cm(indent)
    settings.line_spacing = 1.0
    settings.space_before = Pt(before)
    settings.space_after = Pt(after)
    settings.widow_control = True
    settings.keep_together = next_paragraph
    settings.keep_with_next = next_paragraph
    return style


def setup():
    doc = Document()
    section = doc.sections[0]
    section.page_width = Mm(210)
    section.page_height = Mm(297)
    section.left_margin = Mm(25)
    section.right_margin = Mm(18)
    section.top_margin = Mm(20)
    section.bottom_margin = Mm(25)
    section.header_distance = Mm(10)
    section.footer_distance = Mm(16)
    section.different_first_page_header_footer = True
    compatibility = doc.settings._element.find(qn("w:compat"))
    compatibility.insert(0, element("doNotExpandShiftReturn"))
    center = WD_ALIGN_PARAGRAPH.CENTER
    left = WD_ALIGN_PARAGRAPH.LEFT
    paragraph_style(doc, "Normal")
    title = paragraph_style(doc, "Title", bold=True, alignment=center, indent=0, next_paragraph=True)
    properties = title._element.get_or_add_pPr()
    for border in properties.findall(qn("w:pBdr")):
        properties.remove(border)
    paragraph_style(doc, "Heading 1", bold=True, before=12, after=12, next_paragraph=True)
    paragraph_style(doc, "Heading 2", bold=True, before=6, after=6, next_paragraph=True)
    special = paragraph_style(doc, "Report Section", bold=True, alignment=center,
                              indent=0, before=12, after=12, next_paragraph=True)
    special._element.get_or_add_pPr().append(element("outlineLvl", val=0))
    paragraph_style(doc, "Cover Center", alignment=center, indent=0)
    paragraph_style(doc, "Cover Details", indent=0)
    paragraph_style(doc, "Report Table", size=11, alignment=left, indent=0)
    paragraph_style(doc, "Report Caption", alignment=left, indent=0,
                    before=6, after=0, next_paragraph=True)
    paragraph_style(doc, "Report Reference")
    paragraph_style(doc, "Report Contents", alignment=left, indent=0)
    paragraph_style(doc, "Report Page", alignment=center, indent=0)
    footer = section.footer.paragraphs[0]
    footer.style = "Report Page"
    add_field(footer, "PAGE", "2")
    doc.core_properties.title = "Сравнительный анализ MoneyControl и конкурентов"
    doc.core_properties.subject = "Конкурентный анализ веб-приложения личных финансов"
    doc.core_properties.author = "Гуторов Артур"
    doc.core_properties.keywords = "MoneyControl, конкурентный анализ, личные финансы"
    return doc


def add_field(p, instruction, result):
    p.add_run()._r.append(element("fldChar", fldCharType="begin"))
    instr = element("instrText")
    instr.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
    instr.text = " " + instruction + " "
    p.add_run()._r.append(instr)
    p.add_run()._r.append(element("fldChar", fldCharType="separate"))
    p.add_run(result)
    p.add_run()._r.append(element("fldChar", fldCharType="end"))


def cover(doc):
    p = doc.add_paragraph("Некоммерческое акционерное общество\n"
                          "«АЛМАТИНСКИЙ УНИВЕРСИТЕТ ЭНЕРГЕТИКИ И СВЯЗИ\n"
                          "имени Гумарбека Даукеева»", "Cover Center")
    p.paragraph_format.space_after = Pt(21)
    p = doc.add_paragraph(style="Cover Center")
    picture = p.add_run().add_picture(str(LOGO), width=Cm(8.5))
    picture._inline.docPr.set("descr", "Логотип Алматинского университета энергетики и связи")
    p.paragraph_format.space_after = Pt(114)
    p = doc.add_paragraph("Отчёт", "Title")
    p.paragraph_format.space_after = Pt(7)
    p = doc.add_paragraph("Сравнительный анализ MoneyControl и конкурентов", "Title")
    p.paragraph_format.space_after = Pt(86)
    doc.add_paragraph("По дисциплине «Анализировать информацию для определения "
                      "потребности клиента»", "Cover Details")
    doc.add_paragraph("Квалификация 4S06130103 – Разработчик ПО", "Cover Details")
    p = doc.add_paragraph("Выполнил Гуторов Артур\tГруппа КВТ1-24-9", "Cover Details")
    p.paragraph_format.tab_stops.add_tab_stop(Cm(11.2))
    doc.add_paragraph("Проверила Красноженова П. Е.", "Cover Details")
    p = doc.add_paragraph("__________________  «____» __________ 2026 г.", "Cover Details")
    p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p.paragraph_format.space_before = Pt(29)
    p = doc.add_paragraph("Алматы 2026", "Cover Center")
    p.paragraph_format.space_before = Pt(122)


def contents(doc, headings):
    pages = json.loads(CONTENTS_DATA.read_text(encoding="utf-8")) if CONTENTS_DATA.exists() else {}
    p = doc.add_paragraph("Содержание", "Report Section")
    p.paragraph_format.page_break_before = True
    p.paragraph_format.space_before = Pt(0)
    for i, (title, depth) in enumerate(headings):
        p = doc.add_paragraph(style="Report Contents")
        indent = Pt(2) if depth == 2 else Pt(0)
        p.paragraph_format.left_indent = indent
        p.paragraph_format.tab_stops.add_tab_stop(CONTENT_WIDTH - indent, WD_TAB_ALIGNMENT.RIGHT,
                                                  WD_TAB_LEADER.DOTS)
        p.add_run(title + "\t")
        add_field(p, rf"PAGEREF report_section_{i + 1} \h", str(pages.get(title, 3)))


def table(doc, rows):
    doc.add_paragraph("Таблица 1 – Сопоставление функций и условий доступа", "Report Caption")
    grid = doc.add_table(rows=len(rows), cols=len(rows[0]))
    grid.alignment = WD_TABLE_ALIGNMENT.CENTER
    grid.autofit = False
    properties = grid._tbl.tblPr
    borders = element("tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        borders.append(element(edge, val="single", sz=4, color="000000"))
    properties.append(borders)
    margins = element("tblCellMar")
    for edge, amount in (("top", 70), ("bottom", 70), ("left", 80), ("right", 80)):
        margins.append(element(edge, w=amount, type="dxa"))
    properties.append(margins)
    widths = [Mm(mm) for mm in (30, 42, 45, 50)]
    for col, width in zip(grid.columns, widths):
        col.width = width
    for index, (row, data) in enumerate(zip(grid.rows, rows)):
        tr_properties = row._tr.get_or_add_trPr()
        tr_properties.append(element("cantSplit"))
        if index == 0:
            tr_properties.append(element("tblHeader"))
        for cell, value, width in zip(row.cells, data, widths):
            cell.width = width
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            p = cell.paragraphs[0]
            p.style = "Report Table"
            p.paragraph_format.keep_with_next = index < len(rows) - 1
            run = p.add_run(value)
            run.bold = index == 0
            if index == 0:
                cell_borders = element("tcBorders")
                cell_borders.append(element("bottom", val="double", sz=6, color="000000"))
                cell._tc.get_or_add_tcPr().append(cell_borders)


def hyperlink(p, url):
    rel = p.part.relate_to(url, RELATIONSHIP_TYPE.HYPERLINK, is_external=True)
    link = element("hyperlink")
    link.set(qn("r:id"), rel)
    link.set(qn("w:history"), "1")
    r = element("r")
    t = element("t")
    t.text = url
    r.append(t)
    link.append(r)
    p._p.append(link)


def build():
    paragraphs = (HERE / "report.txt").read_text(encoding="utf-8").splitlines()
    grid = json.loads((HERE / "grid.json").read_text(encoding="utf-8"))
    sources = json.loads((HERE / "sources.json").read_text(encoding="utf-8"))
    headings = [(line.lstrip("# "), line.count("#", 0, 2)) for line in paragraphs
                if line.startswith(("# ", "## "))]
    doc = setup()
    cover(doc)
    contents(doc, headings)
    bookmark = 0
    for line in paragraphs:
        if line.startswith("#"):
            prefix, title = line.split(" ", 1)
            bookmark += 1
            style = "Heading 2" if prefix == "##" else "Heading 1"
            if not title[0].isdigit():
                style = "Report Section"
            p = doc.add_paragraph(style=style)
            p._p.append(element("bookmarkStart", id=bookmark, name=f"report_section_{bookmark}"))
            p.add_run(title)
            p._p.append(element("bookmarkEnd", id=bookmark))
            if title in ("Введение", "Список литературы"):
                p.paragraph_format.page_break_before = True
                p.paragraph_format.space_before = Pt(0)
        elif line == "%TABLE":
            table(doc, grid)
        elif line.strip():
            p = doc.add_paragraph(line)
            if line.startswith("В таблице 1"):
                p.paragraph_format.keep_with_next = True
            if line.startswith("Планирование с компьютера."):
                p.paragraph_format.keep_together = True
    for i, (name, url, *notes) in enumerate(sources, 1):
        p = doc.add_paragraph(style="Report Reference")
        p.paragraph_format.keep_together = True
        p.add_run(f"{i} {name}")
        if url:
            p.add_run(" (дата обращения 24.11.2026).\nURL: ")
            hyperlink(p, url)
        else:
            p.add_run(". – " + notes[0])
    doc.save(OUTPUT)


def render():
    import aspose.words as aw
    from pypdf import PdfReader

    out = HERE / "preview"
    out.mkdir(exist_ok=True)
    document = aw.Document(str(OUTPUT))
    options = aw.saving.ImageSaveOptions(aw.SaveFormat.PNG)
    options.horizontal_resolution = 127
    options.vertical_resolution = 127
    for i in range(document.page_count):
        options.page_set = aw.saving.PageSet(i)
        document.save(str(out / f"page-{i + 1}.png"), options)
    pdf = out / "report-preview.pdf"
    document.save(str(pdf))
    pages = PdfReader(pdf).pages
    texts = [p.extract_text() for p in pages]
    for i, text in enumerate(texts, 1):
        (out / f"page-{i}.txt").write_text(text, encoding="utf-8")
        clean = [s.strip() for s in text.splitlines() if s.strip() and "Aspose" not in s and not s.strip().isdigit()]
        print(f"{i:2}: {len(clean):2} lines | {' / '.join(clean[:2])[:130]} | {' / '.join(clean[-2:])[-170:]}")
    requested = [line.lstrip("# ") for line in (HERE / "report.txt").read_text(encoding="utf-8").splitlines()
                 if line.startswith("#")]
    result = {}
    for title in requested:
        for i, text in enumerate(texts[2:], 3):
            normalized = " ".join(text.replace("\u200b", "").split())
            if re.search(r"(?<!\w)" + re.escape(title) + r"(?!\w)", normalized):
                result[title] = i
                break
    print(result)
    assert len(result) == len(requested), "Some headings were not located in the render"
    CONTENTS_DATA.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    if len(sys.argv) == 1:
        build()
    else:
        sys.path.insert(0, str(WORK / "renderdeps"))
        render()
