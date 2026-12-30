import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { prisma } from "../config/prisma";
import { redis } from "../config/redis";
import { AppError } from "../utils/errors";

const signAccessToken = (userId: string, role: "user" | "admin") => {
  return jwt.sign(
    { sub: userId, role, jti: crypto.randomUUID() },
    process.env.JWT_ACCESS_SECRET!,
    {
      expiresIn: (process.env.ACCESS_TOKEN_TTL ||
        "15m") as jwt.SignOptions["expiresIn"],
    },
  );
};

export const registerUser = async (input: {
  name: string;
  email: string;
  password: string;
}) => {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existing) {
    throw new AppError(409, "EMAIL_TAKEN", "Email is already registered");
  }

  const rounds = Number(process.env.BCRYPT_ROUNDS || 10);
  const hashedPassword = await bcrypt.hash(input.password, rounds);

  const user = await prisma.user.create({
    data: { name: input.name, email: input.email, password: hashedPassword },
    select: { id: true, name: true, email: true, role: true },
  });

  const accessToken = signAccessToken(user.id, user.role);
  return { accessToken, user };
};

export const loginUser = async (input: { email: string; password: string }) => {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const valid = await bcrypt.compare(input.password, user.password);
  if (!valid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const accessToken = signAccessToken(user.id, user.role);
  return {
    accessToken,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};

export const logoutUser = async (jti: string, exp: number) => {
  const ttlSeconds = exp - Math.floor(Date.now() / 1000);
  if (ttlSeconds > 0) {
    await redis.setex(`bl:${jti}`, ttlSeconds, "1");
  }
};

export const getProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
  if (!user) throw new AppError(404, "NOT_FOUND", "User not found");
  return user;
};

export const updateProfile = async (
  userId: string,
  data: { name?: string; email?: string },
) => {
  if (data.email) {
    const existing = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existing && existing.id !== userId) {
      throw new AppError(409, "EMAIL_TAKEN", "Email is already in use");
    }
  }

  return prisma.user.update({
    where: { id: userId },
    data,
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
};
