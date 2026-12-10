# SaleStore-

Telegram Mini App для проведения честных розыгрышей с живой проверкой подписок через Telegram Bot API, загрузкой обложек в Supabase Storage и базой данных PostgreSQL.

## Стек
- **Frontend**: Vite + React + TypeScript + Tailwind CSS + `lucide-react` + `@twa-dev/sdk` + `@supabase/supabase-js`
- **Backend**: Vercel Serverless Functions (`/api/auth`, `/api/giveaways/create`, `/api/giveaways/join`, `/api/giveaways/upload`, `/api/giveaways/publish`, `/api/giveaways/manage`)
- **Database & Storage**: Supabase PostgreSQL + Storage bucket `giveaways` (`supabase_schema.sql`)

## Настройка Supabase
1. Откройте Supabase SQL Editor и выполните [`supabase_schema.sql`](./supabase_schema.sql).
2. Скрипт создаст таблицы `users`, `giveaways`, `entries`, настроиит RLS-политики чтения и публичный Storage-бакет `giveaways`.

## Переменные окружения (Vercel / `.env.local`)
Скопируйте `.env.example` в `.env.local` и заполните значения:

### Серверные (Vercel):
- `BOT_TOKEN` — токен Telegram-бота от `@BotFather` (для проверки `initData`, `getChatMember` и публикации постов).
- `SUPABASE_URL` — URL вашего проекта Supabase.
- `SUPABASE_SERVICE_ROLE_KEY` — Service Role Key из Supabase (используется только в `/api/*`).
- `BOT_USERNAME` — username бота без `@` (для формирования ссылок в постах).
- `MINI_APP_SHORT_NAME` — short name Mini App из `@BotFather` (по умолчанию `app`).

### Публичные (Frontend):
- `VITE_SUPABASE_URL` — URL вашего проекта Supabase.
- `VITE_SUPABASE_ANON_KEY` — публичный `anon` ключ Supabase (используется только для чтения).
- `VITE_BOT_USERNAME` — username бота без `@`.
- `VITE_MINI_APP_SHORT_NAME` — short name Mini App (по умолчанию `app`).

## Локальный запуск и сборка
```bash
npm install
npm run dev
npm run build
```
