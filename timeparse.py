"""Разбор текста напоминания: когда и что напомнить.

Поддерживаемые форматы:
    +10m Текст                 — через 10 минут (d/h/m/s, можно комбинировать: +1h30m)
    18:30 Текст                — сегодня в 18:30, а если время прошло — завтра
    28.12 18:30 Текст          — 28 декабря в 18:30 (если дата прошла — в следующем году)
    28.12.2026 18:30 Текст     — конкретная дата
    2026-12-28 18:30 Текст     — конкретная дата в ISO-формате
"""

from __future__ import annotations

import re
from datetime import datetime, timedelta

_RELATIVE_RE = re.compile(
    r"^\+\s*"
    r"(?:(?P<d>\d+)\s*(?:d|д))?\s*"
    r"(?:(?P<h>\d+)\s*(?:h|ч))?\s*"
    r"(?:(?P<m>\d+)\s*(?:m|м))?\s*"
    r"(?:(?P<s>\d+)\s*(?:s|с))?\s*"
    r"(?P<text>.+)$",
    re.IGNORECASE | re.DOTALL,
)
_ISO_DATE_RE = re.compile(
    r"^(?P<y>\d{4})-(?P<mo>\d{1,2})-(?P<d>\d{1,2})\s+"
    r"(?P<h>\d{1,2})[:.](?P<mi>\d{2})\s+(?P<text>.+)$",
    re.DOTALL,
)
_DMY_DATE_RE = re.compile(
    r"^(?P<d>\d{1,2})\.(?P<mo>\d{1,2})(?:\.(?P<y>\d{4}))?\s+"
    r"(?P<h>\d{1,2})[:.](?P<mi>\d{2})\s+(?P<text>.+)$",
    re.DOTALL,
)
_TIME_ONLY_RE = re.compile(
    r"^(?P<h>\d{1,2})[:.](?P<mi>\d{2})\s+(?P<text>.+)$",
    re.DOTALL,
)


class ReminderParseError(ValueError):
    """Не удалось разобрать время или текст напоминания."""


def parse_reminder(raw: str, now: datetime) -> tuple[datetime, str]:
    """Вернуть (момент напоминания в часовом поясе ``now``, текст).

    ``now`` должен быть aware-datetime в нужном часовом поясе пользователя.
    """
    if now.tzinfo is None:
        raise ValueError("now должен быть timezone-aware")

    args = raw.strip()
    if not args:
        raise ReminderParseError("Пусто. Используй: /add 18:30 Позвонить маме")

    match = _RELATIVE_RE.match(args)
    if match and any(match.group(k) for k in ("d", "h", "m", "s")):
        delta = timedelta(
            days=int(match.group("d") or 0),
            hours=int(match.group("h") or 0),
            minutes=int(match.group("m") or 0),
            seconds=int(match.group("s") or 0),
        )
        if delta <= timedelta(0):
            raise ReminderParseError("Время должно быть больше нуля, например: +10m")
        text = match.group("text").strip()
        return now + delta, text

    match = _ISO_DATE_RE.match(args)
    if match:
        try:
            target = datetime(
                int(match.group("y")),
                int(match.group("mo")),
                int(match.group("d")),
                int(match.group("h")),
                int(match.group("mi")),
                tzinfo=now.tzinfo,
            )
        except ValueError as exc:
            raise ReminderParseError("Некорректная дата или время.") from exc
        if target <= now:
            raise ReminderParseError("Это время уже прошло — укажи будущее.")
        return target, match.group("text").strip()

    match = _DMY_DATE_RE.match(args)
    if match:
        day, month = int(match.group("d")), int(match.group("mo"))
        hour, minute = int(match.group("h")), int(match.group("mi"))
        year_raw = match.group("y")
        text = match.group("text").strip()
        if year_raw:
            try:
                target = datetime(int(year_raw), month, day, hour, minute, tzinfo=now.tzinfo)
            except ValueError as exc:
                raise ReminderParseError("Некорректная дата или время.") from exc
            if target <= now:
                raise ReminderParseError("Это время уже прошло — укажи будущее.")
            return target, text
        # Год не указан: берём текущий, а если дата уже прошла — следующий.
        for year in (now.year, now.year + 1):
            try:
                target = datetime(year, month, day, hour, minute, tzinfo=now.tzinfo)
            except ValueError as exc:
                raise ReminderParseError("Некорректная дата или время.") from exc
            if target > now:
                return target, text
        raise ReminderParseError("Не удалось подобрать дату.")

    match = _TIME_ONLY_RE.match(args)
    if match:
        hour, minute = int(match.group("h")), int(match.group("mi"))
        text = match.group("text").strip()
        try:
            target = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
        except ValueError as exc:
            raise ReminderParseError("Некорректное время, формат: ЧЧ:ММ") from exc
        if target <= now:
            target += timedelta(days=1)
        return target, text

    raise ReminderParseError(
        "Не понял время. Примеры:\n"
        "• /add 18:30 Позвонить маме\n"
        "• /add +15m Проверить сборку\n"
        "• /add 28.12 09:00 Созвон\n"
        "• /add 2026-12-31 23:59 Салют"
    )


def format_dt(dt: datetime) -> str:
    """Красивое представление даты для пользователя."""
    return dt.strftime("%d.%m.%Y %H:%M")
