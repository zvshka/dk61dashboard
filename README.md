# DK61 Dashboard

Веб-панель для Discord-бота [dk61rewrite](../dk61rewrite): вход через Discord, список ваших серверов, настройки бота и статистика.

## Как это устроено

```
браузер
  │  cookie с подписанной сессией
  ▼
Nuxt 4 (порт 3000)                ← этот репозиторий
  │  Authorization: Bearer <API_ADMIN_TOKEN>
  ▼
API бота (порт 4000)              ← ../dk61rewrite, Ts.ED + discord.js
  │
  ▼
PostgreSQL (таблицы Guild, Stat, TempVoiceRoom, …)
```

Браузер **никогда** не общается с API бота напрямую: токен бота живёт только в серверных роутах Nuxt. Любой запрос из браузера попадает в `server/api/*`, там проверяется сессия и права, и только потом идёт запрос к боту.

## Структура проекта

```
app/                        код, который выполняется в браузере (и на SSR)
├── app.vue                 корень: <UApp> + NuxtLayout + NuxtPage
├── app.config.ts           палитра Nuxt UI (primary: green, neutral: neutral)
├── assets/css/main.css     подключение Tailwind + тема
├── layouts/
│   └── default.vue         каркас дашборда: сайдбар + панель страницы
├── components/
│   ├── AppLogo.vue         логотип DK61 (размер задаётся через font-size)
│   ├── DashboardPage.vue   панель страницы: шапка с кнопками + тело
│   ├── KpiCard.vue         карточка одного показателя
│   ├── BarSeries.vue       столбчатая диаграмма по дням (без библиотек)
│   └── ServerTabs.vue      вкладки «Настройки / Статистика» внутри сервера
├── composables/useAuth.ts  текущий пользователь из общего состояния
├── plugins/auth.ts         один раз за загрузку спрашивает /api/auth/me
├── middleware/auth.global.ts  пускает только авторизованных (кроме /login)
└── pages/
    ├── index.vue           редирект на /servers
    ├── login.vue           вход (layout: false — без сайдбара)
    ├── stats.vue           моя статистика по всем серверам
    ├── servers/index.vue   список серверов
    └── servers/[id]/
        ├── index.vue       настройки сервера (автосохранение)
        └── stats.vue       статистика сервера

server/                     только сервер, в браузер не попадает
├── api/
│   ├── auth/               дискорд-вход: discord, discord/callback, me, logout
│   ├── guilds/             список серверов, настройки, каналы, статистика
│   └── stats/summary.get.ts  сводка по всем серверам пользователя
└── utils/
    ├── auth.ts             сессия, проверка прав, PKCE, redirect_uri
    └── bot-api.ts          клиент API бота (подставляет админ-токен)

shared/types/               типы, общие для app и server
├── auth.ts                 пользователь, сервер, настройки, каналы
└── stats.ts                форматы статистики
```

## Вход через Discord

Authorization Code flow с **PKCE (S256)** — секрет приложения не обязателен.

1. Кнопка «Войти» ведёт на `/api/auth/discord`.
   Роут генерирует `state` и PKCE-пару, кладёт их в подписанную cookie и уводит на `discord.com/oauth2/authorize` со scope `identify guilds`.
2. Discord возвращает на `/api/auth/discord/callback?code=…&state=…`.
3. Колбэк сверяет `state`, меняет `code` на токен (в теле передаётся `code_verifier`; `client_secret` добавляется, только если он задан в `.env`).
4. По токену запрашиваются профиль и список серверов.
5. В сессию попадают только `id`, имя, аватар и серверы, где у пользователя есть право **Manage Server** (или он владелец). Токен Discord нигде не сохраняется.
6. Редирект на `/servers`.

Сессия — запечатанная cookie `h3` (`useSession`), живёт 7 дней, подписана `NUXT_SESSION_PASSWORD`.

Права проверяются на сервере в каждом запросе: `requireGuildAccess(event, id)` ищет сервер в сессии и отдаёт `403`, если его там нет. Middleware во фронтенде — только для навигации, не для безопасности.

## Настройки сервера

Страница `/servers/:id` показывает форму из четырёх блоков: общие настройки, звёздный канал, предложения, временные голосовые.

**Автосохранение:**
- правка формы → пауза 700 мс → `PATCH /api/guilds/:id/settings`;
- в теле только **изменённые** поля (сравнение с последним сохранённым состоянием);
- статус в шапке: «Изменения сохраняются автоматически» → «Сохранение…» → «Сохранено в HH:MM» или текст ошибки;
- пока запрос в полёте, новые правки ставятся в очередь и уходят вторым запросом;
- при ошибке автоповтор не включается — есть кнопка «Сохранить».

Валидация дублируется: белый список полей в `server/api/guilds/[id]/settings.patch.ts` и проверка значений в API бота (`src/api/controllers/guildSettings.ts`).

## Статистика

Данные лежат в таблице `Stat` бота: каждая запись — использование команды с `additionalData = { user, guild, channel }`. Отсюда считаются активность по дням, топ команд и число уникальных пользователей.

