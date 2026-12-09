# DEPLOY — памятка по деплою

Краткая операционная шпаргалка: первый деплой, повторный деплой, когда нужны
миграции, что проверять и как откатиться. Подробный справочник — в
[`deploy-plan.md`](./deploy-plan.md).

> **Публичный документ.** Реальные IP, email, ключи, пароли и секреты сюда не
> коммитятся. В примерах используются плейсхолдеры: `<IP_VPS>`, `<user>`,
> `<EMAIL>`, `<domain>`, `<STAMP>`.

---

## 1. Архитектура

```
Интернет ──▶ nginx :80/:443 (хост VPS, systemd)
                     │  TLS Let's Encrypt, brotli, HTTP/2, proxy_cache
                     ▼
              127.0.0.1:3000  ──▶  app (Next.js standalone, Docker)
                                     │
                                     └──▶  db (PostgreSQL 16, Docker)
```

| Слой                              | Где      | Как запускается                          |
| --------------------------------- | -------- | ---------------------------------------- |
| `db` (PostgreSQL 16)              | Docker   | compose-сервис, наружу порт не проброшен |
| `migrate` (Prisma migrate + seed) | Docker   | one-shot, `restart: "no"`                |
| `app` (Next.js standalone)        | Docker   | `127.0.0.1:3000`, наружу не торчит       |
| nginx + certbot                   | Хост VPS | systemd, проксирует на `127.0.0.1:3000`  |

Важно:

- nginx **не** входит в `docker-compose.yml` — ставится и настраивается на хосте.
- Имя compose-проекта берётся из каталога `docker` → образы называются
  `docker-app` и `docker-migrate`. Переименование каталога сломает `docker load`.

---

## 2. Требования

| Требование                         | Проверка                                   |
| ---------------------------------- | ------------------------------------------ |
| Ubuntu/Debian + systemd            | `systemctl --version`                      |
| Docker Engine + Compose plugin v2  | `docker version && docker compose version` |
| nginx + certbot + brotli-модули    | `nginx -V 2>&1 \| grep -o brotli`          |
| A-записи apex и `www` → IP VPS     | `nslookup <domain>`                        |
| Порты 80 и 443 открыты             | `ufw status` / панель провайдера           |
| `~/portfolio` + `.env` (chmod 600) | `ls -l ~/portfolio/.env`                   |
| Каталог кэша nginx                 | `ls -ld /var/cache/nginx/portfolio`        |

Пакеты nginx с brotli (иначе `nginx -t` упадёт на `brotli`):

```bash
sudo apt update
sudo apt install -y nginx certbot \
  libnginx-mod-http-brotli-filter libnginx-mod-http-brotli-static
```

---

## 3. Переменные окружения

Реальный `.env` живёт только на сервере (`chmod 600`) и **никогда** не коммитится
и не кладётся в архивы. В git — только `.env.example` с плейсхолдерами.

| Переменная                                            | Назначение                | Комментарий                                                        |
| ----------------------------------------------------- | ------------------------- | ------------------------------------------------------------------ |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | доступ к БД               | пароль применяется только при **первом** создании volume `db-data` |
| `DATABASE_URL`                                        | строка подключения Prisma | в compose собирается автоматически из `POSTGRES_*`                 |
| `AUTH_ADMIN_LOGIN` / `AUTH_ADMIN_PASSWORD`            | админ при seed            | пароль ≥ 8, не плейсхолдер, не `admin123`                          |
| `ADMIN_EMAIL`                                         | email админа              | обязателен, валидный адрес                                         |
| `AUTH_SECRET`                                         | секрет JWT                | `openssl rand -hex 64`                                             |
| `SITE_URL`                                            | публичный URL             | **build-time** для app (canonical/OG/robots/sitemap)               |
| `RESEND_API_KEY` / `MAIL_FROM`                        | письма смены пароля       | runtime для app                                                    |
| `NEXT_PUBLIC_METRIKA_ID`                              | ID Метрики                | **build-time**, грузится только после согласия                     |

> **Build-time значит пересборку.** `SITE_URL` и `NEXT_PUBLIC_METRIKA_ID`
> вшиваются в образ `app` на этапе `next build`. Меняете их — меняется `.env`,
> но нужен rebuild образа (см. §5).

> **Смена `POSTGRES_PASSWORD` после первого запуска** не меняет пароль в уже
> созданном volume → `migrate` упадёт с `P1000`. Синхронизируйте пароль в БД
> (`ALTER USER … WITH PASSWORD …`) либо пересоздайте volume (потеря данных).

---

## 4. Первый деплой

Доставка — «готовые образы + конфиги»: сборка только локально, на VPS — `load` +
`--no-build`.

### 4.1. Локально

