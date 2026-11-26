# DK61 Dashboard

Веб-панель для управления настройками Discord-бота [dk61rewrite](../dk61rewrite): вход через Discord, список ваших серверов и редактирование настроек бота.

## Как это устроено

```
Браузер ──► Nuxt 4 (порт 3000) ──► HTTP API бота (порт 4000) ──► PostgreSQL
                 │
                 └── Discord OAuth2 (код авторизации)
```

- **Вход** — OAuth2 Authorization Code **с PKCE**: браузер уходит на `discord.com/oauth2/authorize`, Nuxt меняет `code` на токен и забирает профиль и список серверов. PKCE (`S256`) обязателен и защищает от перехвата кода; `client_secret` при обмене кода не требуется — Discord принимает `code_verifier` вместо него.
- **Сессия** — подписанная (sealed) cookie `h3`; живёт 7 дней. В ней только `id`, имя, аватар и список серверов, где у пользователя есть право «Управлять сервером».
- **Токен доступа Discord в сессии не хранится** — серверу он больше не нужен.
- **Админ-токен бота** (`API_ADMIN_TOKEN`) живёт только в серверных роутах Nuxt и никогда не попадает в браузер.

## Быстрый старт

1. **Postgres** должен быть запущен (бот берёт строку подключения из своего `.env`).
2. **Бот**:
   ```bash
   cd ../dk61rewrite
   npm run dev
   ```
   В логе должно появиться `API Server listening on port 4000`.
3. **Дашборд**:
   ```bash
   pnpm install
   pnpm dev
   ```
4. **Discord Developer Portal** → ваше приложение → *OAuth2*:
   - **Redirects**: `http://localhost:3000/api/auth/discord/callback`
   - **Client Secret** — по желанию: скопировать в `.env` (`NUXT_DISCORD_CLIENT_SECRET`). Без него вход работает через PKCE.
5. Открыть <http://localhost:3000> и нажать «Войти через Discord».

> Без `NUXT_DISCORD_CLIENT_ID` кнопка входа вернёт на страницу с подсказкой — это ожидаемо.

## Переменные окружения

Файл `.env` в корне (не коммитится). Шаблон — `.env.example`.

| Переменная | Обязательна | Что это |
|---|---|---|
| `NUXT_DISCORD_CLIENT_ID` | да | Client ID приложения (тот же, что `BOT_CLIENT_ID` у бота) |
| `NUXT_DISCORD_CLIENT_SECRET` | нет | Client Secret из Developer Portal. Не нужен: обмен кода идёт через PKCE, но с секретом тоже работает |
| `NUXT_SESSION_PASSWORD` | да | Пароль подписи cookie-сессии, не короче 32 символов |
| `NUXT_BOT_API_URL` | да | Адрес API бота, по умолчанию `http://localhost:4000` |
| `NUXT_BOT_API_TOKEN` | да | `API_ADMIN_TOKEN` бота |
| `NUXT_PUBLIC_DISCORD_CLIENT_ID` | нет | Client ID для ссылки-приглашения бота (не секрет) |
| `NUXT_DISCORD_REDIRECT_URI` | нет | Переопределить redirect_uri (за прокси/на боевом домене) |

## API дашборда

Все роуты, кроме `/api/auth/*`, требуют активной сессии.

| Метод | Путь | Назначение |
|---|---|---|
| `GET` | `/api/auth/discord` | Редирект на Discord |
| `GET` | `/api/auth/discord/callback` | Обмен кода, создание сессии |
| `GET` | `/api/auth/me` | Текущий пользователь |
| `POST` | `/api/auth/logout` | Выход |
| `GET` | `/api/guilds` | Серверы, где вы админ и где есть бот |
| `GET` | `/api/guilds/:id/settings` | Настройки сервера |
| `PATCH` | `/api/guilds/:id/settings` | Частичное обновление настроек |
| `GET` | `/api/guilds/:id/channels` | Каналы и категории для выпадающих списков |

## Что можно настроить

| Поле | Раздел | Ограничения |
|---|---|---|
| `prefix` | Общие | до 5 символов, без пробелов, пусто → `null` |
| `quotesPrefix` | Общие | до 5 символов, не пустой |
| `starboardEmoji` | Звёздный канал | до 100 символов |
| `starboardChannel` | Звёздный канал | текстовый канал этого сервера |
| `starboardCount` | Звёздный канал | 1–1000 |
| `proposalChannel` | Предложения | текстовый канал этого сервера |
| `voiceHubChannel` | Временные голосовые | голосовой канал |
| `voiceCategory` | Временные голосовые | категория |
| `voiceNameTemplate` | Временные голосовые | до 100 символов |
| `voiceDefaultLimit` | Временные голосовые | 0–99 или `null` |

Правила проверяются дважды: в API бота (`src/api/controllers/guildSettings.ts`) и, по белому списку полей, в Nuxt (`server/api/guilds/[id]/settings.patch.ts`).

Изменения сохраняются **автоматически**: страница ждёт 700 мс после последней правки, отправляет только изменённые поля и показывает статус (сохранение / сохранено / ошибка). Кнопка «Сохранить» остаётся для ручного повтора.

## Права доступа

Пользователь видит сервер, если одновременно:

1. у него есть право **Manage Server** в Discord (или он владелец);
2. бот уже приглашён на этот сервер.

Проверка выполняется на сервере при каждом запросе к `/api/guilds/*`; прямой запрос к чужому серверу вернёт `403`.

## Разработка

```bash
pnpm dev        # dev-сервер на 3000
pnpm lint       # ESLint
pnpm typecheck  # проверка типов (vue-tsc)
pnpm build      # сборка
```

### Про `pnpm lint`

В связке `@nuxt/eslint` + `@nuxt/ui` есть баг: в сгенерированный `.nuxt/eslint.config.mjs` путь к модулю попадает в виде `E:/...`, и Node на Windows падает с `ERR_UNSUPPORTED_ESM_URL_SCHEME`. Скрипт `scripts/fix-eslint-imports.mjs` перед линтом переписывает путь в `file:///E:/...`. Убирается вместе со строкой в `package.json`, когда баг починят в библиотеке.
