import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import swaggerUi from "swagger-ui-express";
import swaggerJsdoc from "swagger-jsdoc";
import { errors as celebrateErrors } from "celebrate";
import createHttpError from "http-errors";
import announcementsRouter from "./src/routes/announcements.routes.js";
import authRouter from "./src/routes/auth.routes.js";

const app = express();

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Announcements REST API",
      version: "1.0.0",
      description:
        "RESTful API для дошки оголошень з JWT (access + refresh), HttpOnly cookie для refresh-токена та перевіркою власника оголошень.",
    },
    servers: [
      {
        url: "http://localhost:3000",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description:
            'Access token (термін ~15 хв). Заголовок: Authorization: Bearer та JWT.',
        },
      },
      schemas: {
        MessageError: {
          type: "object",
          properties: {
            message: {
              type: "string",
              example: "Invalid or expired token",
            },
          },
        },
        ForbiddenError: {
          type: "object",
          properties: {
            error: {
              type: "string",
              example: "Access denied",
            },
          },
        },
      },
    },
  },
  apis: ["./src/routes/*.js"],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

app.use(express.json());
app.use(cookieParser());

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Маршрути
app.use("/auth", authRouter);
app.use("/announcements", announcementsRouter);

// 404 Not Found handler - must be after all routes
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Celebrate validation errors handler — має бути після маршрутів
app.use(celebrateErrors());

// HTTP errors (http-errors / createHttpError)
app.use((err, req, res, next) => {
  const status = err.statusCode ?? err.status;
  if (status && createHttpError.isHttpError(err)) {
    return res.status(status).json({ message: err.message });
  }
  next(err);
});

// General error handling middleware
app.use((err, req, res, next) => {
  console.error(err);

  // JSON parsing errors (invalid JSON format)
  if (err.type === "entity.parse.failed" && err.status === 400) {
    return res.status(400).json({
      statusCode: 400,
      error: "Bad Request",
      message: "Invalid JSON",
      validation: {
        body: {
          source: "body",
          keys: [],
          message: "Invalid JSON format in request body",
        },
      },
    });
  }

  if (err.code === "P2025") {
    return res.status(404).json({ error: "Resource not found" });
  }

  if (err.code === "P2002") {
    return res.status(409).json({ error: "Unique constraint violation" });
  }

  if (err.code === "P2003") {
    return res.status(400).json({ error: "Foreign key constraint failed" });
  }

  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`API docs: http://localhost:${PORT}/api-docs`);
});
