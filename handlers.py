"""Обработчики команд Telegram-бота."""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Awaitable, Callable

from aiogram import BaseMiddleware, Router
from aiogram.filters import Command, CommandObject, CommandStart
from aiogram.types import Message, TelegramObject

from config import Config
from db import ReminderDB
from timeparse import ReminderParseError, format_dt, parse_reminder

logger = logging.getLogger(__name__)

START_TEXT = (
    "Привет! Я бот-напоминалка ⏰\n"
    "Я пришлю сообщение в этот чат в нужное время — нужно только попросить.\n\n"
    "📝 Как добавить напоминание\n"
    "Напиши /add, затем время и текст напоминания. Примеры:\n"
    "• /add 18:30 Позвонить маме — сегодня в 18:30 (если время прошло — завтра)\n"
    "• /add +15m Проверить сборку — через 15 минут\n"
    "• /add +1h30m Позвонить — через 1 час 30 минут\n"
    "• /add 28.12 09:00 Созвон — 28 декабря в 09:00\n"
    "• /add 31.12.2026 23:59 Салют — конкретная дата\n"
    "• /add 2026-12-31 23:59 Салют — дата в формате ГГГГ-ММ-ДД\n"
    "В относительном времени работают единицы d/д (дни), h/ч (часы), m/м (минуты), s/с (секунды), их можно комбинировать.\n\n"
    "📋 Как посмотреть напоминания\n"
    "/list — покажет список активных напоминаний с номерами.\n\n"
    "🗑 Как удалить\n"
    "• /del 3 — удалить напоминание №3 (номер смотри в /list)\n"
    "• /clear — удалить все свои напоминания в этом чате\n\n"
    "ℹ️ Полезно знать\n"
    "• /help — показать эту справку\n"
    "• Напоминания привязаны к чату: в группе каждый видит и удаляет только свои\n"
    "• Время вводится и показывается в твоём часовом поясе"
)

HELP_TEXT = START_TEXT


def tz_label(offset_hours: float) -> str:
    total_minutes = int(round(offset_hours * 60))
    sign = "+" if total_minutes >= 0 else "-"
    hours, minutes = divmod(abs(total_minutes), 60)
    return f"UTC{sign}{hours:02d}:{minutes:02d}"


class AllowListMiddleware(BaseMiddleware):
    """Если задан ALLOWED_USER_IDS — пускаем только перечисленных пользователей."""

    def __init__(self, allowed_user_ids: frozenset[int]) -> None:
        self.allowed = allowed_user_ids

    async def __call__(
        self,
        handler: Callable[[TelegramObject, dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: dict[str, Any],
    ) -> Any:
        if self.allowed:
            user = data.get("event_from_user")
            if user is None or user.id not in self.allowed:
                if isinstance(event, Message):
                    await event.answer(
                        "⛔ Доступ к боту ограничен.\n"
                        f"Твой ID: {getattr(user, 'id', 'неизвестно')} — попроси владельца добавить его в ALLOWED_USER_IDS."
                    )
                return None
        return await handler(event, data)


def build_router(config: Config, db: ReminderDB) -> Router:
    router = Router(name="reminders")
    router.message.outer_middleware(AllowListMiddleware(config.allowed_user_ids))

    tz = config.tz
    tz_text = tz_label(config.timezone_offset_hours)

    def user_key(message: Message) -> tuple[int, int] | None:
        if message.from_user is None:
            return None
        return message.chat.id, message.from_user.id

    @router.message(CommandStart())
    @router.message(Command("help"))
    async def cmd_start(message: Message) -> None:
        await message.answer(f"{START_TEXT}\n\nЧасовой пояс: {tz_text}")

    @router.message(Command("add"))
    async def cmd_add(message: Message, command: CommandObject) -> None:
        key = user_key(message)
        if key is None:
            return
        chat_id, user_id = key
        try:
            remind_local, text = parse_reminder(command.args or "", datetime.now(tz))
        except ReminderParseError as exc:
            await message.answer(f"⚠️ {exc}")
            return

        reminder = db.add(
            chat_id=chat_id,
            user_id=user_id,
            text=text,
            remind_at_utc=remind_local.astimezone(timezone.utc),
        )
        logger.info(
            "Создано напоминание #%s для chat=%s user=%s на %s",
            reminder.id,
            chat_id,
            user_id,
            reminder.remind_at.isoformat(),
        )
        await message.answer(
            f"✅ Напоминание #{reminder.id} создано\n"
            f"🕒 {format_dt(remind_local)} ({tz_text})\n"
            f"📝 {text}"
        )

    @router.message(Command("list"))
    async def cmd_list(message: Message) -> None:
        key = user_key(message)
        if key is None:
            return
        chat_id, user_id = key
        reminders = db.list_for_user(chat_id, user_id)
        if not reminders:
            await message.answer("📭 Активных напоминаний нет.")
            return
        lines = ["📋 Твои напоминания:"]
        for reminder in reminders:
            local_dt = reminder.remind_at.astimezone(tz)
            lines.append(f"• #{reminder.id} — {format_dt(local_dt)} — {reminder.text}")
        lines.append("")
        lines.append("Удалить: /del <номер>, удалить все: /clear")
        await message.answer("\n".join(lines))

    @router.message(Command("del"))
    async def cmd_del(message: Message, command: CommandObject) -> None:
        key = user_key(message)
        if key is None:
            return
        chat_id, user_id = key
        raw_id = (command.args or "").strip()
        if not raw_id.isdigit():
            await message.answer("Использование: /del <номер>\nНомера смотри в /list")
            return
        if db.delete_for_user(int(raw_id), chat_id, user_id):
            await message.answer(f"🗑 Напоминание #{raw_id} удалено.")
        else:
            await message.answer(
                f"❓ Напоминание #{raw_id} не найдено. Проверь список: /list"
            )

    @router.message(Command("clear"))
    async def cmd_clear(message: Message) -> None:
        key = user_key(message)
        if key is None:
            return
        chat_id, user_id = key
        removed = db.clear_for_user(chat_id, user_id)
        if removed:
            await message.answer(f"🗑 Удалено напоминаний: {removed}.")
        else:
            await message.answer("📭 Активных напоминаний и так нет.")

    @router.message()
    async def fallback(message: Message) -> None:
        await message.answer(
            "Не понял сообщение 🤔\n\n"
            "Чтобы создать напоминание, напиши, например:\n"
            "/add 18:30 Позвонить маме\n\n"
            "Все команды: /help"
        )

    return router
