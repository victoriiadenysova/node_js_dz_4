# REST API Boilerplate

Навчальний шаблон для створення REST API на базі Node.js, Express та Prisma ORM.

## Опис

Цей boilerplate розроблений для навчальних цілей бакалаврату українського університету. Він надає готову структуру для розробки REST API з використанням сучасних технологій та найкращих практик.

## Можливості

- ✅ Express.js 5 - сучасний фреймворк для створення веб-додатків
- ✅ Prisma ORM - типобезпечний ORM для роботи з базою даних
- ✅ SQLite база даних - проста у налаштуванні для навчання
- ✅ JWT автентифікація — access-токен (~15 хв) та refresh-токен (~7 днів), refresh зберігається в БД і дублюється в **HttpOnly cookie**
- ✅ bcrypt для хешування паролів
- ✅ Celebrate - валідація вхідних даних за допомогою Joi
- ✅ Swagger/OpenAPI - автоматична генерація документації API (кнопка **Authorize** для Bearer JWT)
- ✅ Структурована архітектура (Controllers, Routes, Validators, Middleware)
- ✅ Централізована обробка помилок
- ✅ Підтримка ES Modules
- ✅ Hot reload для розробки

## Технологічний стек

| Технологія | Версія | Опис |
|------------|--------|------|
| Node.js | - | Середовище виконання JavaScript |
| Express | 5.2.1 | Веб-фреймворк |
| Prisma | 7.2.0 | ORM для баз даних |
| Celebrate | 15.0.3 | Валідація запитів |
| Swagger UI | 5.0.1 | Інтерфейс документації API |
| Swagger JSDoc | 6.2.8 | Генерація OpenAPI специфікації |
| Dotenv | 17.2.3 | Управління змінними середовища |
| jsonwebtoken | 9.x | Підпис та перевірка JWT |
| bcrypt | 6.x | Хешування паролів |
| cookie-parser | 1.x | Читання HttpOnly cookie (`refreshToken`) |
| http-errors | 2.x | Узгоджені HTTP-помилки (401, 409 тощо) |

## Вимоги

- Node.js (рекомендована версія 18.x або вище)
- npm або yarn

## Встановлення

1. **Клонуйте репозиторій або завантажте архів проекту**

2. **Встановіть залежності:**

```bash
npm install
```

3. **Створіть файл конфігурації:**

```bash
cp .env.example .env
```

4. **Застосуйте міграції та згенеруйте Prisma Client** (див. розділ «Робота з базою даних»):

```bash
npm run prisma:migrate
npm run prisma:generate
```

5. **Запустіть проект:**

```bash
npm run dev
```

## Налаштування

Файл `.env` містить змінні середовища для конфігурації проекту (шаблон — `.env.example`):

```env
# URL бази даних для Prisma з SQLite адаптером
DATABASE_URL="file:./dev.db"

# Секрети для JWT (замініть на власні довгі випадкові рядки у production)
JWT_SECRET="your_secret_key_here"
JWT_REFRESH_SECRET="your_refresh_secret_key_here"
```

Додатково можна задати:

- `PORT` — порт сервера (за замовчуванням 3000)
- `NODE_ENV` — середовище виконання (`development`, `production`)

### Автентифікація та захист маршрутів

- Реєстрація / вхід / refresh: префікс **`/auth`** (див. Swagger `/api-docs`).
- Оголошення: **`GET /announcements`** та **`GET /announcements/:id`** — публічні; **`POST`**, **`PATCH`**, **`DELETE`** — лише з заголовком `Authorization: Bearer <accessToken>`.
- Редагування та видалення чужих оголошень повертають **403** `{ "error": "Access denied" }`.
- Refresh-токен надсилається в **тілі** відповіді та одночасно встановлюється в **HttpOnly** cookie `refreshToken`; для **`POST /auth/refresh`** він може бути лише в cookie.

## Усунення несправностей

1. **Після змін у `prisma/schema.prisma`** обов’язково виконайте міграцію та перегенерацію клієнта:
   - `npm run prisma:migrate`
   - **`npx prisma generate`** (або `npm run prisma:generate`)
   Якщо пропустити `generate`, у коді можуть бути відсутні делегати на кшталт `prisma.user`, навіть коли таблиці вже є в БД.