```bash
# 1) Собрать оба образа (app + migrate)
docker compose --env-file .env -f docker/docker-compose.yml build

# 2) Сохранить образы с меткой времени
STAMP=$(date +%Y%m%d-%H%M%S)
docker save -o "portfolio-images-$STAMP.tar" docker-app:latest docker-migrate:latest

# 3) Упаковать конфиги (реальный .env НЕ включать)
tar -czf "portfolio-configs-$STAMP.tar.gz" \
  docker/docker-compose.yml \
  docker/Dockerfile \
  docker/nginx/portfolio.conf \
  .env.example

# 4) Сверить теги, которые поедут в архив
docker compose --env-file .env -f docker/docker-compose.yml config --images
```

PowerShell:

```powershell
$STAMP = Get-Date -Format 'yyyyMMdd-HHmmss'
docker save -o "portfolio-images-$STAMP.tar" docker-app:latest docker-migrate:latest
```

### 4.2. Передача на сервер

```bash
ssh <user>@<IP_VPS> "mkdir -p ~/portfolio/backups"
scp "portfolio-images-$STAMP.tar"   <user>@<IP_VPS>:~/portfolio/backups/
scp "portfolio-configs-$STAMP.tar.gz" <user>@<IP_VPS>:~/
```

### 4.3. Сервер: конфиги и `.env`

```bash
ssh <user>@<IP_VPS>
mkdir -p ~/portfolio
tar -xzf ~/portfolio-configs-<STAMP>.tar.gz -C ~/portfolio
cd ~/portfolio
cp .env.example .env
nano .env                # заполнить все значений из §3
chmod 600 .env
```

### 4.4. Сервер: образы и запуск стека

```bash
cd ~/portfolio
TAR=$(ls -t ~/portfolio/backups/portfolio-images-*.tar | head -n1)
docker load -i "$TAR"
docker compose --env-file .env -f docker/docker-compose.yml config --images   # теги совпали?
docker compose --env-file .env -f docker/docker-compose.yml up -d --no-build
docker compose --env-file .env -f docker/docker-compose.yml ps               # db и app — Up (healthy)
docker compose --env-file .env -f docker/docker-compose.yml logs migrate      # "Seed completed..."
```

`--no-build` — страховка: если образ не найден, compose упадёт, а не начнёт
собирать на сервере.

### 4.5. Сервер: nginx + сертификат

Каталог кэша обязателен до `nginx -t`:

```bash
sudo mkdir -p /var/cache/nginx/portfolio
sudo chown www-data:www-data /var/cache/nginx/portfolio
```

Установка конфига (сначала только `:80`, блоки `:443` временно закомментированы —
nginx не стартует без ssl-файлов):

```bash
mkdir -p /var/www/certbot && sudo chown www-data: /var/www/certbot
sudo cp ~/portfolio/docker/nginx/portfolio.conf /etc/nginx/sites-available/portfolio.conf
sudo ln -sf /etc/nginx/sites-available/portfolio.conf /etc/nginx/sites-enabled/portfolio.conf
sudo rm -f /etc/nginx/sites-enabled/default
# временно закомментировать оба server-блока :443
sudo nginx -t && sudo systemctl reload nginx
```

Выпуск сертификата на apex + www (ACME через webroot на `:80`):

```bash
sudo certbot certonly --webroot -w /var/www/certbot \
  -d <domain> -d www.<domain> \
  --agree-tos -m <EMAIL> --non-interactive
```

Вернуть блоки `:443`, перезагрузить, включить автопродление:

```bash
sudo nginx -t && sudo systemctl reload nginx
sudo systemctl enable --now certbot.timer
sudo certbot renew --dry-run
```

`www` обслуживается только редиректом `301` на apex — и по HTTP, и по HTTPS.
Отдельный `server`-блок `:443` для `www` обязателен, иначе будет ошибка
несовпадения имени вместо редиректа.

---

## 5. Повторный деплой — что менялось → что делать

Сначала определите тип изменений, затем выполните только нужную ветку.

| Что менялось                                         | Rebuild app | Rebuild migrate | migrate-сервис | Действие на VPS                       |
| ---------------------------------------------------- | ----------- | --------------- | -------------- | ------------------------------------- |
| `src/`, компоненты, стили, тексты                    | да          | нет             | нет            | `load` + `up -d --no-build app`       |
| `next.config.ts`, `layout.tsx`, шрифты               | да          | нет             | нет            | `load` + `up -d --no-build app`       |
| `docker/nginx/portfolio.conf`                        | нет         | нет             | нет            | `cp` + `nginx -t` + `reload`          |
| `.env` (runtime-переменные)                          | нет         | нет             | да             | `--force-recreate migrate`, затем app |
| `SITE_URL` / `NEXT_PUBLIC_METRIKA_ID`                | да          | нет             | нет            | rebuild app + `load` + recreate app   |
| `prisma/schema.prisma` / новая `prisma/migrations/*` | да          | да              | **да**         | `migrate` → дождаться Exit 0 → app    |
| `prisma/seed.ts`                                     | нет         | да              | **да**         | recreate migrate → дождаться → app    |
| зависимости / `Dockerfile`                           | да          | да              | да             | как при миграции                      |

