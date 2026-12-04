# My Portfolio

Личное портфолио на **Next.js 16**, **React 19** и **Prisma 7** с админ-панелью и полным Docker-развёртыванием. Быстрый, доступный (AA-контраст, focus-trap, skip-link), адаптивный и оптимизированный под скорость (Lighthouse ~96-100).

---

## Стек

| Слой               | Технологии                                                                      |
| ------------------ | ------------------------------------------------------------------------------- |
| Frontend           | Next.js 16.4.6 (App Router, Turbopack, standalone), React 19.2.8, SCSS          |
| Backend / API      | Next.js Route Handlers, zod-валидация                                           |
| ORM                | Prisma 7 (`prisma-client` + `@prisma/adapter-pg`) + PostgreSQL 16               |
| Авторизация        | JWT (httpOnly-cookie) + bcryptjs                                                |
| Файлы              | `sharp`, загрузка в `/uploads`, immutable Cache-Control                         |
| Dev-инфраструктура | TypeScript 5, ESLint 9, Autoprefixer                                            |
| Деплой             | Docker multi-stage + docker-compose (db / migrate / app), nginx + certbot (TLS) |

---

## Возможности

- **Главная страница** — навигационное меню («Обо мне», «Проекты», «Контакты»), профиль, фото-слайдер, карточки проектов, тема light/dark (переключатель в шапке).
- **Админ-панель** `/admin` — редактирование «О себе», проектов, фото (загрузка/удаление), смена пароля с подтверждением по email, выход.
- **Авторизация** — JWT в httpOnly-куки, `bcryptjs`, защищённые API-роуты, смена пароля с одноразовой ссылкой из email (Resend).
- **SEO/доступность** — `robots.txt`, `sitemap.xml`, Open Graph, skip-link, focus-trap, контрасты AA.
- **Производительность** — `next/image` + `sizes`/`priority`, `next/dynamic` для админ-форм, `sharp`.

---

## Структура проекта

```
my-portfolio/
├─ docker/
│  ├─ Dockerfile           # multi-stage: deps → builder → migrator → runner (standalone)
│  ├─ docker-compose.yml   # db / migrate / app (+ healthcheck)
│  └─ nginx/
│     └─ portfolio.conf    # reverse-proxy на хосте VPS + TLS (Let's Encrypt)
├─ prisma/
│  ├─ schema.prisma        # модели Profile, Photo, Project, Admin
│  ├─ migrations/          # SQL-миграции
│  └─ seed.ts              # демо-профиль + создание админа
├─ src/
│  ├─ app/                 # App Router (страницы, Route Handlers: api/auth, api/profile, api/projects, api/photos, api/upload, api/health)
│  ├─ components/          # home/, admin/, ui/, footer/
│  ├─ lib/                 # db.ts, auth.ts, api.ts, constants.ts, theme.ts, csrf.ts, rate-limit.ts
│  └─ generated/prisma/    # сгенерированный Prisma-клиент (не редактировать)
├─ public/uploads/         # загруженные изображения
├─ .env.example            # шаблон переменных окружения
├─ prisma7.config.ts       # конфиг Prisma v7 (schema, миграции, seed)
├─ next.config.ts          # output: "standalone", Cache-Control headers
└─ package.json
```

---

## Требования

- Node.js 20+ (локальная разработка)
- PostgreSQL 14+ (локально) **или** Docker + Docker Compose (рекомендуется)

---

## Переменные окружения

Скопируйте `.env.example` в `.env` и заполните значения.

```env
# PostgreSQL
POSTGRES_USER=portfolio
POSTGRES_PASSWORD=replace-with-strong-password
POSTGRES_DB=portfolio

# URL подключения (нужен для Prisma)
DATABASE_URL="postgresql://portfolio:replace-with-strong-password@localhost:5432/portfolio"

# Админ, создаётся при seed
AUTH_ADMIN_LOGIN=admin
AUTH_ADMIN_PASSWORD=replace-with-strong-password
ADMIN_EMAIL=admin@example.com

# JWT-секрет (обязателен): openssl rand -hex 64
AUTH_SECRET=replace-with-64-hex-chars

# Публичный URL (в production обязателен)
SITE_URL=http://localhost:3000

# Resend (подтверждение смены пароля)
RESEND_API_KEY=
MAIL_FROM=Portfolio <noreply@ababkov-ao.ru>
```

> **SITE_URL:** в production-сборке отсутствие или некорректный `SITE_URL` — ошибка старта/сборки, а не тихий canonical на `localhost`. На сервере указывайте `https://ababkov-ao.ru`.

