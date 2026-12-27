// Telegram-бот «Напоминалка» для Cloudflare Workers (бесплатный тариф).
// Принимает вебхук Telegram, хранит напоминания в SQLite Durable Object
// и присылает их по будильнику (alarm) без опроса Telegram.

import { DurableObject } from "cloudflare:workers";

import {
  HELP_TEXT,
  ReminderParseError,
  buildReminderMessage,
  formatDt,
  getOffsetHours,
  offsetMinutesFromHours,
  parseAllowedUserIds,
  parseCommand,
  parseReminder,
  splitMessage,
  tzLabel,
} from "./lib.js";

const RETRY_DELAY_MS = 5_000;
const DUE_LIMIT = 100;
const FALLBACK_TEXT =
  "Не понял сообщение 🤔\n\n" +
  "Чтобы создать напоминание, напиши, например:\n" +
  "/add 18:30 Позвонить маме\n\n" +
  "Все команды: /help";
const DEL_USAGE = "Использование: /del <номер>\nНомера смотри в /list";

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) {
    diff |= left[i] ^ right[i];
  }
  return diff === 0;
}

export class ReminderStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.env = env;
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS reminders (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        chat_id    INTEGER NOT NULL,
        user_id    INTEGER NOT NULL,
        text       TEXT    NOT NULL,
        remind_at  INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      )
    `);
    this.sql.exec(
      "CREATE INDEX IF NOT EXISTS idx_reminders_due ON reminders (remind_at)",
    );
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname === "/update") {
      const update = await request.json();
      await this.handleUpdate(update);
      return Response.json({ ok: true });
    }
    return new Response("Not found", { status: 404 });
  }

  async handleUpdate(update) {
    const message = update?.message;
    if (!message || typeof message !== "object") return;

    const chatId = message.chat?.id;
    // В сыром JSON Telegram поле называется "from"; from_user — это имя в моделях aiogram.
    const user = message.from ?? message.from_user;
    if (chatId === undefined || chatId === null || !user) return;
    const userId = user.id;

    const allowed = parseAllowedUserIds(this.env.ALLOWED_USER_IDS);
    if (allowed.size > 0 && !allowed.has(userId)) {
      await this.reply(
        chatId,
        "⛔ Доступ к боту ограничен.\n" +
          `Твой ID: ${userId} — попроси владельца добавить его в ALLOWED_USER_IDS.`,
      );
      return;
    }

    const offsetHours = getOffsetHours(this.env);
    const offsetMin = offsetMinutesFromHours(offsetHours);
    const tzText = tzLabel(offsetHours);
    const command = parseCommand(message.text);

    if (!command) {
      await this.reply(chatId, FALLBACK_TEXT);
      return;
    }

    switch (command.name) {
      case "start":
      case "help": {
        await this.reply(chatId, `${HELP_TEXT}\n\nЧасовой пояс: ${tzText}`);
        return;
      }

      case "add": {
        let parsed;
        try {
          parsed = parseReminder(command.args, Date.now(), offsetMin);
        } catch (error) {
          const text =
            error instanceof ReminderParseError
              ? error.message
              : "Не удалось разобрать время напоминания.";
          if (!(error instanceof ReminderParseError)) {
            console.error("Ошибка разбора напоминания", error);
          }
          await this.reply(chatId, `⚠️ ${text}`);
          return;
        }

        const id = await this.addReminder(
          chatId,
          userId,
          parsed.text,
          parsed.remindAtMs,
        );
        console.log(
          `Создано напоминание #${id} для chat=${chatId} user=${userId} на ${new Date(parsed.remindAtMs).toISOString()}`,
        );
        await this.reply(
          chatId,
          `✅ Напоминание #${id} создано\n` +
            `🕒 ${formatDt(parsed.remindAtMs, offsetMin)} (${tzText})\n` +
            `📝 ${parsed.text}`,
        );
        return;
      }

      case "list": {
        const reminders = this.listForUser(chatId, userId);
        if (reminders.length === 0) {
          await this.reply(chatId, "📭 Активных напоминаний нет.");
          return;
        }
        const lines = ["📋 Твои напоминания:"];
        for (const reminder of reminders) {
          lines.push(
            `• #${reminder.id} — ${formatDt(reminder.remindAtMs, offsetMin)} — ${reminder.text}`,
          );
        }
        lines.push("");
        lines.push("Удалить: /del <номер>, удалить все: /clear");
        await this.reply(chatId, lines.join("\n"));
        return;
      }

      case "del": {
        const rawId = command.args.trim();
        if (!/^\d+$/.test(rawId)) {
          await this.reply(chatId, DEL_USAGE);
          return;
        }
        const reminderId = Number(rawId);
        const deleted =
          Number.isSafeInteger(reminderId) &&
          this.deleteForUser(reminderId, chatId, userId);
        if (deleted) {
          await this.scheduleNext();
          await this.reply(chatId, `🗑 Напоминание #${rawId} удалено.`);
        } else {
          await this.reply(
            chatId,
            `❓ Напоминание #${rawId} не найдено. Проверь список: /list`,
          );
        }
        return;
      }

      case "clear": {
        const removed = this.clearForUser(chatId, userId);
        if (removed > 0) {
          await this.scheduleNext();
          await this.reply(chatId, `🗑 Удалено напоминаний: ${removed}.`);
        } else {
          await this.reply(chatId, "📭 Активных напоминаний и так нет.");
        }
        return;
      }

      default:
        await this.reply(chatId, FALLBACK_TEXT);
    }
  }

  async addReminder(chatId, userId, text, remindAtMs) {
    const row = this.sql
      .exec(
        "INSERT INTO reminders (chat_id, user_id, text, remind_at, created_at) " +
          "VALUES (?, ?, ?, ?, ?) RETURNING id",
        chatId,
        userId,
        text,
        remindAtMs,
        Date.now(),
      )
      .one();
    await this.scheduleNext();
    return Number(row.id);
  }

  listForUser(chatId, userId) {
    return this.sql
      .exec(
        "SELECT id, chat_id, user_id, text, remind_at FROM reminders " +
          "WHERE chat_id = ? AND user_id = ? ORDER BY remind_at",
        chatId,
        userId,
      )
      .toArray()
      .map((row) => this.rowToReminder(row));
  }

  deleteForUser(reminderId, chatId, userId) {
    const rows = this.sql
      .exec(
        "DELETE FROM reminders WHERE id = ? AND chat_id = ? AND user_id = ? RETURNING id",
        reminderId,
        chatId,
        userId,
      )
      .toArray();
    return rows.length > 0;
  }

  clearForUser(chatId, userId) {
    const rows = this.sql
      .exec(
        "DELETE FROM reminders WHERE chat_id = ? AND user_id = ? RETURNING id",
        chatId,
        userId,
      )
      .toArray();
    return rows.length;
  }

  deleteById(reminderId) {
    this.sql.exec("DELETE FROM reminders WHERE id = ?", reminderId);
  }

  rowToReminder(row) {
    return {
      id: Number(row.id),
      chatId: Number(row.chat_id),
      userId: Number(row.user_id),
      text: String(row.text),
      remindAtMs: Number(row.remind_at),
    };
  }

  /** Ставит будильник на ближайшее напоминание (или снимает его). */
  async scheduleNext() {
    const row = this.sql
      .exec("SELECT MIN(remind_at) AS next_at FROM reminders")
      .one();
    const nextAt = row?.next_at === null || row?.next_at === undefined
      ? null
      : Number(row.next_at);
    const current = await this.ctx.storage.getAlarm();

    if (nextAt === null) {
      if (current !== null) await this.ctx.storage.deleteAlarm();
      return;
    }

    const desired = Math.max(nextAt, Date.now() + 50);
    if (current !== desired) {
      await this.ctx.storage.setAlarm(desired);
    }
  }

  async alarm() {
    try {
      const hasTransientError = await this.processDue();
      if (hasTransientError) {
        // Временная ошибка Telegram/сети — попробуем ещё раз чуть позже.
        await this.ctx.storage.setAlarm(Date.now() + RETRY_DELAY_MS);
      } else {
        await this.scheduleNext();
      }
    } catch (error) {
      console.error("Ошибка в обработчике будильника", error);
      try {
        await this.ctx.storage.setAlarm(Date.now() + RETRY_DELAY_MS);
      } catch (nested) {
        console.error("Не удалось перепланировать будильник", nested);
      }
    }
  }

  async processDue() {
    const now = Date.now();
    const offsetMin = offsetMinutesFromHours(getOffsetHours(this.env));
    const rows = this.sql
      .exec(
        "SELECT id, chat_id, user_id, text, remind_at FROM reminders " +
          "WHERE remind_at <= ? ORDER BY remind_at LIMIT ?",
        now,
        DUE_LIMIT,
      )
      .toArray();

    let hasTransientError = false;
    for (const row of rows) {
      const reminder = this.rowToReminder(row);
      const text = buildReminderMessage(reminder, offsetMin);
      const result = await this.sendTelegram("sendMessage", {
        chat_id: reminder.chatId,
        text,
        link_preview_options: { is_disabled: true },
      });

      if (result.ok) {
        this.deleteById(reminder.id);
        console.log(
          `Отправлено напоминание #${reminder.id} в chat=${reminder.chatId}`,
        );
      } else if (result.errorCode === 403 || result.errorCode === 400) {
        this.deleteById(reminder.id);
        console.log(
          `Напоминание #${reminder.id} удалено: чат ${reminder.chatId} недоступен (${result.description})`,
        );
      } else {
        hasTransientError = true;
        console.error(
          `Не удалось отправить напоминание #${reminder.id}: ${result.description}`,
        );
        break;
      }
    }
    return hasTransientError;
  }

  async sendTelegram(method, payload) {
    const token = this.env.BOT_TOKEN;
    if (!token) {
      console.error("BOT_TOKEN не задан в секретах Worker");
      return { ok: false, errorCode: 0, description: "BOT_TOKEN не задан" };
    }
    const apiBase = String(
      this.env.TELEGRAM_API_BASE || "https://api.telegram.org",
    ).replace(/\/+$/, "");

    let response;
    try {
      response = await fetch(`${apiBase}/bot${token}/${method}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (error) {
      console.error("Сетевая ошибка при обращении к Telegram", error);
      return {
        ok: false,
        errorCode: 0,
        description: `сетевая ошибка: ${error?.message || error}`,
      };
    }

    let data = null;
    try {
      data = await response.json();
    } catch {
      // Ниже используем HTTP-статус.
    }
    const ok = response.ok && data?.ok === true;
    return {
      ok,
      errorCode: data?.error_code ?? response.status,
      description: data?.description ?? response.statusText ?? "unknown error",
    };
  }

  async sendText(chatId, text) {
    let sent = 0;
    for (const chunk of splitMessage(text)) {
      const result = await this.sendTelegram("sendMessage", {
        chat_id: chatId,
        text: chunk,
        link_preview_options: { is_disabled: true },
      });
      if (!result.ok) {
        console.error(
          `Не удалось отправить сообщение в chat=${chatId}: ${result.description}`,
        );
        return false;
      }
      sent += 1;
    }
    return sent > 0;
  }

  async reply(chatId, text) {
    try {
      await this.sendText(chatId, text);
    } catch (error) {
      // Ошибка ответа не должна приводить к повторной доставке вебхука
      // и повторному созданию напоминания.
      console.error("Ошибка при отправке ответа", error);
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET") {
      return Response.json({ ok: true, service: "napomnytebebot" });
    }
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }
    if (url.pathname !== "/" && url.pathname !== "/telegram/webhook") {
      return new Response("Not found", { status: 404 });
    }

    const expectedSecret = env.TELEGRAM_WEBHOOK_SECRET;
    if (!expectedSecret) {
      console.error("TELEGRAM_WEBHOOK_SECRET не задан в секретах Worker");
      return new Response("Webhook is not configured", { status: 500 });
    }
    const providedSecret =
      request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "";
    if (!safeEqual(providedSecret, expectedSecret)) {
      return new Response("Forbidden", { status: 403 });
    }

    let update;
    try {
      update = await request.json();
    } catch {
      return new Response("Bad Request", { status: 400 });
    }
    if (!update || typeof update !== "object" || Array.isArray(update)) {
      return new Response("Bad Request", { status: 400 });
    }

    const stub = env.REMINDERS.get(env.REMINDERS.idFromName("global"));
    try {
      const response = await stub.fetch("https://reminders.internal/update", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(update),
      });
      if (!response.ok) {
        console.error("Durable Object вернул ошибку", response.status);
        return new Response("Internal error", { status: 500 });
      }
    } catch (error) {
      console.error("Ошибка обработки обновления", error);
      return new Response("Internal error", { status: 500 });
    }
    return Response.json({ ok: true });
  },
};