### 5.1. Только приложение

```bash
# локально
docker compose --env-file .env -f docker/docker-compose.yml build app
STAMP=$(date +%Y%m%d-%H%M%S)
docker save -o "portfolio-images-$STAMP.tar" docker-app:latest
scp "portfolio-images-$STAMP.tar" <user>@<IP_VPS>:~/portfolio/backups/

# сервер
cd ~/portfolio
docker load -i ~/portfolio/backups/portfolio-images-<STAMP>.tar
docker compose --env-file .env -f docker/docker-compose.yml up -d --no-build app
docker compose --env-file .env -f docker/docker-compose.yml logs -f app
```

### 5.2. Только nginx-конфиг

```bash
scp docker/nginx/portfolio.conf <user>@<IP_VPS>:~/portfolio/docker/nginx/portfolio.conf
# сервер
sudo cp ~/portfolio/docker/nginx/portfolio.conf /etc/nginx/sites-available/portfolio.conf
sudo nginx -t && sudo systemctl reload nginx
```

### 5.3. Изменился `.env`

Docker фиксирует env на момент создания контейнера — просто `up -d` может
переиспользовать старые значения. Обязательно `--force-recreate`:

```bash
cd ~/portfolio
docker compose --env-file .env -f docker/docker-compose.yml up -d --no-build --force-recreate migrate
docker compose --env-file .env -f docker/docker-compose.yml logs migrate     # дождаться "Seed completed..."
docker compose --env-file .env -f docker/docker-compose.yml up -d --no-build --force-recreate app
```

### 5.4. Есть миграция БД

```bash
# локально: нужны оба образа
docker compose --env-file .env -f docker/docker-compose.yml build app migrate
STAMP=$(date +%Y%m%d-%H%M%S)
docker save -o "portfolio-images-$STAMP.tar" docker-app:latest docker-migrate:latest
scp "portfolio-images-$STAMP.tar" <user>@<IP_VPS>:~/portfolio/backups/

# сервер
cd ~/portfolio
docker load -i ~/portfolio/backups/portfolio-images-<STAMP>.tar
# сначала миграции, ждём успешного завершения
docker compose --env-file .env -f docker/docker-compose.yml up -d --no-build --force-recreate migrate
docker compose --env-file .env -f docker/docker-compose.yml logs migrate     # "Migration applied", "Seed completed", Exit 0
# только потом приложение
docker compose --env-file .env -f docker/docker-compose.yml up -d --no-build --force-recreate app
docker compose --env-file .env -f docker/docker-compose.yml ps
```

---

## 6. Миграции БД — когда нужны, когда нет

`migrate`-сервис выполняет `prisma migrate deploy && npx tsx prisma/seed.ts`.
У `app` зависимость `depends_on: migrate: service_completed_successfully`, но она
срабатывает **только при создании** контейнера app. Если вы пересоздаёте только
`app`, миграции **не** перезапускаются.

**Миграция нужна:**

- изменён `prisma/schema.prisma`;
- добавлен/изменён каталог в `prisma/migrations/`;
- изменён `prisma/seed.ts`;
- обновлены Prisma/зависимости или stage `prisma`/`migrator` в `Dockerfile`.

**Миграция не нужна:**

- правки UI, компонентов, стилей, текстов, `next.config.ts`;
- изменения в `docker/nginx/portfolio.conf`, документации;
- контент, отредактированный через админку (это данные, а не схема).

Текущее состояние: **10 миграций** в `prisma/migrations/` (`init` + 9
последующих, включая `photo_project_cascade` и `admin_password_change`).

> Seed идемпотентен. Существующий пароль админа он не перезаписывает, кроме
> апгрейда слабого bcrypt-хеша (cost < 12).

---

## 7. nginx: особенности конфига, которые нельзя потерять

- **Кэш HTML.** `proxy_cache` работает только при `proxy_buffering on;` в
  cache-location. Глобально буферизация выключена ради стриминга SSR, но в
  `location ~ ^/(?:privacy|personal-data|cookies)?$` она включена — иначе
  `X-Cache-Status` всегда `MISS`.
- **HTTP/2:** `http2 on;` (nginx ≥ 1.25.1). Старый `listen ... http2`
  устарел и пишет warning.
- **TLS:** `ssl_protocols TLSv1.2 TLSv1.3;`, ALPN согласует `h2`.
- **brotli:** `brotli on;` + `brotli_types`. `text/html` в `gzip_types` /
  `brotli_types` **не дублировать** (nginx сжимает его по умолчанию).
