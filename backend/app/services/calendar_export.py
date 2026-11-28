"""Exportación del calendario a CSV e iCal, con la librería estándar (spec §6.4)."""

import csv
import datetime as dt
import io
from collections.abc import Sequence
from dataclasses import dataclass

from app.schemas.editorial import BriefFormat, BriefPlatform
from app.schemas.profile import Weekday

DAY_LABEL = {
    Weekday.MON: "Lun",
    Weekday.TUE: "Mar",
    Weekday.WED: "Mié",
    Weekday.THU: "Jue",
    Weekday.FRI: "Vie",
    Weekday.SAT: "Sáb",
    Weekday.SUN: "Dom",
}
FORMAT_LABEL = {
    BriefFormat.POST: "Post",
    BriefFormat.CAROUSEL: "Carrusel",
    BriefFormat.SHORT_VIDEO: "Vídeo corto",
    BriefFormat.LONG_VIDEO: "Vídeo largo",
    BriefFormat.ARTICLE: "Artículo",
}
CHANNEL_LABEL = {
    BriefPlatform.LINKEDIN: "LinkedIn",
    BriefPlatform.INSTAGRAM: "Instagram",
    BriefPlatform.YOUTUBE: "YouTube",
    BriefPlatform.NEWSLETTER: "Newsletter",
}
CSV_HEADER = ["fecha", "día", "tema", "formato", "canal", "estado"]
# Excel no lee bien las tildes de un CSV en UTF-8 sin BOM.
UTF8_BOM = "﻿"
# Una celda que empieza así se ejecuta como fórmula al abrir el CSV (inyección de fórmulas).
FORMULA_PREFIXES = ("=", "+", "-", "@")
ICS_LINE_OCTETS = 75  # RFC 5545 §3.1
ICS_PRODID = "-//30X Signal//Calendario//ES"


@dataclass(frozen=True)
class ExportRow:
    entry_id: int
    date: dt.date
    day: Weekday
    topic: str
    format: BriefFormat
    channel: BriefPlatform
    status: str
    angle: str | None
    hook: str | None


def _cell(value: str) -> str:
    return f"'{value}" if value.startswith(FORMULA_PREFIXES) else value


def rows_to_csv(rows: Sequence[ExportRow]) -> str:
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(CSV_HEADER)
    for r in rows:
        writer.writerow(
            [
                r.date.isoformat(),
                DAY_LABEL[r.day],
                _cell(r.topic),
                FORMAT_LABEL[r.format],
                CHANNEL_LABEL[r.channel],
                r.status,
            ]
        )
    return UTF8_BOM + out.getvalue()


def _ics_text(value: str) -> str:
    return (
        value.replace("\\", "\\\\")
        .replace(";", "\\;")
        .replace(",", "\\,")
        .replace("\r\n", "\\n")
        .replace("\n", "\\n")
    )


def _fold(line: str) -> list[str]:
    """Parte en líneas de 75 octetos como máximo, sin cortar un carácter UTF-8; las de
    continuación empiezan por un espacio, que cuenta en su límite."""
    parts: list[str] = []
    current, size, limit = "", 0, ICS_LINE_OCTETS
    for char in line:
        width = len(char.encode())
        if size + width > limit:
            parts.append(current)
            current, size, limit = " ", 1, ICS_LINE_OCTETS
        current += char
        size += width
    parts.append(current)
    return parts


def entries_to_ics(rows: Sequence[ExportRow], now: dt.datetime) -> str:
    stamp = now.astimezone(dt.UTC).strftime("%Y%m%dT%H%M%SZ")
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", f"PRODID:{ICS_PRODID}", "CALSCALE:GREGORIAN"]
    for r in rows:
        description = "\n".join(text for text in (r.angle, r.hook) if text)
        lines += [
            "BEGIN:VEVENT",
            f"UID:calendar-{r.entry_id}@30x-signal",
            f"DTSTAMP:{stamp}",
            f"DTSTART;VALUE=DATE:{r.date.strftime('%Y%m%d')}",
            f"DTEND;VALUE=DATE:{(r.date + dt.timedelta(days=1)).strftime('%Y%m%d')}",
            f"SUMMARY:{_ics_text(f'{FORMAT_LABEL[r.format]} · {r.topic}')}",
        ]
        if description:
            lines.append(f"DESCRIPTION:{_ics_text(description)}")
        lines.append("END:VEVENT")
    lines.append("END:VCALENDAR")
    return "".join(f"{part}\r\n" for line in lines for part in _fold(line))
