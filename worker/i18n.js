// Локализация бота: список языков, строки интерфейса и клавиатура выбора языка.

export const DEFAULT_LANG = "ru";

export const LANGUAGES = [
  { code: "ru", flag: "🇷🇺", name: "Русский" },
  { code: "en", flag: "🇬🇧", name: "English" },
  { code: "kk", flag: "🇰🇿", name: "Қазақша" },
  { code: "uk", flag: "🇺🇦", name: "Українська" },
  { code: "es", flag: "🇪🇸", name: "Español" },
  { code: "de", flag: "🇩🇪", name: "Deutsch" },
  { code: "fr", flag: "🇫🇷", name: "Français" },
  { code: "tr", flag: "🇹🇷", name: "Türkçe" },
];

const INITIAL_LANGUAGE_PROMPT =
  "🌐 Выбери язык / Choose your language / Тілді таңдаңыз:";

const STRINGS = {
  ru: {
    timezone: "Часовой пояс",
    chooseLanguage: "🌐 Выбери язык общения:",
    help:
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
      "• /language — сменить язык\n" +
      "• Напоминания привязаны к чату: в группе каждый видит и удаляет только свои\n" +
      "• Время вводится и показывается в твоём часовом поясе",
    fallback:
      "Не понял сообщение 🤔\n\n" +
      "Чтобы создать напоминание, напиши, например:\n" +
      "/add 18:30 Позвонить маме\n\n" +
      "Все команды: /help",
    accessDenied:
      "⛔ Доступ к боту ограничен.\n" +
      "Твой ID: {userId} — попроси владельца добавить его в ALLOWED_USER_IDS.",
    parseFailed: "Не удалось разобрать время напоминания.",
    delUsage: "Использование: /del <номер>\nНомера смотри в /list",
    added: "✅ Напоминание #{id} создано\n🕒 {dt} ({tz})\n📝 {text}",
    listEmpty: "📭 Активных напоминаний нет.",
    listHeader: "📋 Твои напоминания:",
    listItem: "• #{id} — {dt} — {text}",
    listFooter: "Удалить: /del <номер>, удалить все: /clear",
    deleted: "🗑 Напоминание #{id} удалено.",
    notFound: "❓ Напоминание #{id} не найдено. Проверь список: /list",
    cleared: "🗑 Удалено напоминаний: {count}.",
    clearEmpty: "📭 Активных напоминаний и так нет.",
    reminder: "⏰ Напоминание #{id}\n🕒 {dt}\n\n{text}",
    errors: {
      empty: "Пусто. Используй: /add 18:30 Позвонить маме",
      zero: "Время должно быть больше нуля, например: +10m",
      invalidDateTime: "Некорректная дата или время.",
      inPast: "Это время уже прошло — укажи будущее.",
      dateNotFound: "Не удалось подобрать дату.",
      invalidTime: "Некорректное время, формат: ЧЧ:ММ",
      generic:
        "Не понял время. Примеры:\n" +
        "• /add 18:30 Позвонить маме\n" +
        "• /add +15m Проверить сборку\n" +
        "• /add 28.12 09:00 Созвон\n" +
        "• /add 2026-12-31 23:59 Салют",
    },
  },

  en: {
    timezone: "Timezone",
    chooseLanguage: "🌐 Choose your language:",
    help:
      "Hi! I'm a reminder bot ⏰\n" +
      "I'll message this chat at the right time — just ask.\n\n" +
      "📝 How to add a reminder\n" +
      "Send /add, then the time and the reminder text. Examples:\n" +
      "• /add 18:30 Call mom — today at 18:30 (tomorrow if the time has already passed)\n" +
      "• /add +15m Check the build — in 15 minutes\n" +
      "• /add +1h30m Call back — in 1 hour 30 minutes\n" +
      "• /add 28.12 09:00 Meeting — on 28 December at 09:00 (day.month)\n" +
      "• /add 31.12.2026 23:59 Fireworks — a specific date (day.month.year)\n" +
      "• /add 2026-12-31 23:59 Fireworks — date in YYYY-MM-DD format\n" +
      "Relative time units: d (days), h (hours), m (minutes), s (seconds) — you can combine them.\n\n" +
      "📋 How to view reminders\n" +
      "/list — shows your active reminders with their numbers.\n\n" +
      "🗑 How to delete\n" +
      "• /del 3 — delete reminder #3 (see the number in /list)\n" +
      "• /clear — delete all your reminders in this chat\n\n" +
      "ℹ️ Good to know\n" +
      "• /help — show this guide\n" +
      "• /language — change the language\n" +
      "• Reminders are tied to the chat: in a group everyone sees and deletes only their own\n" +
      "• Time is entered and displayed in your time zone",
    fallback:
      "I didn't understand that 🤔\n\n" +
      "To create a reminder, write for example:\n" +
      "/add 18:30 Call mom\n\n" +
      "All commands: /help",
    accessDenied:
      "⛔ Access to the bot is restricted.\n" +
      "Your ID: {userId} — ask the owner to add it to ALLOWED_USER_IDS.",
    parseFailed: "Couldn't parse the reminder time.",
    delUsage: "Usage: /del <number>\nSee numbers in /list",
    added: "✅ Reminder #{id} created\n🕒 {dt} ({tz})\n📝 {text}",
    listEmpty: "📭 No active reminders.",
    listHeader: "📋 Your reminders:",
    listItem: "• #{id} — {dt} — {text}",
    listFooter: "Delete one: /del <number>, delete all: /clear",
    deleted: "🗑 Reminder #{id} deleted.",
    notFound: "❓ Reminder #{id} not found. Check the list: /list",
    cleared: "🗑 Reminders deleted: {count}.",
    clearEmpty: "📭 There are no active reminders anyway.",
    reminder: "⏰ Reminder #{id}\n🕒 {dt}\n\n{text}",
    errors: {
      empty: "Empty. Use: /add 18:30 Call mom",
      zero: "Time must be greater than zero, e.g. +10m",
      invalidDateTime: "Invalid date or time.",
      inPast: "That time has already passed — specify a future time.",
      dateNotFound: "Could not find a suitable date.",
      invalidTime: "Invalid time, format: HH:MM",
      generic:
        "Couldn't understand the time. Examples:\n" +
        "• /add 18:30 Call mom\n" +
        "• /add +15m Check the build\n" +
        "• /add 28.12 09:00 Meeting\n" +
        "• /add 2026-12-31 23:59 Fireworks",
    },
  },

  kk: {
    timezone: "Уақыт белдеуі",
    chooseLanguage: "🌐 Қарым-қатынас тілін таңдаңыз:",
    help:
      "Сәлем! Мен — еске салғыш бот ⏰\n" +
      "Керек уақытта осы чатқа хабарлама жіберемін — тек сұраңыз.\n\n" +
      "📝 Еске салғышты қалай қосуға болады\n" +
      "/add жазыңыз, содан кейін уақыты мен мәтінін жазыңыз. Мысалдар:\n" +
      "• /add 18:30 Анама қоңырау шалу — бүгін 18:30-да (уақыт өтіп кетсе — ертең)\n" +
      "• /add +15m Құрылысты тексеру — 15 минуттан кейін\n" +
      "• /add +1h30m Қоңырау шалу — 1 сағат 30 минуттан кейін\n" +
      "• /add 28.12 09:00 Кездесу — 28 желтоқсанда 09:00-де\n" +
      "• /add 31.12.2026 23:59 Отшашу — нақты күні\n" +
      "• /add 2026-12-31 23:59 Отшашу — ЖЖЖЖ-АА-КК форматындағы күн\n" +
      "Салыстырмалы уақыт бірліктері: d/д (күн), h/ч (сағат), m/м (минут), s/с (секунд) — оларды біріктіруге болады.\n\n" +
      "📋 Еске салғыштарды қалай көруге болады\n" +
      "/list — белсенді еске салғыштардың тізімін нөмірлерімен көрсетеді.\n\n" +
      "🗑 Қалай жоюға болады\n" +
      "• /del 3 — №3 еске салғышты жою (нөмірін /list ішінен қараңыз)\n" +
      "• /clear — осы чаттағы барлық еске салғыштарыңызды жою\n\n" +
      "ℹ️ Пайдалы ақпарат\n" +
      "• /help — осы нұсқаулықты көрсету\n" +
      "• /language — тілді өзгерту\n" +
      "• Еске салғыштар чатқа байланысты: топта әркім тек өзінікін көреді және жояды\n" +
      "• Уақыт сіздің уақыт белдеуіңізде енгізіледі және көрсетіледі",
    fallback:
      "Хабарламаны түсінбедім 🤔\n\n" +
      "Еске салғыш жасау үшін мысалы былай жазыңыз:\n" +
      "/add 18:30 Анама қоңырау шалу\n\n" +
      "Барлық командалар: /help",
    accessDenied:
      "⛔ Ботқа қол жеткізу шектелген.\n" +
      "Сіздің ID: {userId} — иесінен оны ALLOWED_USER_IDS тізіміне қосуды сұраңыз.",
    parseFailed: "Еске салғыш уақытын талдау мүмкін болмады.",
    delUsage: "Қолдану: /del <нөмір>\nНөмірлерді /list ішінен қараңыз",
    added: "✅ Еске салғыш #{id} құрылды\n🕒 {dt} ({tz})\n📝 {text}",
    listEmpty: "📭 Белсенді еске салғыштар жоқ.",
    listHeader: "📋 Сіздің еске салғыштарыңыз:",
    listItem: "• #{id} — {dt} — {text}",
    listFooter: "Жою: /del <нөмір>, барлығын жою: /clear",
    deleted: "🗑 Еске салғыш #{id} жойылды.",
    notFound: "❓ Еске салғыш #{id} табылмады. Тізімді тексеріңіз: /list",
    cleared: "🗑 Жойылған еске салғыштар: {count}.",
    clearEmpty: "📭 Белсенді еске салғыштар онсыз да жоқ.",
    reminder: "⏰ Еске салғыш #{id}\n🕒 {dt}\n\n{text}",
    errors: {
      empty: "Бос. Қолданыңыз: /add 18:30 Анама қоңырау шалу",
      zero: "Уақыт нөлден үлкен болуы керек, мысалы: +10m",
      invalidDateTime: "Күн немесе уақыт дұрыс емес.",
      inPast: "Бұл уақыт өтіп кетті — болашақтағы уақытты көрсетіңіз.",
      dateNotFound: "Қолайлы күнді таңдау мүмкін болмады.",
      invalidTime: "Уақыт дұрыс емес, формат: СС:ММ",
      generic:
        "Уақытты түсінбедім. Мысалдар:\n" +
        "• /add 18:30 Анама қоңырау шалу\n" +
        "• /add +15m Құрылысты тексеру\n" +
        "• /add 28.12 09:00 Кездесу\n" +
        "• /add 2026-12-31 23:59 Отшашу",
    },
  },

  uk: {
    timezone: "Часовий пояс",
    chooseLanguage: "🌐 Обери мову спілкування:",
    help:
      "Привіт! Я бот-нагадувач ⏰\n" +
      "Я надішлю повідомлення в цей чат у потрібний час — достатньо лише попросити.\n\n" +
      "📝 Як додати нагадування\n" +
      "Напиши /add, а потім час і текст нагадування. Приклади:\n" +
      "• /add 18:30 Подзвонити мамі — сьогодні о 18:30 (якщо час минув — завтра)\n" +
      "• /add +15m Перевірити збірку — через 15 хвилин\n" +
      "• /add +1h30m Подзвонити — через 1 годину 30 хвилин\n" +
      "• /add 28.12 09:00 Дзвінок — 28 грудня о 09:00\n" +
      "• /add 31.12.2026 23:59 Салют — конкретна дата\n" +
      "• /add 2026-12-31 23:59 Салют — дата у форматі РРРР-ММ-ДД\n" +
      "Одиниці відносного часу: d/д (дні), h/ч (години), m/м (хвилини), s/с (секунди) — їх можна комбінувати.\n\n" +
      "📋 Як переглянути нагадування\n" +
      "/list — покаже список активних нагадувань з номерами.\n\n" +
      "🗑 Як видалити\n" +
      "• /del 3 — видалити нагадування №3 (номер дивись у /list)\n" +
      "• /clear — видалити всі свої нагадування в цьому чаті\n\n" +
      "ℹ️ Корисно знати\n" +
      "• /help — показати цю довідку\n" +
      "• /language — змінити мову\n" +
      "• Нагадування прив'язані до чату: у групі кожен бачить і видаляє лише свої\n" +
      "• Час вводиться і показується в твоєму часовому поясі",
    fallback:
      "Не зрозумів повідомлення 🤔\n\n" +
      "Щоб створити нагадування, напиши, наприклад:\n" +
      "/add 18:30 Подзвонити мамі\n\n" +
      "Усі команди: /help",
    accessDenied:
      "⛔ Доступ до бота обмежено.\n" +
      "Твій ID: {userId} — попроси власника додати його до ALLOWED_USER_IDS.",
    parseFailed: "Не вдалося розібрати час нагадування.",
    delUsage: "Використання: /del <номер>\nНомери дивись у /list",
    added: "✅ Нагадування #{id} створено\n🕒 {dt} ({tz})\n📝 {text}",
    listEmpty: "📭 Активних нагадувань немає.",
    listHeader: "📋 Твої нагадування:",
    listItem: "• #{id} — {dt} — {text}",
    listFooter: "Видалити: /del <номер>, видалити все: /clear",
    deleted: "🗑 Нагадування #{id} видалено.",
    notFound: "❓ Нагадування #{id} не знайдено. Перевір список: /list",
    cleared: "🗑 Видалено нагадувань: {count}.",
    clearEmpty: "📭 Активних нагадувань і так немає.",
    reminder: "⏰ Нагадування #{id}\n🕒 {dt}\n\n{text}",
    errors: {
      empty: "Порожньо. Використай: /add 18:30 Подзвонити мамі",
      zero: "Час має бути більшим за нуль, наприклад: +10m",
      invalidDateTime: "Некоректна дата або час.",
      inPast: "Цей час уже минув — вкажи майбутній.",
      dateNotFound: "Не вдалося підібрати дату.",
      invalidTime: "Некоректний час, формат: ГГ:ХХ",
      generic:
        "Не зрозумів час. Приклади:\n" +
        "• /add 18:30 Подзвонити мамі\n" +
        "• /add +15m Перевірити збірку\n" +
        "• /add 28.12 09:00 Дзвінок\n" +
        "• /add 2026-12-31 23:59 Салют",
    },
  },

  es: {
    timezone: "Zona horaria",
    chooseLanguage: "🌐 Elige tu idioma:",
    help:
      "¡Hola! Soy un bot de recordatorios ⏰\n" +
      "Te enviaré un mensaje a este chat en el momento indicado — solo tienes que pedirlo.\n\n" +
      "📝 Cómo añadir un recordatorio\n" +
      "Escribe /add y luego la hora y el texto del recordatorio. Ejemplos:\n" +
      "• /add 18:30 Llamar a mamá — hoy a las 18:30 (mañana si la hora ya pasó)\n" +
      "• /add +15m Revisar la compilación — dentro de 15 minutos\n" +
      "• /add +1h30m Llamar — dentro de 1 hora 30 minutos\n" +
      "• /add 28.12 09:00 Reunión — el 28 de diciembre a las 09:00 (día.mes)\n" +
      "• /add 31.12.2026 23:59 Fuegos artificiales — una fecha concreta (día.mes.año)\n" +
      "• /add 2026-12-31 23:59 Fuegos artificiales — fecha en formato AAAA-MM-DD\n" +
      "Unidades de tiempo relativo: d/д (días), h/ч (horas), m/м (minutos), s/с (segundos) — se pueden combinar.\n\n" +
      "📋 Cómo ver los recordatorios\n" +
      "/list — muestra tus recordatorios activos con sus números.\n\n" +
      "🗑 Cómo eliminar\n" +
      "• /del 3 — eliminar el recordatorio n.º 3 (mira el número en /list)\n" +
      "• /clear — eliminar todos tus recordatorios en este chat\n\n" +
      "ℹ️ Información útil\n" +
      "• /help — mostrar esta ayuda\n" +
      "• /language — cambiar el idioma\n" +
      "• Los recordatorios están vinculados al chat: en un grupo cada uno ve y elimina solo los suyos\n" +
      "• La hora se introduce y se muestra en tu zona horaria",
    fallback:
      "No entendí el mensaje 🤔\n\n" +
      "Para crear un recordatorio, escribe por ejemplo:\n" +
      "/add 18:30 Llamar a mamá\n\n" +
      "Todos los comandos: /help",
    accessDenied:
      "⛔ El acceso al bot está restringido.\n" +
      "Tu ID: {userId} — pide al propietario que lo añada a ALLOWED_USER_IDS.",
    parseFailed: "No se pudo interpretar la hora del recordatorio.",
    delUsage: "Uso: /del <número>\nMira los números en /list",
    added: "✅ Recordatorio n.º {id} creado\n🕒 {dt} ({tz})\n📝 {text}",
    listEmpty: "📭 No hay recordatorios activos.",
    listHeader: "📋 Tus recordatorios:",
    listItem: "• #{id} — {dt} — {text}",
    listFooter: "Eliminar: /del <número>, eliminar todo: /clear",
    deleted: "🗑 Recordatorio n.º {id} eliminado.",
    notFound: "❓ Recordatorio n.º {id} no encontrado. Revisa la lista: /list",
    cleared: "🗑 Recordatorios eliminados: {count}.",
    clearEmpty: "📭 De todos modos no hay recordatorios activos.",
    reminder: "⏰ Recordatorio n.º {id}\n🕒 {dt}\n\n{text}",
    errors: {
      empty: "Vacío. Usa: /add 18:30 Llamar a mamá",
      zero: "El tiempo debe ser mayor que cero, por ejemplo: +10m",
      invalidDateTime: "Fecha u hora no válida.",
      inPast: "Esa hora ya pasó — indica un momento futuro.",
      dateNotFound: "No se pudo encontrar una fecha adecuada.",
      invalidTime: "Hora no válida, formato: HH:MM",
      generic:
        "No entendí la hora. Ejemplos:\n" +
        "• /add 18:30 Llamar a mamá\n" +
        "• /add +15m Revisar la compilación\n" +
        "• /add 28.12 09:00 Reunión\n" +
        "• /add 2026-12-31 23:59 Fuegos artificiales",
    },
  },

  de: {
    timezone: "Zeitzone",
    chooseLanguage: "🌐 Wähle deine Sprache:",
    help:
      "Hallo! Ich bin ein Erinnerungsbot ⏰\n" +
      "Ich schreibe in diesem Chat genau dann, wenn du es möchtest.\n\n" +
      "📝 Erinnerung hinzufügen\n" +
      "Schreibe /add und danach die Zeit und den Text der Erinnerung. Beispiele:\n" +
      "• /add 18:30 Mama anrufen — heute um 18:30 (morgen, wenn die Zeit schon vorbei ist)\n" +
      "• /add +15m Build prüfen — in 15 Minuten\n" +
      "• /add +1h30m Zurückrufen — in 1 Stunde 30 Minuten\n" +
      "• /add 28.12 09:00 Meeting — am 28. Dezember um 09:00 (Tag.Monat)\n" +
      "• /add 31.12.2026 23:59 Feuerwerk — ein bestimmtes Datum (Tag.Monat.Jahr)\n" +
      "• /add 2026-12-31 23:59 Feuerwerk — Datum im Format JJJJ-MM-TT\n" +
      "Relative Zeiteinheiten: d/д (Tage), h/ч (Stunden), m/м (Minuten), s/с (Sekunden) — sie lassen sich kombinieren.\n\n" +
      "📋 Erinnerungen ansehen\n" +
      "/list — zeigt deine aktiven Erinnerungen mit Nummern.\n\n" +
      "🗑 Löschen\n" +
      "• /del 3 — Erinnerung Nr. 3 löschen (die Nummer steht in /list)\n" +
      "• /clear — alle deine Erinnerungen in diesem Chat löschen\n\n" +
      "ℹ️ Gut zu wissen\n" +
      "• /help — diese Hilfe anzeigen\n" +
      "• /language — Sprache ändern\n" +
      "• Erinnerungen hängen am Chat: In einer Gruppe sieht und löscht jeder nur seine eigenen\n" +
      "• Die Zeit wird in deiner Zeitzone eingegeben und angezeigt",
    fallback:
      "Das habe ich nicht verstanden 🤔\n\n" +
      "Um eine Erinnerung zu erstellen, schreibe zum Beispiel:\n" +
      "/add 18:30 Mama anrufen\n\n" +
      "Alle Befehle: /help",
    accessDenied:
      "⛔ Der Zugriff auf den Bot ist eingeschränkt.\n" +
      "Deine ID: {userId} — bitte den Besitzer, sie zu ALLOWED_USER_IDS hinzuzufügen.",
    parseFailed: "Die Erinnerungszeit konnte nicht verstanden werden.",
    delUsage: "Verwendung: /del <Nummer>\nNummern stehen in /list",
    added: "✅ Erinnerung Nr. {id} erstellt\n🕒 {dt} ({tz})\n📝 {text}",
    listEmpty: "📭 Keine aktiven Erinnerungen.",
    listHeader: "📋 Deine Erinnerungen:",
    listItem: "• #{id} — {dt} — {text}",
    listFooter: "Löschen: /del <Nummer>, alle löschen: /clear",
    deleted: "🗑 Erinnerung Nr. {id} gelöscht.",
    notFound: "❓ Erinnerung Nr. {id} nicht gefunden. Prüfe die Liste: /list",
    cleared: "🗑 Gelöschte Erinnerungen: {count}.",
    clearEmpty: "📭 Es gibt sowieso keine aktiven Erinnerungen.",
    reminder: "⏰ Erinnerung Nr. {id}\n🕒 {dt}\n\n{text}",
    errors: {
      empty: "Leer. Verwende: /add 18:30 Mama anrufen",
      zero: "Die Zeit muss größer als null sein, z. B.: +10m",
      invalidDateTime: "Ungültiges Datum oder ungültige Uhrzeit.",
      inPast: "Diese Zeit ist bereits vorbei — gib eine zukünftige Zeit an.",
      dateNotFound: "Kein passendes Datum gefunden.",
      invalidTime: "Ungültige Uhrzeit, Format: HH:MM",
      generic:
        "Die Zeit habe ich nicht verstanden. Beispiele:\n" +
        "• /add 18:30 Mama anrufen\n" +
        "• /add +15m Build prüfen\n" +
        "• /add 28.12 09:00 Meeting\n" +
        "• /add 2026-12-31 23:59 Feuerwerk",
    },
  },

  fr: {
    timezone: "Fuseau horaire",
    chooseLanguage: "🌐 Choisis ta langue :",
    help:
      "Bonjour ! Je suis un bot de rappels ⏰\n" +
      "Je t'enverrai un message dans ce chat au moment voulu — il suffit de demander.\n\n" +
      "📝 Ajouter un rappel\n" +
      "Écris /add, puis l'heure et le texte du rappel. Exemples :\n" +
      "• /add 18:30 Appeler maman — aujourd'hui à 18:30 (demain si l'heure est déjà passée)\n" +
      "• /add +15m Vérifier le build — dans 15 minutes\n" +
      "• /add +1h30m Rappeler — dans 1 heure 30 minutes\n" +
      "• /add 28.12 09:00 Réunion — le 28 décembre à 09:00 (jour.mois)\n" +
      "• /add 31.12.2026 23:59 Feux d'artifice — une date précise (jour.mois.année)\n" +
      "• /add 2026-12-31 23:59 Feux d'artifice — date au format AAAA-MM-JJ\n" +
      "Unités de temps relatif : d/д (jours), h/ч (heures), m/м (minutes), s/с (secondes) — elles se combinent.\n\n" +
      "📋 Voir les rappels\n" +
      "/list — affiche tes rappels actifs avec leurs numéros.\n\n" +
      "🗑 Supprimer\n" +
      "• /del 3 — supprimer le rappel n° 3 (le numéro est visible dans /list)\n" +
      "• /clear — supprimer tous tes rappels dans ce chat\n\n" +
      "ℹ️ Bon à savoir\n" +
      "• /help — afficher cette aide\n" +
      "• /language — changer de langue\n" +
      "• Les rappels sont liés au chat : dans un groupe, chacun ne voit et ne supprime que les siens\n" +
      "• L'heure est saisie et affichée dans ton fuseau horaire",
    fallback:
      "Je n'ai pas compris le message 🤔\n\n" +
      "Pour créer un rappel, écris par exemple :\n" +
      "/add 18:30 Appeler maman\n\n" +
      "Toutes les commandes : /help",
    accessDenied:
      "⛔ L'accès au bot est restreint.\n" +
      "Ton ID : {userId} — demande au propriétaire de l'ajouter à ALLOWED_USER_IDS.",
    parseFailed: "Impossible d'analyser l'heure du rappel.",
    delUsage: "Utilisation : /del <numéro>\nLes numéros sont dans /list",
    added: "✅ Rappel n° {id} créé\n🕒 {dt} ({tz})\n📝 {text}",
    listEmpty: "📭 Aucun rappel actif.",
    listHeader: "📋 Tes rappels :",
    listItem: "• #{id} — {dt} — {text}",
    listFooter: "Supprimer : /del <numéro>, tout supprimer : /clear",
    deleted: "🗑 Rappel n° {id} supprimé.",
    notFound: "❓ Rappel n° {id} introuvable. Vérifie la liste : /list",
    cleared: "🗑 Rappels supprimés : {count}.",
    clearEmpty: "📭 Il n'y a déjà aucun rappel actif.",
    reminder: "⏰ Rappel n° {id}\n🕒 {dt}\n\n{text}",
    errors: {
      empty: "Vide. Utilise : /add 18:30 Appeler maman",
      zero: "La durée doit être supérieure à zéro, par exemple : +10m",
      invalidDateTime: "Date ou heure invalide.",
      inPast: "Cette heure est déjà passée — indique un moment futur.",
      dateNotFound: "Impossible de trouver une date appropriée.",
      invalidTime: "Heure invalide, format : HH:MM",
      generic:
        "Je n'ai pas compris l'heure. Exemples :\n" +
        "• /add 18:30 Appeler maman\n" +
        "• /add +15m Vérifier le build\n" +
        "• /add 28.12 09:00 Réunion\n" +
        "• /add 2026-12-31 23:59 Feux d'artifice",
    },
  },

  tr: {
    timezone: "Saat dilimi",
    chooseLanguage: "🌐 Dilini seç:",
    help:
      "Merhaba! Ben bir hatırlatıcı botuyum ⏰\n" +
      "İstediğin zaman bu sohbete mesaj gönderirim — sadece söyle yeter.\n\n" +
      "📝 Hatırlatıcı nasıl eklenir\n" +
      "/add yaz, ardından saati ve hatırlatma metnini yaz. Örnekler:\n" +
      "• /add 18:30 Annemi ara — bugün 18:30'da (saat geçtiyse yarın)\n" +
      "• /add +15m Derlemeyi kontrol et — 15 dakika sonra\n" +
      "• /add +1h30m Geri ara — 1 saat 30 dakika sonra\n" +
      "• /add 28.12 09:00 Toplantı — 28 Aralık 09:00'da (gün.ay)\n" +
      "• /add 31.12.2026 23:59 Havai fişek — belirli bir tarih (gün.ay.yıl)\n" +
      "• /add 2026-12-31 23:59 Havai fişek — YYYY-AA-GG biçiminde tarih\n" +
      "Göreli zaman birimleri: d/д (gün), h/ч (saat), m/м (dakika), s/с (saniye) — birleştirilebilir.\n\n" +
      "📋 Hatırlatıcılar nasıl görülür\n" +
      "/list — aktif hatırlatıcılarını numaralarıyla gösterir.\n\n" +
      "🗑 Nasıl silinir\n" +
      "• /del 3 — 3 numaralı hatırlatıcıyı sil (/list'te numarasına bak)\n" +
      "• /clear — bu sohbetteki tüm hatırlatıcılarını sil\n\n" +
      "ℹ️ Faydalı bilgiler\n" +
      "• /help — bu yardımı göster\n" +
      "• /language — dili değiştir\n" +
      "• Hatırlatıcılar sohbete bağlıdır: grupta herkes yalnızca kendi hatırlatıcılarını görür ve siler\n" +
      "• Saat, senin saat diliminde girilir ve gösterilir",
    fallback:
      "Mesajı anlamadım 🤔\n\n" +
      "Hatırlatıcı oluşturmak için örneğin şöyle yaz:\n" +
      "/add 18:30 Annemi ara\n\n" +
      "Tüm komutlar: /help",
    accessDenied:
      "⛔ Bota erişim kısıtlı.\n" +
      "Senin ID: {userId} — sahibinden bunu ALLOWED_USER_IDS listesine eklemesini iste.",
    parseFailed: "Hatırlatma saati çözümlenemedi.",
    delUsage: "Kullanım: /del <numara>\nNumaralara /list'te bak",
    added: "✅ Hatırlatıcı #{id} oluşturuldu\n🕒 {dt} ({tz})\n📝 {text}",
    listEmpty: "📭 Aktif hatırlatıcı yok.",
    listHeader: "📋 Hatırlatıcıların:",
    listItem: "• #{id} — {dt} — {text}",
    listFooter: "Sil: /del <numara>, tümünü sil: /clear",
    deleted: "🗑 Hatırlatıcı #{id} silindi.",
    notFound: "❓ Hatırlatıcı #{id} bulunamadı. Listeye bak: /list",
    cleared: "🗑 Silinen hatırlatıcılar: {count}.",
    clearEmpty: "📭 Zaten aktif hatırlatıcı yok.",
    reminder: "⏰ Hatırlatıcı #{id}\n🕒 {dt}\n\n{text}",
    errors: {
      empty: "Boş. Kullanım: /add 18:30 Annemi ara",
      zero: "Süre sıfırdan büyük olmalı, örneğin: +10m",
      invalidDateTime: "Geçersiz tarih veya saat.",
      inPast: "Bu saat zaten geçti — gelecekteki bir zaman belirt.",
      dateNotFound: "Uygun bir tarih bulunamadı.",
      invalidTime: "Geçersiz saat, biçim: SS:DD",
      generic:
        "Saati anlayamadım. Örnekler:\n" +
        "• /add 18:30 Annemi ara\n" +
        "• /add +15m Derlemeyi kontrol et\n" +
        "• /add 28.12 09:00 Toplantı\n" +
        "• /add 2026-12-31 23:59 Havai fişek",
    },
  },
};

