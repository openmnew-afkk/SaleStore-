# SaleStore-

Telegram Mini App для проведения честных розыгрышей с удобным конструктором для блогеров и минималистичным интерфейсом для участников.

## Стек
- **Frontend**: Vite + React + TypeScript + Tailwind CSS + `lucide-react` + `@twa-dev/sdk`
- **Backend**: Vercel Serverless Functions (`/api/auth.ts`)
- **Database**: Supabase PostgreSQL (`supabase_schema.sql`)

## Быстрый старт

```bash
npm install
npm run dev
```

Проверка типов и production-сборка:

```bash
npm run build
```

## Переменные окружения (Vercel / `.env.local`)
Скопируйте `.env.example` в `.env.local` и заполните значения:
- `BOT_TOKEN` — токен Telegram-бота для проверки подписи `initData` (HMAC-SHA256).
- `SUPABASE_URL` — URL проекта Supabase.
- `SUPABASE_SERVICE_ROLE_KEY` — сервисный ключ Supabase (используется только на сервере).
- `VITE_BOT_USERNAME` — username бота без `@` для формирования реферальных ссылок.

## База данных
Выполните SQL из [`supabase_schema.sql`](./supabase_schema.sql) в Supabase SQL Editor.

## Публикация в GitHub
```bash
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/openmnew-afkk/SaleStore-.git
git push -u origin main
```
