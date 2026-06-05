import { Router } from "express";
import {
  register,
  login,
  refresh,
  logout,
  me,
} from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  registerValidator,
  loginValidator,
  refreshValidator,
} from "../validators/auth.validator.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Auth
 *     description: Реєстрація, вхід, оновлення та інвалідація JWT (access + refresh)
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     AuthRegisterBody:
 *       type: object
 *       required: [username, password, name]
 *       properties:
 *         username:
 *           type: string
 *           minLength: 3
 *           maxLength: 30
 *           example: ivan_petrenko
 *         password:
 *           type: string
 *           minLength: 6
 *           example: secret12
 *         name:
 *           type: string
 *           minLength: 2
 *           example: Іван
 *     AuthLoginBody:
 *       type: object
 *       required: [username, password]
 *       properties:
 *         username:
 *           type: string
 *           example: ivan_petrenko
 *         password:
 *           type: string
 *           example: secret12
 *     AuthRefreshBody:
 *       type: object
 *       properties:
 *         refreshToken:
 *           type: string
 *           description: Необовʼязково, якщо refresh уже в HttpOnly cookie refreshToken
 *     UserSummary:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         username:
 *           type: string
 *           example: ivan_petrenko
 *         name:
 *           type: string
 *           example: Іван
 *     AuthTokensWithUser:
 *       type: object
 *       properties:
 *         user:
 *           $ref: '#/components/schemas/UserSummary'
 *         accessToken:
 *           type: string
 *         refreshToken:
 *           type: string
 *     AuthTokenPair:
 *       type: object
 *       properties:
 *         accessToken:
 *           type: string
 *         refreshToken:
 *           type: string
 *     AuthMeResponse:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         username:
 *           type: string
 *         name:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *     LogoutSuccess:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *           example: Logged out successfully
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Реєстрація користувача
 *     tags: [Auth]
 *     description: Хешує пароль (bcrypt), створює запис refresh у БД, встановлює HttpOnly cookie refreshToken та повертає пару токенів у тілі.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthRegisterBody'
 *     responses:
 *       201:
 *         description: Користувача створено
 *         headers:
 *           Set-Cookie:
 *             description: HttpOnly cookie з refresh-токеном (імʼя refreshToken)
 *             schema:
 *               type: string
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthTokensWithUser'
 *       400:
 *         description: Помилка валідації (Celebrate/Joi)
 *       409:
 *         description: Username вже зайнятий
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageError'
 *             example:
 *               message: User with this username already exists
 */
router.post("/register", registerValidator, register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Вхід
 *     tags: [Auth]
 *     description: Перевіряє облікові дані, замінює refresh у БД, оновлює HttpOnly cookie та повертає нову пару токенів.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthLoginBody'
 *     responses:
 *       200:
 *         description: Успішний вхід
 *         headers:
 *           Set-Cookie:
 *             description: HttpOnly cookie refreshToken
 *             schema:
 *               type: string
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthTokensWithUser'
 *       400:
 *         description: Помилка валідації
 *       401:
 *         description: Невірний логін або пароль
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageError'
 *             example:
 *               message: Invalid credentials
 */
router.post("/login", loginValidator, login);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Оновлення access (і refresh) за refresh-токеном
 *     tags: [Auth]
 *     description: Спочатку використовується cookie refreshToken; якщо немає — поле refreshToken у тілі. Ротація refresh у БД; нова cookie та тіло відповіді.
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthRefreshBody'
 *     responses:
 *       200:
 *         description: Нова пара токенів
 *         headers:
 *           Set-Cookie:
 *             description: Оновлений HttpOnly cookie refreshToken
 *             schema:
 *               type: string
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthTokenPair'
 *       400:
 *         description: Помилка валідації
 *       401:
 *         description: Недійсний, прострочений або відкликаний refresh
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageError'
 */
router.post("/refresh", refreshValidator, refresh);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Вихід (інвалідація refresh)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     description: Видаляє refresh з БД для поточного користувача та очищає cookie (успіх 200 навіть якщо запису вже не було).
 *     responses:
 *       200:
 *         description: Успішний вихід
 *         headers:
 *           Set-Cookie:
 *             description: Очищення cookie refreshToken
 *             schema:
 *               type: string
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LogoutSuccess'
 *       401:
 *         description: Недійсний або прострочений access token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageError'
 */
router.post("/logout", authenticate, logout);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Профіль поточного користувача
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Дані користувача
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthMeResponse'
 *       401:
 *         description: Не автентифіковано
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageError'
 */
router.get("/me", authenticate, me);

export default router;