2. **Помилка нативного модуля SQLite** (`better_sqlite3.node`, «compiled against a different Node.js version», `NODE_MODULE_VERSION`):
   - перебудуйте нативні залежності під вашу версію Node:
   ```bash
   npm rebuild better-sqlite3 bcrypt
   ```
   або повторний `npm install` після зміни версії Node.

3. Ранні фонові запуски сервера могли завершуватися з помилкою через пункти **1** або **2**; після `prisma generate` та `npm rebuild` сервер має стартувати стабільно.

## Робота з базою даних

Проект використовує Prisma ORM з базою даних SQLite.

### Створення міграції

Після зміни файлу `prisma/schema.prisma`, створіть міграцію:

```bash
npm run prisma:migrate
```

Ця команда:

- Зчитує зміни у `schema.prisma`
- Створює нову міграцію
- Застосовує зміни до бази даних

### Генерація Prisma Client

Після створення або зміни міграцій, згенеруйте Prisma Client:

```bash
npm run prisma:generate
```

### Структура бази даних

Схема бази даних визначається у файлі `prisma/schema.prisma`. Додайте моделі відповідно до вимог вашого проекту.

### Використання Prisma Client

Prisma Client експортується з `prisma/client.js` як готовий інстанс з адаптером SQLite:

```javascript
import prisma from '../prisma/client.js'

const rows = await prisma.announcement.findMany()
```

## Доступні скрипти

| Команда | Опис |
|---------|------|
| `npm start` | Запуск серверу у виробничому режимі |
| `npm run dev` | Запуск серверу з автоматичним перезапуском при змінах |
| `npm run prisma:migrate` | Створення та застосування міграцій бази даних |
| `npm run prisma:generate` | Генерація Prisma Client |

## Структура проекту

```
├── prisma/
│   ├── schema.prisma
│   └── client.js
├── generated/prisma/         # Згенерований Prisma Client
├── src/
│   ├── controllers/          # announcements, auth
│   ├── routes/               # announcements.routes, auth.routes
│   ├── validators/
│   └── middleware/           # authenticate (JWT access)
├── app.js
├── requests.http             # Приклади HTTP-запитів
├── .env.example
└── README.md
```

### Директорії та їх призначення

#### `prisma/`

- `schema.prisma` - визначення моделі бази даних
- `client.js` - експорт Prisma Client для використання в проекті

#### `src/controllers/`

Контролери містять логіку обробки запитів та взаємодії з базою даних.

```javascript
// src/controllers/tagController.js
export const getTags = async (req, res) => {
  const tags = await prisma.tag.findMany()
  res.json(tags)
}
```

#### `src/routes/`

Маршрути визначають ендпоінти API та прив'язують їх до контролерів.

```javascript
// src/routes/tagRoutes.js
import express from 'express'
import { getTags, createTag } from '../controllers/tagController.js'

const router = express.Router()

router.get('/', getTags)
router.post('/', createTag)

export default router
```

Підключення маршрутів до Express (в `app.js`):

```javascript
import tagRoutes from './src/routes/tagRoutes.js'

app.use('/api/tags', tagRoutes)
```

#### `src/validators/`

Валідатори використовують Joi для перевірки вхідних даних.

```javascript
// src/validators/tagValidator.js
import Joi from 'celebrate/lib/joi'

export const createTagSchema = {
  body: Joi.object().keys({
    name: Joi.string().required().min(1).max(50),
  }),
}

// Використання в маршрутах
import { celebrate } from 'celebrate'
import { createTagSchema } from '../validators/tagValidator.js'

router.post('/', celebrate(createTagSchema), createTag)
```

## Документація API

Проект автоматично генерує документацію API за допомогою Swagger.

**Доступ до документації:**

- URL: <http://localhost:3000/api-docs>
- Формат: OpenAPI 3.0.0

Swagger UI надає інтерактивний інтерфейс для:

- Перегляду ендпоінтів **Announcements** та **Auth**
- Перевірки параметрів запитів
- Авторизації для захищених маршрутів: кнопка **Authorize**, схема **bearerAuth** (вставте access JWT без префікса `Bearer ` — Swagger додає його сам)
- Відправки тестових запитів з браузера (для cookie refresh у браузері зверніться до того ж origin або використовуйте поле `refreshToken` у тілі `/auth/refresh`)

