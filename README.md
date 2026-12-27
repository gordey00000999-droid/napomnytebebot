# Telegram-бот «Напоминалка» ⏰

Бот **[@napomnytebebot](https://t.me/napomnytebebot)**: присылает напоминания в чат в заданное время.
Работает 24/7 на **Cloudflare Workers (бесплатный тариф, без карты)** и не зависит от твоего ПК.

- Адрес Worker: `https://napomnytebebot.napomnytebebot.workers.dev`
- Telegram присылает обновления на `/telegram/webhook` (long polling не используется).
- Напоминания хранятся в SQLite внутри Durable Object `ReminderStore` и переживают перезапуски.
- В нужное время Durable Object alarm отправляет сообщение через Bot API.

## Команды

| Команда | Что делает |
|---|---|
| `/start` | При первом запуске — выбор языка, затем приветствие и инструкция на выбранном языке |
| `/language` | Сменить язык общения (кнопки с языками) |
| `/add 18:30 Позвонить маме` | Напомнить сегодня в 18:30 (если время уже прошло — завтра) |
| `/add +15m Проверить сборку` | Через 15 минут. Единицы: `d`/`д` (дни), `h`/`ч`, `m`/`м`, `s`/`с`; можно комбинировать: `+1h30m` |
| `/add 28.12 09:00 Созвон` | 28 декабря в 09:00 (если дата прошла — в следующем году) |
| `/add 31.12.2026 23:59 Салют` | Конкретная дата |
| `/add 2026-12-31 23:59 Салют` | Конкретная дата в ISO-формате |
| `/list` | Список активных напоминаний |
| `/del 3` | Удалить напоминание №3 |
| `/clear` | Удалить все свои напоминания в этом чате |
| `/help` | Справка на выбранном языке |

Языки интерфейса: 🇷🇺 русский, 🇬🇧 английский, 🇰🇿 казахский, 🇺🇦 украинский, 🇪🇸 испанский,
🇩🇪 немецкий, 🇫🇷 французский, 🇹🇷 турецкий. Язык запоминается для каждого пользователя
(таблица `user_settings` в Durable Object); на нём приходят справка, ответы на команды и сами
напоминания. По умолчанию используется русский.

Напоминания привязаны к паре «чат + пользователь»: в группе каждый видит и удаляет только свои,
а доставка идёт в тот чат, где напоминание создано.

## Архитектура

```
Telegram ──webhook──▶ Worker (worker/index.js)
                         │  проверка X-Telegram-Bot-Api-Secret-Token
                         ▼
                 Durable Object ReminderStore (SQLite + alarm)
                         │  в срок напоминания
                         ▼
                 Telegram Bot API sendMessage
```

- `worker/index.js` — Worker и Durable Object `ReminderStore`: команды, SQLite-хранилище,
  будильник (`alarm`), отправка сообщений, повтор при временной ошибке через 5 секунд.
- `worker/lib.js` — чистые функции: разбор времени, форматирование, команды.
- `worker/i18n.js` — языки, переводы, клавиатура выбора языка.
- `worker/lib.test.mjs` — unit-тесты (31 тест, `node --test`).

Cloudflare Workers Free: 100 000 запросов/день, Durable Objects с SQLite и alarm включены
в бесплатный план. Оплата и банковская карта не нужны.

## Настройки Worker

Переменные (заданы в `wrangler.jsonc`):

| Переменная | По умолчанию | Описание |
|---|---|---|
| `TIMEZONE_OFFSET` | `3` | Смещение от UTC в часах: `3` — Москва, `5` — Екатеринбург, `2` — Калининград. Влияет на ввод и вывод времени |
| `ALLOWED_USER_IDS` | пусто (все) | ID пользователей через запятую, кому можно пользоваться ботом. Свой ID узнай у @userinfobot |

Секреты (в репозиторий и в чат не попадают, задаются командами `wrangler secret put`):

| Секрет | Описание |
|---|---|
| `BOT_TOKEN` | Токен от @BotFather |
| `TELEGRAM_WEBHOOK_SECRET` | Случайная строка (A-Z, a-z, 0-9, `_`, `-`) для проверки запросов от Telegram |

## Обновление и деплой

Нужен Node.js 20+ и аккаунт Cloudflare.

```powershell
npm install                 # один раз: поставит wrangler
npx wrangler login          # один раз: вход в Cloudflare (уже выполнен на этом ПК)
npm test                    # unit-тесты
npm run deploy              # выложить код Worker
```

Секреты (значения вводятся интерактивно или берутся из `.env`, см. ниже):

```powershell
npx wrangler secret put BOT_TOKEN
npx wrangler secret put TELEGRAM_WEBHOOK_SECRET
```

Привязать webhook Telegram (токен и секрет скрипт читает из локального `.env`,
`BOT_TOKEN` и `TELEGRAM_WEBHOOK_SECRET`; подписка на `message` и `callback_query`,
чтобы приходили нажатия на кнопки выбора языка):

```powershell
node scripts/set-webhook.mjs
```

Проверка после деплоя:

```powershell
curl.exe https://napomnytebebot.napomnytebebot.workers.dev
# {"ok":true,"service":"napomnytebebot"}
npx wrangler tail          # живые логи Worker и Durable Object
```

> Webhook уже установлен на боевой Worker. Если запустить локальную Python-версию (`main.py`),
> она начнёт опрашивать Telegram (`getUpdates`) и получит `409 Conflict`. Локальный запуск нужен
> только для отладки: предварительно снимите webhook (`deleteWebhook`) или используйте `npm run dev`
> с мок-сервером Telegram.

## Структура проекта

```
worker/index.js        — Worker + Durable Object ReminderStore (команды, SQLite, alarm)
worker/lib.js          — разбор времени, форматирование, команды
worker/i18n.js         — языки и переводы интерфейса
worker/lib.test.mjs    — unit-тесты Worker-версии
scripts/set-webhook.mjs — регистрация webhook Telegram через Bot API
wrangler.jsonc         — конфигурация Cloudflare Worker и Durable Object
package.json           — зависимости (wrangler) и скрипты
```

Локальная Python-версия (оставлена как запасной вариант, не запускать вместе с webhook):

```
main.py          — запуск бота, подключение роутера и планировщика
config.py        — чтение настроек из .env
handlers.py      — команды /start, /help, /add, /list, /del, /clear и фильтр доступа
scheduler.py     — фоновая задача: находит наступившие напоминания и отправляет их
db.py            — SQLite-хранилище (время хранится в UTC)
timeparse.py     — разбор даты/времени из текста команды
tests/           — тесты разбора времени, хранилища и настроек
```

## Тесты

```powershell
npm test
.\.venv\Scripts\python.exe -m pytest -q
```
