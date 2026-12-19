import ExcelJS from 'exceljs';
// File writers. Cells are always text, headers are written as text, and nothing is ever written as a formula.
export async function xlsxFile({ columns, rows }) {
  const workbook = new ExcelJS.Workbook(), sheet = workbook.addWorksheet('Learners');
  const add = values => { const row = sheet.addRow(values.map(v => String(v ?? ''))); row.eachCell({ includeEmpty: true }, cell => { cell.numFmt = '@'; cell.value = String(cell.value ?? ''); }); return row; };
  add(columns.map(c => c.header)).font = { bold: true };
  for (const row of rows) add(row);
  sheet.columns.forEach(column => { column.numFmt = '@'; column.width = 24; });
  return workbook.xlsx.writeBuffer();
}
// UTF-8 with a byte-order mark so Excel reads Malay names correctly; every field quoted; CRLF line ends.
// CSV has no text-cell type: neutralize dangerous headers as well as values.
const safeCsv = value => { const v = String(value ?? ''); return /^(?:[\t\r\n]|\s*[=+\-@])/.test(v) ? "'" + v : v; };
const quote = v => `"${safeCsv(v).replace(/"/g, '""')}"`;
export function csvFile({ columns, rows }) {
  const lines = [columns.map(c => quote(c.header)).join(','), ...rows.map(r => r.map(quote).join(','))];
  return Buffer.from('﻿' + lines.join('\r\n') + '\r\n', 'utf8');
}
// Minimal PDF writer (Helvetica, one A4 page per learner). Text is WinAnsi: characters outside Latin-1 print as '?'.
const pdfText = s => String(s ?? '').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
export function pdfFile({ title, columns, rows }) {
  const objects = [], add = body => { objects.push(body); return objects.length; };
  const catalog = add(''), pages = add(''), font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'), bold = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids = [];
  const sheets = rows.length ? rows : [[]];
  for (const row of sheets) {
    let y = 790; const parts = [`BT /F2 16 Tf 50 ${y} Td (${pdfText(title)}) Tj ET`]; y -= 34;
    columns.forEach((c, i) => { parts.push(`BT /F2 9 Tf 50 ${y} Td (${pdfText(c.header)}) Tj ET`, `BT /F1 11 Tf 220 ${y} Td (${pdfText(row[i] ?? '')}) Tj ET`); y -= 22; });
    const stream = parts.join('\n'), content = add(`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R /F2 ${bold} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${pages} 0 R >>`; objects[pages - 1] = `<< /Type /Pages /Kids [${kids.map(k => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;
  let out = '%PDF-1.4\n'; const offsets = [];
  objects.forEach((body, i) => { offsets.push(Buffer.byteLength(out, 'latin1')); out += `${i + 1} 0 obj\n${body}\nendobj\n`; });
  const xref = Buffer.byteLength(out, 'latin1');
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}
export const CONTENT_TYPES = { xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', csv: 'text/csv; charset=utf-8', pdf: 'application/pdf' };
export const EXTENSIONS = { xlsx: 'xlsx', csv: 'csv', pdf: 'pdf' };
