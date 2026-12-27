// Регистрирует webhook Telegram для Worker-версии бота.
// Запуск: node scripts/set-webhook.mjs [worker-url]
// Токен и секрет берутся из .env (BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET) и не выводятся.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env");

function readEnv(filePath) {
  const values = {};
  if (!fs.existsSync(filePath)) return values;
  for (const rawLine of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

const env = readEnv(envPath);
const token = env.BOT_TOKEN;
const secret = env.TELEGRAM_WEBHOOK_SECRET;
if (!token) throw new Error("BOT_TOKEN не найден в .env");
if (!secret) throw new Error("TELEGRAM_WEBHOOK_SECRET не найден в .env");

const workerUrl = (process.argv[2] || process.env.WORKER_URL || "https://napomnytebebot.napomnytebebot.workers.dev").replace(/\/+$/, "");
const webhookUrl = `${workerUrl}/telegram/webhook`;

const setResponse = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    url: webhookUrl,
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    drop_pending_updates: true,
  }),
});
const setResult = await setResponse.json();
console.log("setWebhook:", setResult.ok, setResult.description ?? "");
if (!setResult.ok) process.exit(1);

const infoResponse = await fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`);
const info = await infoResponse.json();
if (info.ok) {
  const w = info.result;
  console.log(JSON.stringify({
    url: w.url,
    pending_update_count: w.pending_update_count,
    allowed_updates: w.allowed_updates,
    last_error_date: w.last_error_date ?? null,
    last_error_message: w.last_error_message ?? null,
  }, null, 2));
}