| Что | Откуда | Эндпоинт |
|---|---|---|
| Участники, каналы, роли, бусты | Discord (кэш бота) | `/bot/guilds/:id/stats` |
| Использования команд, топ, серия по дням | `Stat` по `additionalData->>'guild'` | там же |
| Контент бота (комнаты, профили, предложения, звёзды) | Prisma-модели | там же |
| Сводка по всем серверам | всё выше, но `guild IN (...)` | `/bot/stats/summary?guildIds=…` |

Диаграмма — обычные `div` с высотой в процентах (`BarSeries.vue`). `UChart` из Nuxt UI требует `@tanstack/charts`, поэтому обошлись без лишней зависимости.

## API дашборда

Все роуты, кроме `/api/auth/*`, требуют сессию.

| Метод | Путь | Что делает |
|---|---|---|
| `GET` | `/api/auth/discord` | редирект на Discord |
| `GET` | `/api/auth/discord/callback` | обмен кода, сохранение сессии |
| `GET` | `/api/auth/me` | текущий пользователь |
| `POST` | `/api/auth/logout` | выход |
| `GET` | `/api/guilds` | серверы пользователя, где есть бот |
| `GET` | `/api/guilds/:id/settings` | настройки сервера |
| `PATCH` | `/api/guilds/:id/settings` | частичное обновление |
| `GET` | `/api/guilds/:id/channels` | каналы и категории |
| `GET` | `/api/guilds/:id/stats` | статистика сервера |
| `GET` | `/api/stats/summary` | сводка по всем серверам |

## Что добавлено в API бота

В `../dk61rewrite/src/api/controllers/`:

- `guildSettings.ts` — `GET/PATCH /bot/guilds/:id/settings`, `GET /bot/guilds/:id/channels`;
- `botStats.ts` — `GET /bot/guilds/:id/stats`, `GET /bot/stats/summary`.

В `src/configs/api.ts` API включён (`enabled: true`), поэтому боту теперь нужны `API_PORT` и `API_ADMIN_TOKEN` в `.env`.

## Настройка

### 1. База и бот

```bash
cd ../dk61rewrite
npm run dev          # в логе должно быть: API Server listening on port 4000
```

Postgres берётся из `DATABASE_URL` бота. Если схема ушла вперёд (`prisma/schema.prisma`), выполните `npx prisma db push`.

### 2. Дискорд-приложение

[Developer Portal](https://discord.com/developers/applications) → ваше приложение → **OAuth2**:

- **Redirects**: `http://localhost:3000/api/auth/discord/callback`
- **Client Secret** — по желанию (вход работает и без него, через PKCE).

Важно: `client_id` в `.env` должен принадлежать **тому же приложению**, чей `BOT_TOKEN` у бота (проверить: `GET /api/v10/applications/@me` с заголовком `Authorization: Bot <token>` — поле `id`).

### 3. Дашборд

```bash
pnpm install
pnpm dev             # http://localhost:3000
```

### Переменные окружения

Файл `.env` (не коммитится), шаблон — `.env.example`.

| Переменная | Обяз. | Что это |
|---|---|---|
| `NUXT_DISCORD_CLIENT_ID` | да | Client ID приложения |
| `NUXT_DISCORD_CLIENT_SECRET` | нет | Client Secret (PKCE работает и без него) |
| `NUXT_SESSION_PASSWORD` | да | Пароль подписи cookie-сессии, ≥32 символов |
| `NUXT_BOT_API_URL` | да | Адрес API бота, `http://localhost:4000` |
| `NUXT_BOT_API_TOKEN` | да | `API_ADMIN_TOKEN` бота |
| `NUXT_PUBLIC_DISCORD_CLIENT_ID` | нет | Client ID для ссылки-приглашения |
| `NUXT_DISCORD_REDIRECT_URI` | нет | Переопределить redirect_uri (прокси/боевой домен) |

Сменить пароль сессии = разлогинить всех.

## Разработка

```bash
pnpm dev         # dev-сервер
pnpm lint        # ESLint (см. ниже)
pnpm typecheck   # vue-tsc + tsc
pnpm build       # сборка
```

### Куда класть новый код

- **Новая страница** → `app/pages/…`, обернуть в `<DashboardPage title="…">`.
- **Новый запрос к боту** → `server/api/…`, обязательно `requireGuildAccess` или `requireUser`, затем `botApi(event, '/bot/…')`.
- **Новый эндпоинт бота** → `../dk61rewrite/src/api/controllers/`, добавить в `index.ts` (он монтируется автоматически).
- **Общий тип** → `shared/types/`.

### Про `pnpm lint`

Связка `@nuxt/eslint` + `@nuxt/ui` на Windows генерирует `.nuxt/eslint.config.mjs` с путём `E:/…`, и Node принимает `E:` за URL-схему (`ERR_UNSUPPORTED_ESM_URL_SCHEME`). Скрипт `scripts/fix-eslint-imports.mjs` перед линтом переписывает путь в `file:///E:/…`. Когда баг исправят в библиотеке — скрипт и строку в `package.json` можно удалить. ESLint из IDE этот обход не выполняет, запускайте именно `pnpm lint`.