> **Важно:** `AUTH_ADMIN_PASSWORD` и `AUTH_SECRET` задаются один раз при первом запуске. Сид создаёт админа, если его ещё нет. У существующего админа пароль **не** перезаписывается, кроме одного случая: если cost bcrypt-хеша ниже 12, сид перехеширует текущий пароль из `.env` (апгрейд слабого хеша). Обычная смена пароля — в админке (`/admin?tab=password`): запрос отправляет письмо, новый пароль применяется только после перехода по ссылке; при подтверждении все сессии админа инвалидируются.
>
> Сид **откажется** работать, если `AUTH_ADMIN_PASSWORD` пуст, короче 8 символов, равен `admin123` или `replace-with-strong-password` — защита от тривиального пароля.
>
> **PostgreSQL в Docker:** `POSTGRES_PASSWORD` применяется только при **первом** создании volume `db-data`. Если поменять пароль в `.env` позже, существующая БД продолжит использовать старый пароль, и `migrate` упадёт с `P1000`. Синхронизируйте пароль SQL-командой `ALTER USER … WITH PASSWORD …` или пересоздайте volumes (см. «Траблшутинг»).

---

## Запуск (Docker — рекомендовано)

```bash
# 1. Настроить окружение
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
# и заполнить значения

# 2. Собрать и поднять весь стек (db → migrate → app)
docker compose --env-file .env -f docker/docker-compose.yml up -d --build

# 3. Проверка
docker compose --env-file .env -f docker/docker-compose.yml logs migrate   # "Seed completed: ..."
docker compose --env-file .env -f docker/docker-compose.yml ps             # db и app должны быть (healthy)
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000   # 200
# Windows PowerShell: (Invoke-WebRequest -Uri http://localhost:3000).StatusCode
```

Приложение доступно на `http://localhost:3000`. Админ-панель — `http://localhost:3000/admin`, вход по `AUTH_ADMIN_LOGIN` / `AUTH_ADMIN_PASSWORD`.

### Что делает команда развёртывания

- **db** — PostgreSQL 16, volume `db-data`, healthcheck `pg_isready`.
- **migrate** — применяет миграции (`prisma migrate deploy`) и запускает seed (создаёт демо-профиль и админа; устаревшие `project-demo-*` удаляются). Работает один раз, `restart: "no"`. Требует `AUTH_ADMIN_LOGIN`/`AUTH_ADMIN_PASSWORD` и валидный `ADMIN_EMAIL`; seed пишет/обновляет email админа и падает, если email не задан или невалиден.
- **app** — standalone-сборка Next.js, volume `uploads`, порт `127.0.0.1:3000`, env `HOSTNAME=0.0.0.0` (иначе Next слушает IP контейнера и healthcheck по `127.0.0.1` не сработает), healthcheck через `GET /api/health` (30s interval, старт-период 40s).

### HTTPS (nginx)

nginx запускается **на хосте**, вне Docker-стэка (как раньше Caddy). Конфиг — `docker/nginx/portfolio.conf`, проксирует на `127.0.0.1:3000`. Сертификаты выпускает `certbot`, автопродление — `certbot.timer`.

Домен рабочий — `ababkov-ao.ru`. Сертификат покрывает и `www.ababkov-ao.ru`, но тот только редиректит на apex (по HTTP и по HTTPS), чтобы не было ошибки несовпадения имени. Access-логи nginx отключены (`access_log off`) — в них попадали бы IP всех посетителей; для диагностики остаются error-логи.

```bash
# 1. Пакеты
apt update && apt install -y nginx certbot

# 2. Конфиг: подставьте свой домен вместо ababkov-ao.ru
mkdir -p /var/www/certbot && chown www-data: /var/www/certbot
cp docker/nginx/portfolio.conf /etc/nginx/sites-available/portfolio.conf
ln -s /etc/nginx/sites-available/portfolio.conf /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# 3. Сертификат: сначала работает только :80, блоки :443 временно закомментированы
#    (nginx не стартует, пока нет ssl-файлов). ACME-location есть и в apex,
#    и в www-блоке :80 — иначе www-редирект увёл бы проверку на неработающий :443.
nginx -t && systemctl reload nginx
certbot certonly --webroot -w /var/www/certbot \
  -d ababkov-ao.ru -d www.ababkov-ao.ru \
  --agree-tos -m you@example.com --non-interactive

# 4. Вернуть блок :443 в конфиге и включить автопродление
nginx -t && systemctl reload nginx
systemctl enable --now certbot.timer
```

