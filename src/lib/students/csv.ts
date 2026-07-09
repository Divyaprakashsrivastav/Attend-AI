import { getStudentPhotoUrl } from "@/lib/students/photo";
import type { Student, StudentFormValues } from "@/types/student";
import { v4 as uuidv4 } from "uuid";

const CSV_HEADERS = [
  "rollNumber",
  "name",
  "email",
  "department",
  "semester",
  "section",
  "attendance",
  "bluetoothStatus",
  "faceRegistered",
  "deviceRegistered",
  "status",
] as const;

function escapeCsvValue(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      i += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      values.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  values.push(current.trim());
  return values;
}

function parseBoolean(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return normalized === "true" || normalized === "yes" || normalized === "1";
}

function parseRow(row: Record<string, string>): StudentFormValues | null {
  const rollNumber = row.rollNumber?.trim();
  const name = row.name?.trim();
  const email = row.email?.trim();

  if (!rollNumber || !name || !email) return null;

  const semester = Number(row.semester);
  const attendance = Number(row.attendance);

  if (!Number.isFinite(semester) || !Number.isFinite(attendance)) return null;

  const bluetoothStatus = row.bluetoothStatus?.trim().toLowerCase();
  const status = row.status?.trim().toLowerCase();

  return {
    rollNumber,
    name,
    email,
    department: row.department?.trim() || "Computer Science",
    semester,
    section: row.section?.trim().toUpperCase() || "A",
    attendance: Math.min(100, Math.max(0, attendance)),
    bluetoothStatus:
      bluetoothStatus === "connected" ||
      bluetoothStatus === "disconnected" ||
      bluetoothStatus === "pairing"
        ? bluetoothStatus
        : "disconnected",
    faceRegistered: parseBoolean(row.faceRegistered ?? "false"),
    deviceRegistered: parseBoolean(row.deviceRegistered ?? "false"),
    status:
      status === "active" || status === "inactive" || status === "suspended"
        ? status
        : "active",
  };
}

export function studentsToCsv(students: Student[]): string {
  const header = CSV_HEADERS.join(",");
  const rows = students.map((student) =>
    CSV_HEADERS.map((key) => escapeCsvValue(student[key])).join(","),
  );

  return [header, ...rows].join("\n");
}

export function downloadStudentsCsv(
  students: Student[],
  filename?: string,
): void {
  const csv = studentsToCsv(students);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download =
    filename ??
    `attendai-students-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function parseStudentsCsv(text: string): {
  students: StudentFormValues[];
  errors: string[];
} {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      students: [],
      errors: ["CSV file is empty or missing data rows."],
    };
  }

  const headers = parseCsvLine(lines[0]!).map((header) => header.toLowerCase());
  const students: StudentFormValues[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const values = parseCsvLine(lines[i]!);
    const row: Record<string, string> = {};

    headers.forEach((header, index) => {
      row[header] = values[index] ?? "";
    });

    const parsed = parseRow(row);
    if (parsed) {
      students.push(parsed);
    } else {
      errors.push(`Row ${i + 1}: invalid or incomplete student data.`);
    }
  }

  return { students, errors };
}

export function formValuesToStudent(
  values: StudentFormValues,
  id?: string,
): Student {
  const studentId = id ?? `STU-${uuidv4().slice(0, 8).toUpperCase()}`;

  return {
    id: studentId,
    photoUrl: getStudentPhotoUrl(values.name, values.rollNumber),
    ...values,
  };
}