export function isSupportedLang(code) {
  return typeof code === "string" && Object.prototype.hasOwnProperty.call(STRINGS, code);
}

export function normalizeLang(code) {
  const value = String(code ?? "").trim().toLowerCase();
  return isSupportedLang(value) ? value : DEFAULT_LANG;
}

export function languageName(code) {
  const lang = LANGUAGES.find((item) => item.code === code);
  return lang ? lang.name : code;
}

/** Достаёт строку по ключу (можно через точку: "errors.empty") и подставляет {параметры}. */
export function t(lang, key, params) {
  const lookup = (dict) =>
    key.split(".").reduce((value, part) => (value == null ? value : value[part]), dict);
  let value = lookup(STRINGS[normalizeLang(lang)]);
  if (value == null) value = lookup(STRINGS[DEFAULT_LANG]);
  if (typeof value !== "string") return "";
  if (!params) return value;
  return value.replace(/\{(\w+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
  );
}

export function helpText(lang) {
  return t(lang, "help");
}

export function buildStartText(lang, tzText) {
  return `${t(lang, "help")}\n\n${t(lang, "timezone")}: ${tzText}`;
}

export function languagePickerPrompt(currentLang) {
  if (!currentLang || !isSupportedLang(currentLang)) return INITIAL_LANGUAGE_PROMPT;
  return t(currentLang, "chooseLanguage");
}

export function languagePickerKeyboard(currentLang) {
  const rows = [];
  for (let i = 0; i < LANGUAGES.length; i += 2) {
    rows.push(
      LANGUAGES.slice(i, i + 2).map((lang) => ({
        text: `${lang.flag} ${lang.name}${lang.code === currentLang ? " ✓" : ""}`,
        callback_data: `lang:${lang.code}`,
      })),
    );
  }
  return { inline_keyboard: rows };
}