Требования: A-записи на `ababkov-ao.ru` и `www.ababkov-ao.ru` → IP VPS, порты 80 и 443 открыты (ACME-челлендж идёт по HTTP).

Проверка:

```bash
curl -I http://ababkov-ao.ru             # 301 → https
curl -I https://ababkov-ao.ru            # 200, HSTS ровно один
curl -I http://www.ababkov-ao.ru         # 301 → https://ababkov-ao.ru
curl -I https://www.ababkov-ao.ru        # 301 → https://ababkov-ao.ru (без ошибки TLS)
certbot renew --dry-run                  # проверка продления
```

Особенности конфига, которые нельзя потерять при правках:

- **`proxy_set_header X-Forwarded-For $remote_addr`** (а не `$proxy_add_x_forwarded_for`) — `getClientIp()` в `src/lib/rate-limit.ts` берёт последний hop XFF; с append'ом клиент подставлял бы свой IP и обходил rate-limit логина.
- **`limit_req_zone` + `location = /api/auth/login`** — 5 запросов/мин на IP (`burst=5 nodelay`) до того, как запрос дойдёт до приложения. Считает и успешные попытки, поэтому не опускайте ниже `LOGIN_MAX_ATTEMPTS` (`src/lib/rate-limit.ts:86`).
- **`client_max_body_size 8m`** — дефолт nginx 1m обрезал бы загрузку фотографий (приложение лимитирует 5 МБ).
- **Security-заголовки не дублируются** — их отдаёт `next.config.ts`; `add_header` в nginx добавляет, а не заменяет, поэтому дубль давал бы два HSTS с разным `max-age`.

---

## Docker-команды (шпаргалка)

Команды отсортированы по частоте использования — от самых частых к редким.

> Для краткости переменная `COMPOSE` = `docker compose --env-file .env -f docker/docker-compose.yml`.
> Linux/macOS: `export COMPOSE="docker compose --env-file .env -f docker/docker-compose.yml"` — далее `$COMPOSE …`.
> Windows PowerShell: используйте полную команду из таблицы (PowerShell не разбивает строку из переменной на аргументы).

| Команда | Назначение |
| ------- | ---------- |
| `docker compose --env-file .env -f docker/docker-compose.yml up -d`                                                 | Поднять весь стек (db → migrate → app). Повторный запуск пересоздаёт только изменённые контейнеры |
| `docker compose --env-file .env -f docker/docker-compose.yml up -d --build`                                         | Пересобрать образы и поднять стек — основной цикл после изменений кода                            |
| `docker compose --env-file .env -f docker/docker-compose.yml build`                                                 | Собрать оба образа (`docker-app` и `docker-migrate`) без запуска                                  |
| `docker compose --env-file .env -f docker/docker-compose.yml logs -f app`                                           | Следить за логами приложения (живой поток)                                                        |
| `docker compose --env-file .env -f docker/docker-compose.yml logs migrate`                                          | Проверить, что миграции и сид применились (`Seed completed: …`)                                   |
| `docker compose --env-file .env -f docker/docker-compose.yml ps`                                                    | Статус контейнеров (`Up`, `Exit`, `Healthy`)                                                      |
| `docker compose --env-file .env -f docker/docker-compose.yml restart app`                                           | Перезапуск одного сервиса без остановки остальных                                                 |
| `docker compose --env-file .env -f docker/docker-compose.yml stop`                                                  | Остановить контейнеры (сохраняет их, данные и volumes нетронуты)                                  |
| `docker compose --env-file .env -f docker/docker-compose.yml start`                                                 | Запустить остановленный стек сразу (`stop` → `start` быстрее, чем `up`)                           |
| `docker compose --env-file .env -f docker/docker-compose.yml down`                                                  | Полностью остановить и удалить контейнеры + сеть. **Volumes (БД и uploads) сохраняются**          |
| `docker compose --env-file .env -f docker/docker-compose.yml build --no-cache`                                      | Принудительная пересборка обоих образов без кэша (если Docker отдаёт устаревший слой)             |
| `docker compose --env-file .env -f docker/docker-compose.yml run --rm migrate`                                      | Запустить сервис миграций вручную: `prisma migrate deploy` + seed                                 |
| `docker exec -it docker-app-1 sh`                                                                                   | Открыть shell внутри контейнера приложения (отладка, инспекция файлов)                            |
| `docker compose --env-file .env -f docker/docker-compose.yml exec db psql -U %POSTGRES_USER% -d %POSTGRES_DB%`      | Интерактивный `psql` в базе данных (Windows: `%%VAR%%`; Linux/macOS: `$VAR`)                      |
| `docker compose --env-file .env -f docker/docker-compose.yml run --rm migrate sh`                                   | Интерактивный shell в окружении мигратора (с Prisma CLI/openssl)                                  |
| `docker compose --env-file .env -f docker/docker-compose.yml config`                                                | Показать итоговый конфиг после подстановки переменных окружения                                   |
| `docker compose --env-file .env -f docker/docker-compose.yml down -v`                                               | Полный сброс: удаляет контейнеры, сеть **и volumes** (БД и загруженные файлы). Осторожно!         |
| `docker cp docker-app-1:/app/public/uploads/photo.jpg ./`                                                           | Скопировать файл из контейнера на хост (и наоборот)                                               |
| `docker system prune -af`                                                                                           | Удалить все неиспользуемые образы, контейнеры и кэш сборки (освобождение места)                   |

