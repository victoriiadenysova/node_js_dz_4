import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import createHttpError from "http-errors";
import prisma from "../../prisma/client.js";

const REFRESH_COOKIE_NAME = "refreshToken";
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function refreshCookieSetOptions() {
  return {
    httpOnly: true,
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    path: "/",
    sameSite: "lax",
  };
}

function refreshCookieClearOptions() {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
  };
}

function signAccessToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "15m" });
}

function signRefreshToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, { expiresIn: "7d" });
}

function userPublicFields(user) {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
  };
}

export const register = async (req, res, next) => {
  try {
    const { username, password, name } = req.body;
    const existing = await prisma.user.findUnique({
      where: { username },
    });
    if (existing) {
      throw createHttpError(409, "User with this username already exists");
    }
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          username,
          password: hashedPassword,
          name,
        },
      });
      const rt = signRefreshToken(created.id);
      await tx.refreshToken.create({
        data: { token: rt, userId: created.id },
      });
      return { ...created, _refresh: rt };
    });

    const accessToken = signAccessToken(user.id);
    const refreshToken = user._refresh;
    const { _refresh, password: _pw, ...rest } = user;

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieSetOptions());
    res.status(201).json({
      user: userPublicFields(rest),
      accessToken,
      refreshToken,
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const user = await prisma.user.findUnique({ where: { username } });
    const valid =
      user && (await bcrypt.compare(password, user.password));
    if (!valid) {
      throw createHttpError(401, "Invalid credentials");
    }

    const refreshToken = signRefreshToken(user.id);
    const accessToken = signAccessToken(user.id);

    await prisma.$transaction(async (tx) => {
      await tx.refreshToken.deleteMany({ where: { userId: user.id } });
      await tx.refreshToken.create({
        data: { token: refreshToken, userId: user.id },
      });
    });

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieSetOptions());
    res.json({
      user: userPublicFields(user),
      accessToken,
      refreshToken,
    });
  } catch (err) {
    next(err);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const rawToken =
      req.cookies?.[REFRESH_COOKIE_NAME] ?? req.body?.refreshToken;
    if (!rawToken || typeof rawToken !== "string") {
      throw createHttpError(401, "Unauthorized");
    }

    let payload;
    try {
      payload = jwt.verify(rawToken, process.env.JWT_REFRESH_SECRET);
    } catch {
      throw createHttpError(401, "Unauthorized");
    }

    const stored = await prisma.refreshToken.findUnique({
      where: { token: rawToken },
    });
    if (!stored || stored.userId !== payload.userId) {
      throw createHttpError(401, "Unauthorized");
    }

    const userId = stored.userId;
    const newRefreshToken = signRefreshToken(userId);
    const accessToken = signAccessToken(userId);

    await prisma.$transaction(async (tx) => {
      await tx.refreshToken.delete({ where: { token: rawToken } });
      await tx.refreshToken.create({
        data: { token: newRefreshToken, userId },
      });
    });

    res.cookie(REFRESH_COOKIE_NAME, newRefreshToken, refreshCookieSetOptions());
    res.json({
      accessToken,
      refreshToken: newRefreshToken,
    });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req, res, next) => {
  try {
    await prisma.refreshToken.deleteMany({
      where: { userId: req.user.id },
    });
    res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieClearOptions());
    res.json({ message: "Logged out successfully" });
  } catch (err) {
    next(err);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        username: true,
        name: true,
        createdAt: true,
      },
    });
    if (!user) {
      throw createHttpError(401, "Invalid or expired token");
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
};
