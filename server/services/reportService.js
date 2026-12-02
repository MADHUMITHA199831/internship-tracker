const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

// Builds an .xlsx workbook buffer from column defs + row objects.
// columns: [{ header: 'Name', key: 'name', width: 20 }, ...]
exports.buildExcel = async ({ sheetName, columns, rows }) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);
  sheet.columns = columns;
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  rows.forEach((row) => sheet.addRow(row));
  sheet.columns.forEach((col) => {
    col.alignment = { vertical: 'middle' };
  });
  return workbook.xlsx.writeBuffer();
};

// Builds a simple tabular PDF report and streams it to res via pipe.
// columns: [{ header: 'Name', key: 'name', width: 150 }, ...] (width in points)
exports.streamPdfTable = (res, { title, columns, rows, filename }) => {
  const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  doc.pipe(res);

  doc.fontSize(18).fillColor('#0f172a').text(title, { align: 'left' });
  doc.moveDown(0.5);
  doc.fontSize(9).fillColor('#64748b').text(`Generated: ${new Date().toLocaleString()}`);
  doc.moveDown(1);

  const startX = doc.page.margins.left;
  let y = doc.y;
  const rowHeight = 22;

  const drawHeader = () => {
    doc.fontSize(10).fillColor('#ffffff');
    doc.rect(startX, y, columns.reduce((sum, c) => sum + c.width, 0), rowHeight).fill('#1e293b');
    doc.fillColor('#ffffff');
    let x = startX;
    columns.forEach((col) => {
      doc.text(col.header, x + 4, y + 6, { width: col.width - 8 });
      x += col.width;
    });
    y += rowHeight;
  };

  drawHeader();

  doc.fontSize(9).fillColor('#0f172a');
  rows.forEach((row, i) => {
    if (y > doc.page.height - doc.page.margins.bottom - rowHeight) {
      doc.addPage();
      y = doc.page.margins.top;
      drawHeader();
      doc.fillColor('#0f172a');
    }
    if (i % 2 === 0) {
      doc.rect(startX, y, columns.reduce((sum, c) => sum + c.width, 0), rowHeight).fill('#f1f5f9');
      doc.fillColor('#0f172a');
    }
    let x = startX;
    columns.forEach((col) => {
      const value = row[col.key] === null || row[col.key] === undefined ? '-' : String(row[col.key]);
      doc.text(value, x + 4, y + 6, { width: col.width - 8, ellipsis: true });
      x += col.width;
    });
    y += rowHeight;
  });
  

  doc.end();
};
