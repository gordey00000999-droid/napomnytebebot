"""Точка входа: запуск Telegram-бота-напоминалки."""

from __future__ import annotations

import asyncio
import contextlib
import logging
import os

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties

from config import load_config
from db import ReminderDB
from handlers import build_router
from scheduler import ReminderScheduler

logger = logging.getLogger(__name__)


async def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    )
    config = load_config()
    logger.info(
        "База данных: %s | часовой пояс: UTC%+g",
        os.path.abspath(config.db_path),
        config.timezone_offset_hours,
    )
    db = ReminderDB(config.db_path)
    bot = Bot(
        token=config.bot_token,
        default=DefaultBotProperties(link_preview_is_disabled=True),
    )
    dp = Dispatcher()
    dp.include_router(build_router(config, db))

    scheduler = ReminderScheduler(bot, db, config.check_interval_seconds, config.tz)
    scheduler_task: asyncio.Task[None] | None = None

    @dp.startup.register
    async def on_startup(*_args: object, **_kwargs: object) -> None:
        nonlocal scheduler_task
        scheduler_task = asyncio.create_task(scheduler.run(), name="reminder-scheduler")
        me = await bot.get_me()
        logger.info("Бот запущен: @%s", me.username)

    @dp.shutdown.register
    async def on_shutdown(*_args: object, **_kwargs: object) -> None:
        nonlocal scheduler_task
        if scheduler_task is not None:
            scheduler_task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await scheduler_task
            scheduler_task = None
        db.close()
        logger.info("Бот остановлен")

    try:
        await dp.start_polling(bot)
    finally:
        with contextlib.suppress(Exception):
            await bot.session.close()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("Остановлено пользователем (Ctrl+C).")
    except RuntimeError as exc:
        raise SystemExit(f"Ошибка запуска: {exc}") from None
