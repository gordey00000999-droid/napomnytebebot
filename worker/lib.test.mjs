import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_LANG,
  LANGUAGES,
  buildStartText,
  helpText,
  isSupportedLang,
  languagePickerKeyboard,
  languagePickerPrompt,
  t,
} from "./i18n.js";
import {
  HELP_TEXT,
  START_TEXT,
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

const MSK_OFFSET_HOURS = 3;
const MSK_OFFSET_MIN = offsetMinutesFromHours(MSK_OFFSET_HOURS);
// 27.12.2026 12:00 UTC+3
const NOW_MS = Date.UTC(2026, 11, 27, 9, 0, 0);

function parse(raw) {
  return parseReminder(raw, NOW_MS, MSK_OFFSET_MIN);
}

test("относительное время: минуты", () => {
  const result = parse("+15m Проверить сборку");
  assert.equal(result.remindAtMs, NOW_MS + 15 * 60_000);
  assert.equal(result.text, "Проверить сборку");
});

test("относительное время: комбинированное", () => {
  const result = parse("+1h30m Позвонить");
  assert.equal(result.remindAtMs, NOW_MS + 90 * 60_000);
  assert.equal(result.text, "Позвонить");
});

test("относительное время: кириллические единицы и дни", () => {
  const result = parse("+2д 3ч дедлайн");
  assert.equal(result.remindAtMs, NOW_MS + (2 * 24 + 3) * 3600_000);
  assert.equal(result.text, "дедлайн");
});

test("относительное время: секунды", () => {
  const result = parse("+30s тест");
  assert.equal(result.remindAtMs, NOW_MS + 30_000);
  assert.equal(result.text, "тест");
});

test("время сегодня", () => {
  const result = parse("18:30 Позвонить маме");
  assert.equal(result.remindAtMs, Date.UTC(2026, 11, 27, 15, 30, 0));
  assert.equal(result.text, "Позвонить маме");
});

test("прошедшее время переносится на завтра", () => {
  const result = parse("09:00 Утренняя зарядка");
  assert.equal(result.remindAtMs, Date.UTC(2026, 11, 28, 6, 0, 0));
});

test("дата ДД.ММ без года в будущем", () => {
  const result = parse("28.12 09:00 Созвон");
  assert.equal(result.remindAtMs, Date.UTC(2026, 11, 28, 6, 0, 0));
  assert.equal(result.text, "Созвон");
});

test("дата ДД.ММ без года переносится на следующий год", () => {
  const result = parse("05.01 10:00 Салют");
  assert.equal(result.remindAtMs, Date.UTC(2027, 0, 5, 7, 0, 0));
});

test("дата ДД.ММ.ГГГГ", () => {
  const result = parse("31.12.2026 23:59 Салют");
  assert.equal(result.remindAtMs, Date.UTC(2026, 11, 31, 20, 59, 0));
});

test("ISO-дата", () => {
  const result = parse("2026-12-31 23:59 Салют");
  assert.equal(result.remindAtMs, Date.UTC(2026, 11, 31, 20, 59, 0));
  assert.equal(result.text, "Салют");
});

test("текст с пробелами сохраняется", () => {
  const result = parse("18:30 Купить хлеб, молоко и сыр");
  assert.equal(result.text, "Купить хлеб, молоко и сыр");
});

for (const raw of [
  "",
  "   ",
  "просто текст",
  "+0m ничего",
  "25:00 некорректно",
  "32.12 10:00 нет такого дня",
  "01.01.2020 10:00 прошлое",
  "2026-12-27 12:00 ровно сейчас",
]) {
  test(`некорректный ввод: ${JSON.stringify(raw)}`, () => {
    assert.throws(() => parse(raw), ReminderParseError);
  });
}

test("приветствие /start рассказывает про основные команды", () => {
  assert.equal(HELP_TEXT, START_TEXT);
  const text = START_TEXT;
  assert.ok(text.startsWith("Привет! Я бот-напоминалка"));
  for (const snippet of [
    "Как добавить напоминание",
    "/add 18:30 Позвонить маме",
    "/add +15m Проверить сборку",
    "+1h30m",
    "Как посмотреть напоминания",
    "/list",
    "Как удалить",
    "/del 3",
    "/clear",
    "/help",
    "/language",
  ]) {
    assert.ok(text.includes(snippet), `нет фрагмента: ${snippet}`);
  }
});

test("список языков: русский, английский, казахский и другие", () => {
  const codes = LANGUAGES.map((lang) => lang.code);
  for (const required of ["ru", "en", "kk"]) {
    assert.ok(codes.includes(required), `нет языка ${required}`);
  }
  for (const lang of LANGUAGES) {
    assert.ok(isSupportedLang(lang.code));
    assert.ok(lang.name.length > 0);
  }
  assert.equal(isSupportedLang("xx"), false);
  assert.equal(isSupportedLang(""), false);
  assert.equal(DEFAULT_LANG, "ru");
});

test("у каждого языка есть полный набор строк без незаполненных плейсхолдеров", () => {
  for (const { code } of LANGUAGES) {
    const help = helpText(code);
    for (const command of ["/add", "/list", "/del", "/clear", "/help", "/language"]) {
      assert.ok(help.includes(command), `${code}: в справке нет ${command}`);
    }
    const start = buildStartText(code, "UTC+03:00");
    assert.ok(start.includes("UTC+03:00"), `${code}: нет часового пояса`);
    assert.ok(start.startsWith(help), `${code}: приветствие должно начинаться со справки`);

    const sample = [
      t(code, "timezone"),
      t(code, "chooseLanguage"),
      t(code, "fallback"),
      t(code, "accessDenied", { userId: 42 }),
      t(code, "parseFailed"),
      t(code, "delUsage"),
      t(code, "added", { id: 1, dt: "28.12.2026 09:00", tz: "UTC+03:00", text: "Тест" }),
      t(code, "listEmpty"),
      t(code, "listHeader"),
      t(code, "listItem", { id: 1, dt: "28.12.2026 09:00", text: "Тест" }),
      t(code, "listFooter"),
      t(code, "deleted", { id: 1 }),
      t(code, "notFound", { id: 1 }),
      t(code, "cleared", { count: 2 }),
      t(code, "clearEmpty"),
      t(code, "reminder", { id: 1, dt: "28.12.2026 09:00", text: "Тест" }),
      ...["empty", "zero", "invalidDateTime", "inPast", "dateNotFound", "invalidTime", "generic"].map(
        (key) => t(code, `errors.${key}`),
      ),
    ];
    for (const value of sample) {
      assert.ok(typeof value === "string" && value.length > 0, `${code}: пустая строка`);
      assert.ok(!/\{\w+\}/.test(value), `${code}: незаполненный плейсхолдер в «${value}»`);
    }
    assert.ok(!t(code, "accessDenied", { userId: 42 }).includes("{userId}"));
  }
});

test("языки дают разный текст приветствия", () => {
  assert.ok(helpText("ru").startsWith("Привет!"));
  assert.ok(helpText("en").includes("How to add a reminder"));
  assert.ok(helpText("kk").includes("Еске салғышты қалай қосуға болады"));
  assert.ok(helpText("uk").includes("Як додати нагадування"));
  assert.ok(helpText("es").includes("Cómo añadir un recordatorio"));
  assert.ok(helpText("de").includes("Erinnerung hinzufügen"));
  assert.ok(helpText("fr").includes("Ajouter un rappel"));
  assert.ok(helpText("tr").includes("Hatırlatıcı nasıl eklenir"));
  assert.equal(new Set(LANGUAGES.map((l) => helpText(l.code))).size, LANGUAGES.length);
  assert.equal(helpText("xx"), helpText("ru"));
});

test("сообщение напоминания переводится на выбранный язык", () => {
  const reminder = { id: 3, remindAtMs: Date.UTC(2026, 11, 28, 6, 5, 0), text: "Созвон" };
  assert.equal(
    buildReminderMessage(reminder, MSK_OFFSET_MIN, "en"),
    "⏰ Reminder #3\n🕒 28.12.2026 09:05\n\nСозвон",
  );
  assert.equal(
    buildReminderMessage(reminder, MSK_OFFSET_MIN, "kk"),
    "⏰ Еске салғыш #3\n🕒 28.12.2026 09:05\n\nСозвон",
  );
  assert.equal(
    buildReminderMessage(reminder, MSK_OFFSET_MIN, "unknown"),
    "⏰ Напоминание #3\n🕒 28.12.2026 09:05\n\nСозвон",
  );
});

test("клавиатура выбора языка", () => {
  const markup = languagePickerKeyboard(null);
  const buttons = markup.inline_keyboard.flat();
  assert.equal(buttons.length, LANGUAGES.length);
  assert.deepEqual(
    buttons.map((b) => b.callback_data),
    LANGUAGES.map((l) => `lang:${l.code}`),
  );
  assert.ok(buttons.every((b) => b.text.length > 0));
  assert.ok(buttons.every((b) => !b.text.includes("✓")));

  const withCurrent = languagePickerKeyboard("en").inline_keyboard.flat();
  const en = withCurrent.find((b) => b.callback_data === "lang:en");
  const ru = withCurrent.find((b) => b.callback_data === "lang:ru");
  assert.ok(en.text.endsWith("✓"));
  assert.ok(!ru.text.includes("✓"));

  assert.ok(languagePickerPrompt(null).includes("Choose your language"));
  assert.ok(languagePickerPrompt("kk").includes("тілін таңдаңыз"));
});

test("форматирование даты", () => {
  const ms = Date.UTC(2026, 11, 28, 6, 5, 0);
  assert.equal(formatDt(ms, MSK_OFFSET_MIN), "28.12.2026 09:05");
});

test("сообщение напоминания", () => {
  const text = buildReminderMessage(
    { id: 3, remindAtMs: Date.UTC(2026, 11, 28, 6, 5, 0), text: "Созвон" },
    MSK_OFFSET_MIN,
  );
  assert.equal(text, "⏰ Напоминание #3\n🕒 28.12.2026 09:05\n\nСозвон");
});

test("часовой пояс и настройки", () => {
  assert.equal(tzLabel(3), "UTC+03:00");
  assert.equal(tzLabel(5.5), "UTC+05:30");
  assert.equal(tzLabel(-2), "UTC-02:00");
  assert.equal(getOffsetHours({}), 3);
  assert.equal(getOffsetHours({ TIMEZONE_OFFSET: "5.5" }), 5.5);
  assert.equal(getOffsetHours({ TIMEZONE_OFFSET: "abc" }), 3);
});

test("ALLOWED_USER_IDS", () => {
  assert.equal(parseAllowedUserIds("").size, 0);
  assert.deepEqual([...parseAllowedUserIds(" 1, 2 ,3 ")], [1, 2, 3]);
  assert.throws(() => parseAllowedUserIds("1,abc"));
});

test("разбор команд", () => {
  assert.deepEqual(parseCommand("/add 18:30 Позвонить"), {
    name: "add",
    args: "18:30 Позвонить",
  });
  assert.deepEqual(parseCommand("/add@napomnytebebot +1m тест"), {
    name: "add",
    args: "+1m тест",
  });
  assert.deepEqual(parseCommand("/list"), { name: "list", args: "" });
  assert.equal(parseCommand("просто текст"), null);
});

test("разбиение длинных сообщений", () => {
  const short = "коротко";
  assert.deepEqual(splitMessage(short, 100), [short]);
  const long = Array.from({ length: 50 }, (_, i) => `строка ${i}`).join("\n");
  const chunks = splitMessage(long, 100);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.length <= 100));
  assert.equal(chunks.join("\n"), long);
});