### Додавання документації до ендпоінтів

Додайте коментарі JSDoc до вашого коду для автоматичної генерації документації:

```javascript
/**
 * @swagger
 * /tags:
 *   get:
 *     summary: Отримати список тегів
 *     responses:
 *       200:
 *         description: Список тегів
 */
router.get('/', getTags)
```

## Обробка помилок

Boilerplate включає централізовану систему обробки помилок.

### Типи помилок

1. **JSON parsing errors** (код 400) - Неправильний формат JSON у тілі запиту
2. **Prisma P2025** (код 404) - Ресурс не знайдено
3. **Prisma P2002** (код 409) - Порушення унікального обмеження
4. **Prisma P2003** (код 400) - Порушення зовнішнього ключа
5. **Validation errors** (код 400) - Помилки валідації від Celebrate
6. **General errors** (код 500) - Внутрішня помилка сервера

### Формат відповіді з помилкою

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "validation": {
    "body": {
      "source": "body",
      "keys": ["name"],
      "message": "\"name\" must be a string"
    }
  }
}
```

## Приклади використання

### Створення нового контролера

1. Створіть файл `src/controllers/tagController.js`:

```javascript
import { PrismaClient } from '../../prisma/client.js'
const prisma = new PrismaClient()

export const getAllTags = async (req, res) => {
  try {
    const tags = await prisma.tag.findMany()
    res.json(tags)
  } catch (error) {
    res.status(500).json({ error: 'Помилка отримання тегів' })
  }
}

export const getTagById = async (req, res) => {
  try {
    const { id } = req.params
    const tag = await prisma.tag.findUnique({
      where: { id: parseInt(id) }
    })
    
    if (!tag) {
      return res.status(404).json({ error: 'Тег не знайдено' })
    }
    
    res.json(tag)
  } catch (error) {
    res.status(500).json({ error: 'Помилка отримання тега' })
  }
}
```

1. Створіть файл `src/validators/tagValidator.js`:

```javascript
import Joi from 'celebrate/lib/joi'

export const getTagByIdSchema = {
  params: Joi.object().keys({
    id: Joi.number().integer().required(),
  }),
}
```

1. Створіть файл `src/routes/tagRoutes.js`:

```javascript
import express from 'express'
import { celebrate } from 'celebrate'
import { getAllTags, getTagById } from '../controllers/tagController.js'
import { getTagByIdSchema } from '../validators/tagValidator.js'

const router = express.Router()

router.get('/', getAllTags)
router.get('/:id', celebrate(getTagByIdSchema), getTagById)

export default router
```

1. Підключіть маршрути в `app.js`:

```javascript
import tagRoutes from './src/routes/tagRoutes.js'

app.use('/api/tags', tagRoutes)
```

1. Додайте модель в `prisma/schema.prisma`:

```prisma
model Tag {
  id        Int      @id @default(autoincrement())
  name      String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

1. Створіть та застосуйте міграцію:

```bash
npm run prisma:migrate
npm run prisma:generate
```

### Відправка запиту

Приклад запиту за допомогою curl:

```bash
# Отримати всі теги
curl http://localhost:3000/api/tags

# Отримати тег за ID
curl http://localhost:3000/api/tags/1
```

## Корисні поради

1. **Використовуйте `npm run dev`** під час розробки для автоматичного перезапуску сервера
2. **Перевіряйте документацию** на `/api-docs` для тестування API без написання коду
3. **Створюйте валідатори** для всіх вхідних даних для забезпечення безпеки
4. **Дотримуйтесь структури проекту** для підтримки чистого коду
5. **Коментуйте зміни** у `schema.prisma` перед створенням міграції

## Ресурси для навчання

- [Документація Express.js](https://expressjs.com/)
- [Документація Prisma](https://www.prisma.io/docs)
- [Документація Joi (валідація)](https://joi.dev/api/)
- [Документація OpenAPI/Swagger](https://swagger.io/specification/)

## Ліцензія

ISC

## Контакти

Для питань та підтримки звертайтеся до викладача та ментора курсу.
