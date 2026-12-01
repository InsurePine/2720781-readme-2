Нужны Node.js LTS, npm и Docker Compose v2. Все команды выполняются из корня проекта в Bash.

Установить зависимости и создать настройки:

```bash
npm ci --include=dev
for service in user blog comment notify api-gateway; do
  cp --update=none "apps/$service/.env.example" "apps/$service/.env"
done
```

Шаблоны подходят для локального запуска. JWT_SECRET должен совпадать у всех пяти приложений. JWT_REFRESH_SECRET в User должен отличаться от него. Порты и реквизиты задаются в соответствующих .env.

Запустить базы, RabbitMQ и SMTP, затем применить миграцию:

```bash
for service in notify user blog comment; do
  docker compose --project-directory "apps/$service" up -d --wait
done
npx nx run blog:db-deploy
```

Если уже применялась прежняя история миграций, вместо db-deploy выполнить `npx nx run blog:db-reset`. Эта команда удаляет структуру и данные и применяет текущую init заново.

Запустить все приложения и дождаться сообщений об их запуске:

```bash
npx nx run-many -t serve --parallel=5 --inspect=false
```

Во втором терминале создать демонстрационных пользователей и публикации:

```bash
npx nx run blog:db-fill
```

Адреса по умолчанию: Gateway — http://localhost:3004/api, Swagger — http://localhost:3004/api/docs. Swagger отдельных сервисов доступен по /api/docs на портах 3000 (User), 3001 (Blog), 3002 (Comment), 3003 (Notify).

Для входа использовать SEED_AUTHOR_EMAIL или SEED_READER_EMAIL и SEED_PASSWORD из apps/blog/.env. В Swagger выполнить /auth/login и вставить accessToken в Authorize. Рассылка запускается через POST /api/notifications/send в Gateway с этим токеном.

Письма: http://localhost:8080. RabbitMQ: http://localhost:15672. PgAdmin: http://localhost:8082; сервер PostgreSQL внутри PgAdmin — postgres:5432. Реквизиты интерфейсов и базы находятся в .env соответствующих сервисов.

Для остановки приложений Ctrl+C в терминале, затем остановить контейнеры:

```bash
for service in user blog comment notify; do
  docker compose --project-directory "apps/$service" down
done
```
