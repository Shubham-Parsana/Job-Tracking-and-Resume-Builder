import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { redis } from "../config/redis";
import { AppError } from "../utils/errors";

export interface AuthPayload {
  sub: string;
  role: "user" | "admin";
  jti: string;
  exp: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export const authJwt = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Missing or invalid authorization header",
      );
    }

    const token = authHeader.split(" ")[1];
    const payload = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET!,
    ) as AuthPayload;

    // Check Redis blacklist (populated on logout)
    const isBlacklisted = await redis.get(`bl:${payload.jti}`);
    if (isBlacklisted) {
      throw new AppError(401, "UNAUTHORIZED", "Token has been revoked");
    }

    req.user = payload;
    next();
  } catch (err: any) {
    if (err.name === "TokenExpiredError") {
      return next(new AppError(401, "TOKEN_EXPIRED", "Access token expired"));
    }
    if (err.name === "JsonWebTokenError") {
      return next(new AppError(401, "UNAUTHORIZED", "Invalid access token"));
    }
    next(err);
  }
};