---

## Запуск (локальная разработка)

### 1. Установить зависимости

```bash
npm install
```

### 2. Создать пользователя и базу PostgreSQL

Подключитесь к PostgreSQL от имени суперпользователя (`postgres`):

```bash
psql -U postgres
```

Выполните SQL-команды:

```sql
-- Создать пользователя и базу данных
CREATE USER portfolio WITH PASSWORD 'replace-with-strong-password';
CREATE DATABASE portfolio OWNER portfolio;

-- Выдать право на создание баз (нужно для Prisma shadow database)
ALTER USER portfolio CREATEDB;

\q
```

### 3. Настроить переменные окружения

Скопируйте `.env.example` в `.env` и заполните значения. Убедитесь, что `DATABASE_URL` совпадает с данными PostgreSQL:

```bash
# Windows PowerShell
Copy-Item .env.example .env
```

### 4. Применить миграции и сид

```bash
npx prisma generate
npx prisma migrate dev
npx tsx prisma/seed.ts
```

### 5. Запустить dev-сервер

```bash
npm run dev
```

Откройте `http://localhost:3000`.

### Скрипты

```bash
npm run dev       # dev-сервер (Next.js)
npm run build     # production-сборка (standalone)
npm run start     # запуск production-сборки
npm run lint      # ESLint
npx tsc --noEmit  # проверка типов
```

> **Примечание:** если во время разработки отключён Docker и порт `3000` уже занят, остановите лишние процессы, чтобы избежать «затенения» порта (см. раздел «Траблшутинг»).

---

## Docker-образ (Dockerfile)

Multi-stage сборка:

1. `deps` — установка зависимостей `npm ci` (ровно по `package-lock.json`).
2. `prisma` — `openssl` + `prisma generate`; отдельный слой с Prisma Client, без `next build`.
3. `builder` — `npm run build` (Next standalone) с готовым Prisma Client из stage `prisma`.
4. `migrator` — лёгкий слой с Prisma CLI + `openssl`; применяет миграции и сид (запускается от root для прав на engines). Не зависит от `builder`.
5. `runner` — минимальный runtime `node server.js` от пользователя `nextjs`, volume `uploads`, healthcheck `GET /api/health`.

Нативные модули (`sharp`, `pg`) требуют `node:22-slim` (не alpine).

---

## API

| Метод  | Путь                 | Описание                             |
| ------ | -------------------- | ------------------------------------ |
| POST   | `/api/auth/login`    | Вход, выдача JWT в httpOnly-куки     |
| GET    | `/api/auth/me`       | Текущий админ по токену (защищённый) |
| POST   | `/api/auth/logout`   | Выход, удаление куки                 |
| POST   | `/api/auth/password/request` | Запрос смены пароля, отправка письма (админ) |
| POST   | `/api/auth/password/confirm` | Подтверждение смены пароля по токену из письма |
| GET    | `/api/profile`       | Профиль (публичный)                  |
| PUT    | `/api/profile`       | Редактирование профиля (админ)       |
| GET    | `/api/projects`      | Список проектов (публичный)          |
| POST   | `/api/projects`      | Создание проекта (админ)             |
| PUT    | `/api/projects/[id]` | Обновление проекта (админ)           |
| DELETE | `/api/projects/[id]` | Удаление проекта (админ)             |
| POST   | `/api/photos`        | Добавление фото (админ)              |
| PUT    | `/api/photos`        | Изменение порядка фото (админ)       |
| PATCH  | `/api/photos/[id]`   | Обновление фото (админ)              |
| DELETE | `/api/photos/[id]`   | Удаление фото (админ)                |
| POST   | `/api/upload`        | Загрузка файла в `/uploads` (админ)  |
| GET    | `/api/health`        | Health-проба (публичный, без БД)     |