- **OCSP stapling не включать:** современные сертификаты Let's Encrypt не
  содержат OCSP-URL → `ssl_stapling` даёт только warning.
- **`X-Forwarded-For $remote_addr`** — именно перезапись, не
  `$proxy_add_x_forwarded_for`, иначе клиент подставит свой IP и обойдёт
  rate-limit логина.
- **`client_max_body_size 8m`** — дефолт 1m обрезал бы загрузку фото (в
  приложении лимит 5 МБ).
- **Security-заголовки не дублировать в nginx** — их отдаёт `next.config.ts`;
  `add_header` добавляет, а не заменяет.
- **Cache-Control** задаётся приложением (`src/proxy.ts`):
  публичные страницы — `public, max-age=300, stale-while-revalidate=600`;
  API и админка — `no-store`.
- **Access-логи отключены** (`access_log off`) — не храним IP посетителей;
  для диагностики есть `error_log`.

---

## 8. Проверки после деплоя

```bash
# Стек
docker compose --env-file .env -f docker/docker-compose.yml ps            # db и app Up (healthy)
curl -s -o /dev/null -w '%{http_code}\n' https://<domain>/api/health      # 200

# Редиректы и TLS
curl -I http://<domain>              # 301 -> https
curl -I https://www.<domain>         # 301 -> https://<domain>
openssl s_client -connect <domain>:443 -tls1_3 -alpn h2 </dev/null 2>/dev/null | grep -E 'Protocol|ALPN'

# Сжатие и кэш
curl -sI -H 'Accept-Encoding: br' https://<domain> | grep -i content-encoding   # br
curl -sI https://<domain>/ | grep -i -E 'cache-control|x-cache-status'          # MISS, затем HIT
curl -sI https://<domain>/api/health | grep -i cache-control                    # no-store
curl -sI https://<domain>/admin/login | grep -i cache-control                   # no-store

# nginx
sudo nginx -t
sudo systemctl status nginx
```

Плюс вручную: вход в `/admin`, загрузка/удаление фото, смена пароля по email
(если менялись `RESEND_*`/`SITE_URL`).

---

## 9. Откат

Данные (БД и uploads) лежат в volumes `db-data` и `uploads` и откатом образов
не затрагиваются.

```bash
# Предыдущий образ app
cd ~/portfolio
TAR_OLD=$(ls -t ~/portfolio/backups/portfolio-images-*.tar | sed -n '2p')
docker load -i "$TAR_OLD"
docker compose --env-file .env -f docker/docker-compose.yml up -d --no-build --force-recreate app

# nginx: вернуть бэкап конфига
sudo cp /root/portfolio.conf.bak /etc/nginx/sites-available/portfolio.conf
sudo nginx -t && sudo systemctl reload nginx
```

> Перед правками nginx полезно сохранить бэкап:
> `sudo cp /etc/nginx/sites-available/portfolio.conf /root/portfolio.conf.bak`.

---

## 10. Траблшутинг

| Симптом                                 | Причина / решение                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `migrate` → `P1000`                     | пароль в volume `db-data` ≠ `POSTGRES_PASSWORD`; синхронизировать `ALTER USER …` или пересоздать volume |
| `app` → `(unhealthy)`                   | смотреть `logs app`; первый старт до 40s — норма; иначе проверьте порт 3000 и `HOSTNAME=0.0.0.0`        |
| `unknown directive "brotli"`            | не установлены `libnginx-mod-http-brotli-*`                                                             |
| `X-Cache-Status` всегда `MISS`          | нет `proxy_buffering on;` в cache-location или нет прав на `/var/cache/nginx/portfolio`                 |
| Изменения кода не применились           | не пересобрали образ / `load`; при сомнении `build --no-cache`                                          |
| `.env` не подхватился                   | контейнер создан со старым env → `--force-recreate`                                                     |
| Сид падает на пароле                    | `AUTH_ADMIN_PASSWORD` пуст/короткий/плейсхолдер/`admin123`                                              |
| Логин `401` сразу после первого запуска | админ не создан: проверить `logs migrate` и что env дошли до `migrate`                                  |

---

## 11. Правила и бэкапы

- **На VPS никогда не `up --build`.** Сборка возьмёт исходники из `~/portfolio`
  и затрёт локально собранный образ. Только `docker load` + `--no-build`.
- **`.env` не покидает сервер.** Не коммитить, не класть в архивы, `chmod 600`.
- **Регулярные бэкапы:** `pg_dump` базы и архивирование volume `uploads`;
  проверять восстановление на копии (retention 7–14 дней).
- **Безопасность VPS:** UFW только `22/80/443`, SSH по ключам, fail2ban,
  `unattended-upgrades`.
- **Принудительный сброс кэша nginx** после правок контента:
  `sudo find /var/cache/nginx/portfolio -type f -delete`.
