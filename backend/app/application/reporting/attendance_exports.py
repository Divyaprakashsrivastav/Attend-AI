"""Export helpers for attendance reporting endpoints."""

from __future__ import annotations

from io import BytesIO
from xml.sax.saxutils import escape


def build_attendance_excel_xml(title: str, rows: list[dict]) -> bytes:
    header = [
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
    ]
    lines = [
        '<?xml version="1.0"?>',
        '<?mso-application progid="Excel.Sheet"?>',
        '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" '
        'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">',
        "<Worksheet ss:Name=\"Attendance\">",
        "<Table>",
        _excel_row([title]),
        _excel_row(header),
    ]
    for row in rows:
        lines.append(
            _excel_row(
                [
                    row["session_date"],
                    row["session_time"],
                    row["student_name"],
                    row["roll_number"],
                    f'{row["class_code"]} - {row["class_name"]}',
                    row["subject_name"],
                    row["teacher_name"],
                    row["status"].replace("_", " ").title(),
                    row["join_time"].isoformat() if row.get("join_time") else "",
                    row.get("verification_method") or "",
                    str(row["proxy_score"]) if row.get("proxy_score") is not None else "",
                ]
            )
        )
    lines.extend(["</Table>", "</Worksheet>", "</Workbook>"])
    return "\n".join(lines).encode("utf-8")


def build_attendance_pdf(title: str, lines: list[str]) -> bytes:
    page_width = 612
    page_height = 792
    font_size = 10
    line_height = 14
    top_margin = 48
    left_margin = 40
    lines_per_page = 48

    pages: list[list[str]] = []
    current_page: list[str] = [title, ""]
    for line in lines:
        if len(current_page) >= lines_per_page:
            pages.append(current_page)
            current_page = []
        current_page.append(line[:120])
    if current_page:
        pages.append(current_page)

    objects: list[bytes] = []

    def add_object(data: str | bytes) -> int:
        payload = data.encode("latin-1", "replace") if isinstance(data, str) else data
        objects.append(payload)
        return len(objects)

    font_id = add_object("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    page_ids: list[int] = []
    content_ids: list[int] = []

    for page_lines in pages:
        stream = BytesIO()
        stream.write(b"BT\n")
        stream.write(f"/F1 {font_size} Tf\n".encode("latin-1"))
        y = page_height - top_margin
        for line in page_lines:
            safe = (
                line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
            )
            stream.write(f"1 0 0 1 {left_margin} {y} Tm ({safe}) Tj\n".encode("latin-1", "replace"))
            y -= line_height
        stream.write(b"ET")
        content = stream.getvalue()
        content_id = add_object(
            b"<< /Length " + str(len(content)).encode("ascii") + b" >>\nstream\n" + content + b"\nendstream"
        )
        content_ids.append(content_id)
        page_ids.append(0)

    pages_id = len(objects) + 1
    for index, content_id in enumerate(content_ids):
        page_ids[index] = add_object(
            f"<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 {page_width} {page_height}] "
            f"/Resources << /Font << /F1 {font_id} 0 R >> >> /Contents {content_id} 0 R >>"
        )

    kids = " ".join(f"{page_id} 0 R" for page_id in page_ids)
    add_object(f"<< /Type /Pages /Count {len(page_ids)} /Kids [{kids}] >>")
    catalog_id = add_object(f"<< /Type /Catalog /Pages {pages_id} 0 R >>")

    output = BytesIO()
    output.write(b"%PDF-1.4\n")
    offsets = [0]
    for index, obj in enumerate(objects, start=1):
        offsets.append(output.tell())
        output.write(f"{index} 0 obj\n".encode("ascii"))
        output.write(obj)
        output.write(b"\nendobj\n")

    xref_offset = output.tell()
    output.write(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
    output.write(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        output.write(f"{offset:010d} 00000 n \n".encode("ascii"))
    output.write(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\n"
            f"startxref\n{xref_offset}\n%%EOF"
        ).encode("ascii")
    )
    return output.getvalue()


def _excel_row(values: list[str]) -> str:
    cells = "".join(
        f'<Cell><Data ss:Type="String">{escape(value)}</Data></Cell>'
        for value in values
    )
    return f"<Row>{cells}</Row>"