---

## База данных (Prisma)

Модели (`prisma/schema.prisma`):

- **Profile** — имя, должность, описание.
- **Project** — заголовок, описание, ссылка, порядок.
- **Photo** — фото профиля или проекта, alt, порядок.
- **Admin** — логин, email, bcrypt-хэш пароля, `tokenVersion` для инвалидации сессий.
- **PendingPasswordChange** — одноразовый токен подтверждения смены пароля (хранится hash, TTL, consumedAt).

Генерация клиента из приложения: `src/generated/prisma`. Конфиг Prisma v7 в `prisma7.config.ts` (**не** `prisma.config.ts`).

---

## Траблшутинг

- **`localhost:3000` отвечает неправильное приложение** — порт может «перекрываться» запущенным отдельно `next dev`. Проверьте, какой процесс слушает 3000: `netstat -ano | findstr :3000` (Windows) или `lsof -i :3000` (Linux/macOS). Остановите лишний dev-сервер, оставив только Docker-проки.
- **Логин возвращает 401 сразу после первого запуска** — проверьте, что `AUTH_ADMIN_LOGIN`/`AUTH_ADMIN_PASSWORD` дошли до `migrate`-контейнера, и что админ действительно создан при seed (`docker compose logs migrate`).
- **`migrate` падает с ошибкой про `AUTH_ADMIN_PASSWORD`** — сид с 2026-09 валидирует пароль (≥8 символов, не плейсхолдер, не `admin123`). Задайте нормальный пароль в `.env` и перезапустите: `docker compose --env-file .env -f docker/docker-compose.yml up -d --force-recreate migrate`.
- **`docker compose up` не стартует с сообщением про `AUTH_ADMIN_LOGIN/PASSWORD required`** — переменные админа больше не имеют дефолтов; добавьте их в `.env` (см. `.env.example`).
- **`migrate` падает с `P1000: Authentication failed for <user>`** — пароль в volume `db-data` не совпадает с `POSTGRES_PASSWORD` из `.env` (пароль задаётся только при первом создании volume). Два варианта:
  - _Без потери данных:_ синхронизировать пароль прямо в БД:
    `docker compose --env-file .env -f docker/docker-compose.yml exec db psql -U $POSTGRES_USER -d $POSTGRES_DB -c "ALTER USER $POSTGRES_USER WITH PASSWORD '$POSTGRES_PASSWORD';"`
    (Windows PowerShell: `%POSTGRES_USER%`/`%POSTGRES_PASSWORD%`). Затем перезапустить цепочку: `docker compose --env-file .env -f docker/docker-compose.yml up -d --force-recreate migrate app`.
  - _Полный сброс (данные БД и uploads удаляются):_ `docker compose --env-file .env -f docker/docker-compose.yml down -v`, затем `up -d --build`.
- **`docker compose ps` показывает `(unhealthy)` для `app`** — проба `GET /api/health` не отвечает. Смотрите `docker compose logs app`: если приложение долго стартует (первые миграции/seed), это нормально в течение `start_period: 40s`; при повторе — проверьте логи и порт 3000. Если приложение отвечает снаружи, но healthcheck падает — у standalone-Next сервер слушает не `127.0.0.1`: Docker подставляет env `HOSTNAME` (равный IP/ID контейнера), и `server.js` берёт его как адрес бинда. В compose-файле это уже учтено (`HOSTNAME: "0.0.0.0"` у сервиса `app`); при запуске вне compose задайте `HOSTNAME` явно.
- **Смена пароля не работает** — проверьте `ADMIN_EMAIL`, `RESEND_API_KEY`, `MAIL_FROM`, `SITE_URL` и логи app. При отсутствии/невалидном email админа запрос отклоняется до отправки письма.
- **Не применяются изменения при `up --build`** — убедитесь, что Docker-кэш не выдаёт старый слой: используйте `docker compose build --no-cache` при сомнениях.
- **Загруженные изображения не видны** — убедитесь, что volume `uploads` смонтирован и приложение отдаёт `/uploads` с заголовком `Cache-Control`.
