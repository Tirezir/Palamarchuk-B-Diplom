import io
from datetime import date

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

GRADE_LABELS = {
    "excellent": "Відмінно",
    "good": "Добре",
    "satisfactory": "Задовільно",
    "unsatisfactory": "Незадовільно",
}

THIN = Side(style="thin")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
HEADER_FILL = PatternFill("solid", fgColor="1F4E79")
HEADER_FONT = Font(color="FFFFFF", bold=True, size=10)
GRADE_FILLS = {
    "excellent": PatternFill("solid", fgColor="C6EFCE"),
    "good": PatternFill("solid", fgColor="BDD7EE"),
    "satisfactory": PatternFill("solid", fgColor="FFEB9C"),
    "unsatisfactory": PatternFill("solid", fgColor="FFC7CE"),
}


def _apply_header(ws, row_idx: int, headers: list[str]) -> None:
    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=row_idx, column=col, value=header)
        cell.font = HEADER_FONT
        cell.fill = HEADER_FILL
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = BORDER


def _soldier_display_name(soldier) -> str:
    parts = [soldier.last_name, soldier.first_name]
    if soldier.patronymic:
        parts.append(soldier.patronymic)
    return " ".join(parts)


def _set_column_widths(ws, widths: list[int]) -> None:
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w


def create_session_workbook(session, results: list) -> io.BytesIO:
    wb = Workbook()
    ws = wb.active
    ws.title = "Відомість"

    ws.merge_cells("A1:I1")
    title_cell = ws["A1"]
    title_cell.value = (
        f"Відомість результатів контрольного заняття з вогневої підготовки\n"
        f"Вправа: {session.exercise.code} — {session.exercise.name}\n"
        f"Дата: {session.session_date}   Місце: {session.location or '—'}"
    )
    title_cell.font = Font(bold=True, size=11)
    title_cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[1].height = 50

    headers = ["№", "ПІБ", "Підрозділ", "Вправа", "Постр.", "Влуч.", "Очки", "Час", "Оцінка"]
    _apply_header(ws, 2, headers)
    _set_column_widths(ws, [4, 28, 20, 8, 7, 7, 7, 7, 14])

    for i, r in enumerate(results, 1):
        row = [
            i,
            _soldier_display_name(r.soldier),
            r.soldier.unit,
            session.exercise.code,
            r.shots_fired,
            r.hits_count,
            r.score,
            r.time_seconds if r.time_seconds else "",
            GRADE_LABELS.get(r.grade.value, r.grade.value),
        ]
        ws.append(row)
        row_idx = i + 2
        fill = GRADE_FILLS.get(r.grade.value)
        for col in range(1, 10):
            cell = ws.cell(row=row_idx, column=col)
            cell.border = BORDER
            cell.alignment = Alignment(horizontal="center", vertical="center")
            if fill and col == 9:
                cell.fill = fill

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf


def create_soldier_workbook(soldier, results: list) -> io.BytesIO:
    wb = Workbook()
    ws = wb.active
    ws.title = "Результати"

    ws.merge_cells("A1:H1")
    title = ws["A1"]
    title.value = f"Індивідуальна картка стрільця: {_soldier_display_name(soldier)} / {soldier.unit}"
    title.font = Font(bold=True, size=11)
    title.alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 25

    headers = ["№", "Дата", "Вправа", "Назва вправи", "Постр.", "Влуч.", "Очки", "Оцінка"]
    _apply_header(ws, 2, headers)
    _set_column_widths(ws, [4, 12, 10, 30, 7, 7, 7, 14])

    for i, r in enumerate(results, 1):
        ws.append([
            i,
            str(r["date"]),
            r["exercise_code"],
            r["exercise_name"],
            r["shots_fired"],
            r["hits_count"],
            r["score"],
            GRADE_LABELS.get(r["grade"], r["grade"]),
        ])
        row_idx = i + 2
        fill = GRADE_FILLS.get(r["grade"])
        for col in range(1, 9):
            cell = ws.cell(row=row_idx, column=col)
            cell.border = BORDER
            cell.alignment = Alignment(horizontal="center", vertical="center")
            if fill and col == 8:
                cell.fill = fill

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf


def create_unit_workbook(unit: str, date_from: date, date_to: date, rows: list) -> io.BytesIO:
    wb = Workbook()
    ws = wb.active
    ws.title = "Зведена відомість"

    ws.merge_cells("A1:J1")
    title = ws["A1"]
    title.value = (
        f"Зведена відомість результатів стрільб\n"
        f"Підрозділ: {unit}   Період: {date_from} — {date_to}"
    )
    title.font = Font(bold=True, size=11)
    title.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[1].height = 40

    headers = ["№", "ПІБ", "Вправа", "Дата", "Постр.", "Влуч.", "Очки", "Час", "Оцінка", "Примітки"]
    _apply_header(ws, 2, headers)
    _set_column_widths(ws, [4, 28, 10, 12, 7, 7, 7, 7, 14, 20])

    for i, r in enumerate(rows, 1):
        ws.append([
            i,
            _soldier_display_name(r["soldier"]),
            r["exercise_code"],
            str(r["session_date"]),
            r["shots_fired"],
            r["hits_count"],
            r["score"],
            r["time_seconds"] if r["time_seconds"] else "",
            GRADE_LABELS.get(r["grade"], r["grade"]),
            r.get("notes", ""),
        ])
        row_idx = i + 2
        fill = GRADE_FILLS.get(r["grade"])
        for col in range(1, 11):
            cell = ws.cell(row=row_idx, column=col)
            cell.border = BORDER
            cell.alignment = Alignment(horizontal="center", vertical="center")
            if fill and col == 9:
                cell.fill = fill

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf
