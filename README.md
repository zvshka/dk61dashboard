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
│   └── default.vue         каркас: дерево серверов в сайдбаре + панель страницы
├── components/
│   ├── AppLogo.vue         логотип DK61 (размер задаётся через font-size)
│   ├── DashboardPage.vue   панель страницы: шапка с кнопками + тело
│   ├── KpiCard.vue         карточка одного показателя
│   ├── BarSeries.vue       график активности на UChart (@tanstack/charts)
│   ├── StatsOverview.vue   KPI + график + топ команд + таблица серверов
│   └── ServerTabs.vue      вкладки «Настройки / Статистика» внутри сервера
├── composables/useAuth.ts  текущий пользователь и флаг разработчика
├── plugins/auth.ts         один раз за загрузку спрашивает /api/auth/me
├── middleware/
│   ├── auth.global.ts      пускает только авторизованных (кроме /login)
│   └── dev-only.ts         закрывает /admin для не-разработчиков
└── pages/
    ├── index.vue           редирект на /stats
    ├── login.vue           вход (layout: false — без сайдбара)
    ├── stats.vue           моя статистика по всем своим серверам
    ├── admin.vue           статистика по всем серверам бота (только разработчик)
    ├── servers/index.vue   редирект на /stats (серверы живут в дереве сайдбара)
    └── servers/[id]/
        ├── index.vue       настройки сервера (автосохранение)
        └── stats.vue       статистика сервера

server/                     только сервер, в браузер не попадает
├── api/
│   ├── auth/               дискорд-вход: discord, discord/callback, me, logout
│   ├── guilds/             список серверов, настройки, каналы, статистика
│   └── stats/              summary.get.ts — мои серверы, global.get.ts — все (dev)
└── utils/
    ├── auth.ts             сессия, проверки прав, PKCE, redirect_uri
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
6. Там же спрашиваем у бота `/bot/devs/:id`, владелец ли это бота, и кладём в сессию флаг `isDev`.
7. Редирект на `/stats`.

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
| Сводка по своим серверам | всё выше, но `guild IN (…)` | `/bot/stats/summary?guildIds=…` |
| Сводка по всем серверам бота | то же, но без списка — бот берёт свои гильдии | `/bot/stats/summary` |

Графики — `UChart` из Nuxt UI поверх `@tanstack/charts` (столбцы по дням, оси, сетка, тултипы).

### Кто что видит

| Страница | Кому доступна |
|---|---|
| `/stats` — «Моя статистика» | каждому: только серверы, где у него есть Manage Server |
| `/servers/:id` и `/servers/:id/stats` | только админам этого сервера (`requireGuildAccess`) |
| `/admin` — «Статистика бота» | только владельцу/разработчику (`requireDev` + флаг `isDev` в сессии) |

Список серверов для `/stats` берётся из сессии, а не из запроса браузера, поэтому подставить чужие серверы нельзя. Глобальная сводка доступна лишь тому, кого бот считает своим разработчиком (`/bot/devs/:id`).

## API дашборда

Все роуты, кроме `/api/auth/*`, требуют сессию.

| Метод | Путь | Что делает |
|---|---|---|
| `GET` | `/api/auth/discord` | редирект на Discord |
| `GET` | `/api/auth/discord/callback` | обмен кода, сохранение сессии |
| `GET` | `/api/auth/me` | текущий пользователь и флаг `isDev` |
| `POST` | `/api/auth/logout` | выход |
| `GET` | `/api/guilds` | серверы пользователя, где есть бот |
| `GET` | `/api/guilds/:id/settings` | настройки сервера |
| `PATCH` | `/api/guilds/:id/settings` | частичное обновление |
| `GET` | `/api/guilds/:id/channels` | каналы и категории |
| `GET` | `/api/guilds/:id/stats` | статистика сервера |
| `GET` | `/api/stats/summary` | сводка по серверам пользователя |
| `GET` | `/api/stats/global` | сводка по всем серверам бота (только dev) |

## Что добавлено в API бота

В `../dk61rewrite/src/api/controllers/`:

- `guildSettings.ts` — `GET/PATCH /bot/guilds/:id/settings`, `GET /bot/guilds/:id/channels`;
- `botStats.ts` — `GET /bot/guilds/:id/stats`, `GET /bot/stats/summary` (с `guildIds` — выбранные серверы, без них — все серверы бота).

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

- **Redirects**: `http://localhost:3000/api/auth/discord/callback` (для боевого домена — свой адрес)
- **Client Secret** — по желанию (вход работает и без него, через PKCE).

Важно: redirect URI должен быть зарегистрирован **в том приложении, чей `client_id` указан в `.env`** — Discord сравнивает строку побайтово и на любое расхождение отвечает «Некорректный oauth2 uri».

Приложение для входа **не обязано** совпадать с приложением бота. OAuth нужен только чтобы получить `identify guilds`; наличие бота на сервере и признак «разработчик» проверяются через API бота (`/bot/guilds`, `/bot/devs/:id`) и от `client_id` не зависят. Совпадать они могут просто для единого названия в окне авторизации.

У нас так и есть: локально вход идёт через тестовое приложение `testo` (`460719503462891531`), потому что его redirect URI на `localhost` уже зарегистрирован, а в приложении реального бота (`595909192678768652`) — только боевой адрес. Для продакшена в `NUXT_DISCORD_CLIENT_ID` ставится ID реального бота.

### 3. Дашборд

```bash
pnpm install
pnpm dev             # http://localhost:3000
```

### Переменные окружения

Файл `.env` (не коммитится), шаблон — `.env.example`.

| Переменная | Обяз. | Что это |
|---|---|---|
| `NUXT_DISCORD_CLIENT_ID` | да | Приложение, через которое входят в панель. В нём должен быть зарегистрирован redirect URI (совпадать с приложением бота не обязано) |
| `NUXT_DISCORD_CLIENT_SECRET` | нет | Client Secret того же приложения (PKCE работает и без него) |
| `NUXT_SESSION_PASSWORD` | да | Пароль подписи cookie-сессии, ≥32 символов |
| `NUXT_BOT_API_URL` | да | Адрес API бота, `http://localhost:4000` |
| `NUXT_BOT_API_TOKEN` | да | `API_ADMIN_TOKEN` бота |
| `NUXT_PUBLIC_DISCORD_CLIENT_ID` | нет | Client ID **приложения бота** — для ссылки-приглашения (не секрет) |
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
