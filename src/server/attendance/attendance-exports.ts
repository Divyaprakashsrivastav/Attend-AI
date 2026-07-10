import type { AttendanceReportRecordResponse } from "@/types/attendance-reporting";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function excelRow(values: string[]): string {
  const cells = values
    .map(
      (value) =>
        `<Cell><Data ss:Type="String">${escapeXml(value)}</Data></Cell>`,
    )
    .join("");
  return `<Row>${cells}</Row>`;
}

export function buildAttendanceExcelXml(
  title: string,
  rows: AttendanceReportRecordResponse[],
): Uint8Array {
  const header = [
    "Date",
    "Time",
    "Student",
    "Roll Number",
    "Class",
    "Subject",
    "Teacher",
    "Status",
    "Join Time",
    "Verification",
    "Proxy Score",
  ];

  const lines = [
    '<?xml version="1.0"?>',
    '<?mso-application progid="Excel.Sheet"?>',
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">',
    '<Worksheet ss:Name="Attendance">',
    "<Table>",
    excelRow([title]),
    excelRow(header),
  ];

  for (const row of rows) {
    lines.push(
      excelRow([
        row.session_date,
        row.session_time,
        row.student_name,
        row.roll_number,
        `${row.class_code} - ${row.class_name}`,
        row.subject_name,
        row.teacher_name,
        row.status
          .replace(/_/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase()),
        row.join_time ?? "",
        row.verification_method ?? "",
        row.proxy_score != null ? String(row.proxy_score) : "",
      ]),
    );
  }

  lines.push("</Table>", "</Worksheet>", "</Workbook>");
  return new TextEncoder().encode(lines.join("\n"));
}

export function buildAttendancePdf(title: string, lines: string[]): Uint8Array {
  const pageWidth = 612;
  const pageHeight = 792;
  const fontSize = 10;
  const lineHeight = 14;
  const topMargin = 48;
  const leftMargin = 40;
  const linesPerPage = 48;

  const pages: string[][] = [];
  let currentPage: string[] = [title, ""];
  for (const line of lines) {
    if (currentPage.length >= linesPerPage) {
      pages.push(currentPage);
      currentPage = [];
    }
    currentPage.push(line.slice(0, 120));
  }
  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  const objects: Uint8Array[] = [];

  function addObject(data: string): number {
    objects.push(new TextEncoder().encode(data));
    return objects.length;
  }

  const fontId = addObject(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  );
  const pageIds: number[] = [];
  const contentIds: number[] = [];

  for (const pageLines of pages) {
    const chunks: string[] = ["BT\n", `/F1 ${fontSize} Tf\n`];
    let y = pageHeight - topMargin;
    for (const line of pageLines) {
      const safe = line
        .replace(/\\/g, "\\\\")
        .replace(/\(/g, "\\(")
        .replace(/\)/g, "\\)");
      chunks.push(`1 0 0 1 ${leftMargin} ${y} Tm (${safe}) Tj\n`);
      y -= lineHeight;
    }
    chunks.push("ET");
    const content = chunks.join("");
    const contentId = addObject(
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    );
    contentIds.push(contentId);
    pageIds.push(0);
  }

  const pagesId = objects.length + 1;
  for (let index = 0; index < contentIds.length; index += 1) {
    const contentId = contentIds[index];
    pageIds[index] = addObject(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
  }

  const kids = pageIds.map((pageId) => `${pageId} 0 R`).join(" ");
  addObject(`<< /Type /Pages /Count ${pageIds.length} /Kids [${kids}] >>`);
  const catalogId = addObject(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

  const parts: Uint8Array[] = [new TextEncoder().encode("%PDF-1.4\n")];
  const offsets = [0];
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(parts.reduce((sum, part) => sum + part.length, 0));
    parts.push(new TextEncoder().encode(`${index + 1} 0 obj\n`));
    const object = objects[index];
    if (object) {
      parts.push(object);
    }
    parts.push(new TextEncoder().encode("\nendobj\n"));
  }

  const xrefOffset = parts.reduce((sum, part) => sum + part.length, 0);
  const xrefLines = [
    `xref\n0 ${objects.length + 1}\n`,
    "0000000000 65535 f \n",
  ];
  for (let index = 1; index < offsets.length; index += 1) {
    xrefLines.push(`${String(offsets[index]).padStart(10, "0")} 00000 n \n`);
  }
  xrefLines.push(
    `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  );
  parts.push(new TextEncoder().encode(xrefLines.join("")));

  const totalLength = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(totalLength);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}
