interface SeedUser {
  email: string;
  firstName: string;
  lastName: string;
}

interface SeedPost {
  type: string;
  title?: string;
  url?: string;
  announcement?: string;
  text?: string;
  description?: string;
  tags: string[];
}

const API_URL = process.env['SEED_API_URL'];
const PASSWORD = process.env['SEED_PASSWORD'];
const AUTHORS: SeedUser[] = [
  {
    email: process.env['SEED_AUTHOR_EMAIL'] ?? '',
    firstName: 'Анна',
    lastName: 'Соколова',
  },
  {
    email: process.env['SEED_READER_EMAIL'] ?? '',
    firstName: 'Иван',
    lastName: 'Петров',
  },
];
const POSTS: SeedPost[] = [
  {
    type: 'text',
    title: 'Первый учебный пост о NestJS',
    announcement:
      'Знакомимся с устройством приложения и разделением задач между его микросервисами.',
    text: 'Учимся создавать REST API на NestJS, сохранять публикации в PostgreSQL и передавать события через RabbitMQ. Каждый микросервис отвечает за свою часть приложения и получает настройки через переменные окружения.',
    tags: ['nestjs', 'prisma'],
  },
  {
    type: 'link',
    url: 'https://www.postgresql.org/docs/14/',
    description: 'Документация PostgreSQL 14.',
    tags: ['postgresql'],
  },
  {
    type: 'text',
    title: 'Практическая работа с Prisma и PostgreSQL',
    announcement:
      'Разбираемся, как описывать модели приложения и сохранять связанные данные в реляционной базе.',
    text: 'Описываем модели и выполняем запросы через Prisma Client. При изменении публикации событие сохраняется в одной транзакции с данными, а затем отправляется в RabbitMQ и обрабатывается сервисом уведомлений.',
    tags: ['prisma', 'postgresql'],
  },
];

async function request<T>(
  resource: string,
  method = 'GET',
  body?: unknown,
  token?: string,
): Promise<T> {
  const response = await fetch(`${API_URL}${resource}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(
      `${method} ${resource}: ${response.status} ${await response.text()}`,
    );
  }
  return response.json() as Promise<T>;
}

async function prepareAuthor(author: SeedUser) {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...author, password: PASSWORD }),
  });
  if (!response.ok && response.status !== 409) {
    throw new Error(`Не удалось создать автора: ${await response.text()}`);
  }
  const tokens = await request<{ accessToken: string }>('/auth/login', 'POST', {
    email: author.email,
    password: PASSWORD,
  });
  const profile = await request<{ id: string }>(
    '/users/me',
    'GET',
    undefined,
    tokens.accessToken,
  );
  const posts: SeedPost[] = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages) {
    const result = await request<{ items: SeedPost[]; totalPages: number }>(
      `/posts?authorId=${profile.id}&page=${page}`,
    );
    posts.push(...result.items);
    totalPages = result.totalPages;
    page++;
  }
  return { token: tokens.accessToken, posts };
}

async function fillDatabase() {
  if (!API_URL || !PASSWORD || AUTHORS.some((author) => !author.email)) {
    throw new Error(
      'Задайте SEED_API_URL, SEED_PASSWORD, SEED_AUTHOR_EMAIL и SEED_READER_EMAIL в apps/blog/.env',
    );
  }
  const authors = await Promise.all(AUTHORS.map(prepareAuthor));
  for (const [index, post] of POSTS.entries()) {
    const author = authors[index % authors.length];
    if (
      !author.posts.some((existing) =>
        post.title ? existing.title === post.title : existing.url === post.url,
      )
    ) {
      await request('/posts', 'POST', post, author.token);
    }
  }
  console.log(
    'Демонстрационные авторы и публикации готовы; события создаются через API.',
  );
}

fillDatabase().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Не удалось заполнить базу',
  );
  process.exitCode = 1;
});
