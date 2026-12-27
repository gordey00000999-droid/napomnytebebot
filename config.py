"""Настройки бота из переменных окружения (.env)."""

from __future__ import annotations

import os
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone, tzinfo

from dotenv import load_dotenv

load_dotenv()


def _hosting_data_dir() -> str:
    """Каталог для данных, который задаёт хостинг (на Bothost — /app/data)."""
    return os.getenv("DATA_DIR", "").strip()


def _default_offset_hours() -> float:
    # На хостинге контейнер обычно живёт в UTC, а пользователь — в Москве (UTC+3).
    # Если TIMEZONE_OFFSET не задан, берём +3; на домашнем ПК — пояс системы.
    if _hosting_data_dir():
        return 3.0
    offset = datetime.now().astimezone().utcoffset() or timedelta(0)
    return offset.total_seconds() / 3600


def _default_db_path() -> str:
    data_dir = _hosting_data_dir()
    if data_dir:
        return os.path.join(data_dir, "reminders.db")
    return "reminders.db"


@dataclass(frozen=True)
class Config:
    bot_token: str
    db_path: str
    timezone_offset_hours: float
    allowed_user_ids: frozenset[int]
    check_interval_seconds: float

    @property
    def tz(self) -> tzinfo:
        return timezone(timedelta(hours=self.timezone_offset_hours))


def load_config() -> Config:
    token = os.getenv("BOT_TOKEN", "").strip()
    if not token:
        raise RuntimeError(
            "BOT_TOKEN не задан. Скопируй .env.example в .env и вставь токен от @BotFather."
        )

    offset_raw = os.getenv("TIMEZONE_OFFSET", "").strip()
    try:
        offset = float(offset_raw) if offset_raw else _default_offset_hours()
    except ValueError as exc:
        raise RuntimeError("TIMEZONE_OFFSET должен быть числом, например 3 или -2") from exc

    allowed_raw = os.getenv("ALLOWED_USER_IDS", "").strip()
    try:
        allowed = frozenset(
            int(part) for part in allowed_raw.replace(" ", "").split(",") if part
        )
    except ValueError as exc:
        raise RuntimeError(
            "ALLOWED_USER_IDS должен быть списком числовых ID через запятую"
        ) from exc

    try:
        interval = float(os.getenv("CHECK_INTERVAL_SECONDS", "5"))
    except ValueError as exc:
        raise RuntimeError("CHECK_INTERVAL_SECONDS должен быть числом") from exc

    db_path = os.getenv("DB_PATH", "").strip() or _default_db_path()

    return Config(
        bot_token=token,
        db_path=db_path,
        timezone_offset_hours=offset,
        allowed_user_ids=allowed,
        check_interval_seconds=interval,
    )
