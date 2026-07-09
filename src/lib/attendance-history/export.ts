import {
  STATUS_LABELS,
  formatSessionDate,
} from "@/lib/attendance-history/utils";
import type {
  AttendanceRecord,
  AttendanceStatusStats,
} from "@/types/attendance-history";

const CSV_HEADERS = [
  "date",
  "sessionTime",
  "studentName",
  "rollNumber",
  "classCode",
  "className",
  "room",
  "status",
  "checkInTime",
  "verificationMethod",
  "proxyScore",
] as const;

function escapeCsvValue(value: string | number | null): string {
  const str = value === null ? "" : String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function attendanceRecordsToCsv(records: AttendanceRecord[]): string {
  const header = CSV_HEADERS.join(",");
  const rows = records.map((record) =>
    CSV_HEADERS.map((key) => {
      if (key === "date") return escapeCsvValue(record.sessionDate);
      if (key === "status") return escapeCsvValue(STATUS_LABELS[record.status]);
      return escapeCsvValue(record[key]);
    }).join(","),
  );

  return [header, ...rows].join("\n");
}

export function downloadAttendanceCsv(
  records: AttendanceRecord[],
  filename?: string,
): void {
  const csv = attendanceRecordsToCsv(records);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download =
    filename ??
    `attendai-attendance-history-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function buildPdfHtml(
  records: AttendanceRecord[],
  stats: AttendanceStatusStats,
): string {
  const generated = new Date().toLocaleString();
  const rows = records
    .slice(0, 200)
    .map(
      (record) => `
      <tr>
        <td>${formatSessionDate(record.sessionDate)}</td>
        <td>${record.studentName}</td>
        <td>${record.rollNumber}</td>
        <td>${record.classCode}</td>
        <td>${STATUS_LABELS[record.status]}</td>
        <td>${record.checkInTime ?? "—"}</td>
      </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>AttendAI Attendance History</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 32px; color: #111; }
    h1 { font-size: 22px; margin: 0 0 4px; }
    p.meta { color: #666; font-size: 12px; margin: 0 0 24px; }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .stat { border: 1px solid #e5e5e5; border-radius: 8px; padding: 12px; }
    .stat strong { display: block; font-size: 20px; }
    .stat span { font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 0.04em; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #e5e5e5; padding: 8px; text-align: left; }
    th { background: #f5f5f5; font-weight: 600; }
    .footer { margin-top: 20px; font-size: 10px; color: #888; }
  </style>
</head>
<body>
  <h1>AttendAI — Attendance History Report</h1>
  <p class="meta">Generated ${generated} · ${records.length} records</p>
  <div class="stats">
    <div class="stat"><span>Present</span><strong>${stats.present}</strong></div>
    <div class="stat"><span>Absent</span><strong>${stats.absent}</strong></div>
    <div class="stat"><span>Late</span><strong>${stats.late}</strong></div>
    <div class="stat"><span>Proxy flags</span><strong>${stats.proxySuspicion}</strong></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Student</th>
        <th>Roll</th>
        <th>Class</th>
        <th>Status</th>
        <th>Check-in</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  ${records.length > 200 ? `<p class="footer">Showing first 200 of ${records.length} filtered records.</p>` : ""}
  <p class="footer">AttendAI · Confidential attendance record</p>
</body>
</html>`;
}

export function downloadAttendancePdf(
  records: AttendanceRecord[],
  stats: AttendanceStatusStats,
): void {
  const html = buildPdfHtml(records, stats);
  const printWindow = window.open("", "_blank", "noopener,noreferrer");

  if (!printWindow) {
    const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendai-attendance-history-${new Date().toISOString().slice(0, 10)}.html`;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }

  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}
