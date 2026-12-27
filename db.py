"""Хранилище напоминаний в SQLite.

Время хранится в UTC в виде ISO-строки, чтобы сравнение ``remind_at <= now``
работало как строковое и не зависело от часового пояса.
"""

from __future__ import annotations

import os
import sqlite3
import threading
from dataclasses import dataclass
from datetime import datetime, timezone


@dataclass(frozen=True)
class Reminder:
    id: int
    chat_id: int
    user_id: int
    text: str
    remind_at: datetime  # UTC, aware


def _to_utc_str(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat(timespec="seconds")


def _from_utc_str(value: str) -> datetime:
    return datetime.fromisoformat(value)


class ReminderDB:
    def __init__(self, path: str) -> None:
        if path != ":memory:":
            parent = os.path.dirname(os.path.abspath(path))
            os.makedirs(parent, exist_ok=True)
        self._lock = threading.Lock()
        self._conn = sqlite3.connect(path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        with self._lock:
            self._conn.execute(
                """
                CREATE TABLE IF NOT EXISTS reminders (
                    id         INTEGER PRIMARY KEY AUTOINCREMENT,
                    chat_id    INTEGER NOT NULL,
                    user_id    INTEGER NOT NULL,
                    text       TEXT    NOT NULL,
                    remind_at  TEXT    NOT NULL,
                    created_at TEXT    NOT NULL
                )
                """
            )
            self._conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_reminders_due ON reminders (remind_at)"
            )
            self._conn.commit()

    def close(self) -> None:
        with self._lock:
            self._conn.close()

    def add(self, chat_id: int, user_id: int, text: str, remind_at_utc: datetime) -> Reminder:
        created = _to_utc_str(datetime.now(timezone.utc))
        remind_str = _to_utc_str(remind_at_utc)
        with self._lock:
            cur = self._conn.execute(
                "INSERT INTO reminders (chat_id, user_id, text, remind_at, created_at) "
                "VALUES (?, ?, ?, ?, ?)",
                (chat_id, user_id, text, remind_str, created),
            )
            self._conn.commit()
            reminder_id = int(cur.lastrowid)
        return Reminder(reminder_id, chat_id, user_id, text, _from_utc_str(remind_str))

    def list_for_user(self, chat_id: int, user_id: int) -> list[Reminder]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM reminders WHERE chat_id = ? AND user_id = ? "
                "ORDER BY remind_at",
                (chat_id, user_id),
            ).fetchall()
        return [self._row_to_reminder(row) for row in rows]

    def delete_for_user(self, reminder_id: int, chat_id: int, user_id: int) -> bool:
        with self._lock:
            cur = self._conn.execute(
                "DELETE FROM reminders WHERE id = ? AND chat_id = ? AND user_id = ?",
                (reminder_id, chat_id, user_id),
            )
            self._conn.commit()
            return cur.rowcount > 0

    def clear_for_user(self, chat_id: int, user_id: int) -> int:
        with self._lock:
            cur = self._conn.execute(
                "DELETE FROM reminders WHERE chat_id = ? AND user_id = ?",
                (chat_id, user_id),
            )
            self._conn.commit()
            return cur.rowcount

    def due(self, now_utc: datetime, limit: int = 100) -> list[Reminder]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM reminders WHERE remind_at <= ? ORDER BY remind_at LIMIT ?",
                (_to_utc_str(now_utc), limit),
            ).fetchall()
        return [self._row_to_reminder(row) for row in rows]

    def delete_by_id(self, reminder_id: int) -> None:
        with self._lock:
            self._conn.execute("DELETE FROM reminders WHERE id = ?", (reminder_id,))
            self._conn.commit()

    @staticmethod
    def _row_to_reminder(row: sqlite3.Row) -> Reminder:
        return Reminder(
            id=int(row["id"]),
            chat_id=int(row["chat_id"]),
            user_id=int(row["user_id"]),
            text=str(row["text"]),
            remind_at=_from_utc_str(row["remind_at"]),
        )
