import jwt from "jsonwebtoken";
import createHttpError from "http-errors";

export function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return next(createHttpError(401, "Invalid or expired token"));
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(createHttpError(401, "Invalid or expired token"));
    }
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const userId = payload.userId;
    if (typeof userId !== "number") {
      return next(createHttpError(401, "Invalid or expired token"));
    }
    req.user = { id: userId };
    next();
  } catch {
    next(createHttpError(401, "Invalid or expired token"));
  }
}
