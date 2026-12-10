"use strict";
// A small, dependency-free OOXML writer. Strings are always literal cells,
// never formulas. ZIP entries use the standard uncompressed storage method.
(() => {
  const encoder = new TextEncoder();
  const xml = (value) => String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  function zip(files) {
    const parts = [], directory = [];
    let offset = 0, directorySize = 0;
    for (const [path, source] of Object.entries(files)) {
      const name = encoder.encode(path), bytes = encoder.encode(source);
      let crc = 0xffffffff;
      for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
      crc = (crc ^ 0xffffffff) >>> 0;
      const header = new Uint8Array(30 + name.length), view = new DataView(header.buffer);
      view.setUint32(0, 0x04034b50, true); view.setUint16(4, 20, true);
      view.setUint16(6, 0x800, true); view.setUint16(12, 33, true);
      view.setUint32(14, crc, true); view.setUint32(18, bytes.length, true);
      view.setUint32(22, bytes.length, true); view.setUint16(26, name.length, true);
      header.set(name, 30); parts.push(header, bytes);
      const entry = new Uint8Array(46 + name.length), cv = new DataView(entry.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true); cv.setUint16(8, 0x800, true); cv.setUint16(14, 33, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, bytes.length, true);
      cv.setUint32(24, bytes.length, true); cv.setUint16(28, name.length, true);
      cv.setUint32(42, offset, true); entry.set(name, 46);
      directory.push(entry); directorySize += entry.length; offset += header.length + bytes.length;
    }
    const end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, directory.length, true);
    ev.setUint16(10, directory.length, true); ev.setUint32(12, directorySize, true);
    ev.setUint32(16, offset, true);
    return new Blob([...parts, ...directory, end], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  const textCell = (ref, value, style = 0) => `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
  const numberCell = (ref, value, style = 2) => `<c r="${ref}" s="${style}"><v>${value}</v></c>`;
  const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  MC.createExcel = function (list) {
    const headers = ["Дата", "Тип", "Категория", "Описание", "Сумма, ₸", "Исходная сумма", "Валюта", "Курс, ₸ за 1 ед.", "Демоданные"];
    const rows = ['<row r="1" ht="28" customHeight="1">' + headers.map((h, i) => textCell(String.fromCharCode(65 + i) + "1", h, 1)).join("") + '</row>'];
    list.forEach((t, i) => {
      const r = i + 2;
      // Excel's 1900 system includes a fictitious leap day on 29 February 1900.
      const days = Date.parse(t.date + "T00:00:00Z") / 86400000;
      const serial = days + 25569 - (t.date < "1900-03-01" ? 1 : 0);
      rows.push(`<row r="${r}">` + [numberCell("A" + r, serial, 3),
        textCell("B" + r, t.type === "income" ? "Доход" : "Расход"),
        textCell("C" + r, t.category), textCell("D" + r, t.description),
        numberCell("E" + r, t.amount), numberCell("F" + r, t.conversion?.amount ?? t.amount),
        textCell("G" + r, t.conversion?.currency || "KZT"),
        numberCell("H" + r, t.conversion?.rate ?? 1, 4), textCell("I" + r, t.demo ? "Да" : "Нет")].join("") + '</row>');
    });
    const last = list.length + 1, totals = MC.totals(list);
    [["Доходы, ₸", totals.income], ["Расходы, ₸", totals.expense], ["Разница, ₸", totals.balance]].forEach(([label, value], i) => {
      const r = last + 2 + i;
      rows.push(`<row r="${r}">${textCell("D" + r, label)}${numberCell("E" + r, value)}</row>`);
    });
    return zip({
      "[Content_Types].xml": declaration + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
      "_rels/.rels": declaration + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      "xl/workbook.xml": declaration + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Операции" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029"/></workbook>',
      "xl/_rels/workbook.xml.rels": declaration + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
      "xl/styles.xml": declaration + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd.mm.yyyy"/><numFmt numFmtId="165" formatCode="0.######"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF224B42"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
      "xl/worksheets/sheet1.xml": declaration + `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:I${last + 4}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols><col min="1" max="1" width="14" customWidth="1"/><col min="2" max="2" width="12" customWidth="1"/><col min="3" max="3" width="24" customWidth="1"/><col min="4" max="4" width="48" customWidth="1"/><col min="5" max="6" width="22" customWidth="1"/><col min="7" max="9" width="20" customWidth="1"/></cols><sheetData>${rows.join("")}</sheetData><autoFilter ref="A1:I${last}"/></worksheet>`,
    });
  };
  MC.exportExcel = function (list, label) {
    try {
      this.download(`MoneyControl-${this.today()}.xlsx`, this.createExcel(list), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      this.toast(`${label}: выгружено ${list.length}. Итоги относятся ко всей выгрузке.`);
    } catch (_) { this.toast("Не удалось создать Excel. Попробуйте скачать CSV или резервную копию JSON."); }
  };
})();
