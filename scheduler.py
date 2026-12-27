"""Фоновый планировщик: рассылает наступившие напоминания."""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone, tzinfo

from aiogram import Bot
from aiogram.exceptions import TelegramAPIError, TelegramBadRequest, TelegramForbiddenError

from db import ReminderDB
from timeparse import format_dt

logger = logging.getLogger(__name__)


class ReminderScheduler:
    def __init__(self, bot: Bot, db: ReminderDB, interval_seconds: float, tz: tzinfo) -> None:
        self.bot = bot
        self.db = db
        self.interval_seconds = max(0.5, interval_seconds)
        self.tz = tz

    async def run(self) -> None:
        logger.info("Планировщик напоминаний запущен (интервал %.1f с)", self.interval_seconds)
        while True:
            try:
                await self.tick()
            except asyncio.CancelledError:
                raise
            except Exception:  # noqa: BLE001 — планировщик не должен падать
                logger.exception("Ошибка при обработке напоминаний")
            await asyncio.sleep(self.interval_seconds)

    async def tick(self) -> None:
        now_utc = datetime.now(timezone.utc)
        for reminder in self.db.due(now_utc):
            local_dt = reminder.remind_at.astimezone(self.tz)
            text = (
                f"⏰ Напоминание #{reminder.id}\n"
                f"🕒 {format_dt(local_dt)}\n\n"
                f"{reminder.text}"
            )
            try:
                await self.bot.send_message(reminder.chat_id, text)
            except TelegramForbiddenError:
                logger.info(
                    "Напоминание #%s удалено: бот заблокирован в chat=%s",
                    reminder.id,
                    reminder.chat_id,
                )
                self.db.delete_by_id(reminder.id)
            except TelegramBadRequest as exc:
                logger.warning(
                    "Напоминание #%s удалено: чат %s недоступен (%s)",
                    reminder.id,
                    reminder.chat_id,
                    exc,
                )
                self.db.delete_by_id(reminder.id)
            except TelegramAPIError:
                # Временная ошибка сети/Telegram — попробуем ещё раз на следующем тике.
                logger.exception("Не удалось отправить напоминание #%s", reminder.id)
            else:
                logger.info("Отправлено напоминание #%s в chat=%s", reminder.id, reminder.chat_id)
                self.db.delete_by_id(reminder.id)
