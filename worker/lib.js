// Чистые функции бота: разбор времени, форматирование и текст сообщений.
// Не зависят от Cloudflare API, поэтому покрываются обычными unit-тестами.

export const START_TEXT =
  "Привет! Я бот-напоминалка ⏰\n" +
  "Я пришлю сообщение в этот чат в нужное время — нужно только попросить.\n\n" +
  "📝 Как добавить напоминание\n" +
  "Напиши /add, затем время и текст напоминания. Примеры:\n" +
  "• /add 18:30 Позвонить маме — сегодня в 18:30 (если время прошло — завтра)\n" +
  "• /add +15m Проверить сборку — через 15 минут\n" +
  "• /add +1h30m Позвонить — через 1 час 30 минут\n" +
  "• /add 28.12 09:00 Созвон — 28 декабря в 09:00\n" +
  "• /add 31.12.2026 23:59 Салют — конкретная дата\n" +
  "• /add 2026-12-31 23:59 Салют — дата в формате ГГГГ-ММ-ДД\n" +
  "В относительном времени работают единицы d/д (дни), h/ч (часы), m/м (минуты), s/с (секунды), их можно комбинировать.\n\n" +
  "📋 Как посмотреть напоминания\n" +
  "/list — покажет список активных напоминаний с номерами.\n\n" +
  "🗑 Как удалить\n" +
  "• /del 3 — удалить напоминание №3 (номер смотри в /list)\n" +
  "• /clear — удалить все свои напоминания в этом чате\n\n" +
  "ℹ️ Полезно знать\n" +
  "• /help — показать эту справку\n" +
  "• Напоминания привязаны к чату: в группе каждый видит и удаляет только свои\n" +
  "• Время вводится и показывается в твоём часовом поясе";

export const HELP_TEXT = START_TEXT;

export class ReminderParseError extends Error {
  constructor(message) {
    super(message);
    this.name = "ReminderParseError";
  }
}

export function pad2(value) {
  return String(value).padStart(2, "0");
}

export function getOffsetHours(env = {}) {
  const raw = String(env.TIMEZONE_OFFSET ?? "").trim();
  if (!raw) return 3.0;
  const value = Number(raw);
  return Number.isFinite(value) ? value : 3.0;
}

export function offsetMinutesFromHours(offsetHours) {
  return Math.round(offsetHours * 60);
}

export function tzLabel(offsetHours) {
  const totalMinutes = Math.round(offsetHours * 60);
  const sign = totalMinutes >= 0 ? "+" : "-";
  const abs = Math.abs(totalMinutes);
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  return `UTC${sign}${pad2(hours)}:${pad2(minutes)}`;
}

export function parseAllowedUserIds(raw) {
  const result = new Set();
  const text = String(raw ?? "").trim();
  if (!text) return result;
  for (const part of text.replace(/\s+/g, "").split(",")) {
    if (!part) continue;
    const id = Number(part);
    if (!Number.isSafeInteger(id)) {
      throw new Error("ALLOWED_USER_IDS должен быть списком числовых ID через запятую");
    }
    result.add(id);
  }
  return result;
}

/** Компоненты локального времени для фиксированного смещения от UTC. */
export function localParts(utcMs, offsetMinutes) {
  const d = new Date(utcMs + offsetMinutes * 60_000);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
  };
}

/** Переводит локальные «настенные» компоненты в UTC-миллисекунды. */
export function localToUtcMs(year, month, day, hour, minute, second = 0, offsetMinutes = 0) {
  return Date.UTC(year, month - 1, day, hour, minute, second, 0) - offsetMinutes * 60_000;
}

export function isValidLocalDate(year, month, day, hour, minute) {
  if (
    !Number.isInteger(year) ||
    year < 1 ||
    year > 9999 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return false;
  }
  const d = new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day &&
    d.getUTCHours() === hour &&
    d.getUTCMinutes() === minute
  );
}

const RELATIVE_RE =
  /^\+\s*(?:(\d+)\s*(?:d|д))?\s*(?:(\d+)\s*(?:h|ч))?\s*(?:(\d+)\s*(?:m|м))?\s*(?:(\d+)\s*(?:s|с))?\s*([\s\S]+)$/i;
const ISO_DATE_RE = /^(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2})[:.](\d{2})\s+([\s\S]+)$/;
const DMY_DATE_RE = /^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?\s+(\d{1,2})[:.](\d{2})\s+([\s\S]+)$/;
const TIME_ONLY_RE = /^(\d{1,2})[:.](\d{2})\s+([\s\S]+)$/;

const GENERIC_PARSE_ERROR =
  "Не понял время. Примеры:\n" +
  "• /add 18:30 Позвонить маме\n" +
  "• /add +15m Проверить сборку\n" +
  "• /add 28.12 09:00 Созвон\n" +
  "• /add 2026-12-31 23:59 Салют";

/**
 * Разобрать аргументы /add.
 * @returns {{remindAtMs: number, text: string}}
 */
export function parseReminder(raw, nowMs, offsetMinutes) {
  const args = String(raw ?? "").trim();
  if (!args) {
    throw new ReminderParseError("Пусто. Используй: /add 18:30 Позвонить маме");
  }

  let match = RELATIVE_RE.exec(args);
  if (match && (match[1] || match[2] || match[3] || match[4])) {
    const days = Number(match[1] || 0);
    const hours = Number(match[2] || 0);
    const minutes = Number(match[3] || 0);
    const seconds = Number(match[4] || 0);
    const delta =
      days * 86_400_000 + hours * 3_600_000 + minutes * 60_000 + seconds * 1_000;
    if (delta <= 0) {
      throw new ReminderParseError("Время должно быть больше нуля, например: +10m");
    }
    return { remindAtMs: nowMs + delta, text: match[5].trim() };
  }

  const now = localParts(nowMs, offsetMinutes);

  match = ISO_DATE_RE.exec(args);
  if (match) {
    const [year, month, day, hour, minute] = match.slice(1, 6).map(Number);
    if (!isValidLocalDate(year, month, day, hour, minute)) {
      throw new ReminderParseError("Некорректная дата или время.");
    }
    const target = localToUtcMs(year, month, day, hour, minute, 0, offsetMinutes);
    if (target <= nowMs) {
      throw new ReminderParseError("Это время уже прошло — укажи будущее.");
    }
    return { remindAtMs: target, text: match[6].trim() };
  }

  match = DMY_DATE_RE.exec(args);
  if (match) {
    const day = Number(match[1]);
    const month = Number(match[2]);
    const yearRaw = match[3];
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const text = match[6].trim();

    if (yearRaw) {
      const year = Number(yearRaw);
      if (!isValidLocalDate(year, month, day, hour, minute)) {
        throw new ReminderParseError("Некорректная дата или время.");
      }
      const target = localToUtcMs(year, month, day, hour, minute, 0, offsetMinutes);
      if (target <= nowMs) {
        throw new ReminderParseError("Это время уже прошло — укажи будущее.");
      }
      return { remindAtMs: target, text };
    }

    for (const year of [now.year, now.year + 1]) {
      if (!isValidLocalDate(year, month, day, hour, minute)) {
        throw new ReminderParseError("Некорректная дата или время.");
      }
      const target = localToUtcMs(year, month, day, hour, minute, 0, offsetMinutes);
      if (target > nowMs) {
        return { remindAtMs: target, text };
      }
    }
    throw new ReminderParseError("Не удалось подобрать дату.");
  }

  match = TIME_ONLY_RE.exec(args);
  if (match) {
    const hour = Number(match[1]);
    const minute = Number(match[2]);
    const text = match[3].trim();
    if (!isValidLocalDate(now.year, now.month, now.day, hour, minute)) {
      throw new ReminderParseError("Некорректное время, формат: ЧЧ:ММ");
    }
    let target = localToUtcMs(now.year, now.month, now.day, hour, minute, 0, offsetMinutes);
    if (target <= nowMs) {
      target += 86_400_000;
    }
    return { remindAtMs: target, text };
  }

  throw new ReminderParseError(GENERIC_PARSE_ERROR);
}

/** Красивое представление даты в локальном времени: ДД.ММ.ГГГГ ЧЧ:ММ. */
export function formatDt(utcMs, offsetMinutes) {
  const p = localParts(utcMs, offsetMinutes);
  return `${pad2(p.day)}.${pad2(p.month)}.${String(p.year).padStart(4, "0")} ${pad2(p.hour)}:${pad2(p.minute)}`;
}

export function buildReminderMessage(reminder, offsetMinutes) {
  return (
    `⏰ Напоминание #${reminder.id}\n` +
    `🕒 ${formatDt(reminder.remindAtMs, offsetMinutes)}\n\n` +
    `${reminder.text}`
  );
}

/** Разбивает длинный текст на сообщения не длиннее лимита Telegram. */
export function splitMessage(text, maxLength = 4000) {
  const value = String(text ?? "");
  if (value.length <= maxLength) return value ? [value] : [];
  const chunks = [];
  let rest = value;
  while (rest.length > maxLength) {
    let cut = rest.lastIndexOf("\n", maxLength);
    if (cut < Math.floor(maxLength * 0.5)) cut = maxLength;
    chunks.push(rest.slice(0, cut));
    rest = rest.slice(cut).replace(/^\n+/, "");
  }
  if (rest) chunks.push(rest);
  return chunks;
}

/** Разбирает сообщение вида «/add@bot аргументы». */
export function parseCommand(text) {
  if (typeof text !== "string") return null;
  const trimmed = text.trimStart();
  if (!trimmed.startsWith("/")) return null;
  const match = /^\/([A-Za-z0-9_]+)(?:@[A-Za-z0-9_]+)?(?:\s+([\s\S]*))?$/.exec(trimmed);
  if (!match) return null;
  return { name: match[1].toLowerCase(), args: match[2] ?? "" };
}
