import bcrypt from "bcryptjs";
import { randomBytes, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { conflict, unauthorized } from "../../lib/errors.js";
import type { User } from "../../lib/models.js";
import { db } from "../../lib/store.js";

export interface TokenPayload {
  sub: string;
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId } satisfies TokenPayload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

export function verifyToken(token: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded !== "object" || typeof decoded.sub !== "string") throw unauthorized("Invalid token");
    return { sub: decoded.sub };
  } catch {
    throw unauthorized("Invalid or expired token");
  }
}

export function publicUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    avatarInitials: user.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join(""),
    memberSince: user.createdAt,
  };
}

export async function register(input: { email: string; name: string; password: string }) {
  const email = input.email.toLowerCase();
  if (db.users.find((u) => u.email === email)) throw conflict("An account with this email already exists");
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = db.users.insert({ email, name: input.name, passwordHash, role: env.ADMIN_EMAILS.includes(email) ? "ADMIN" : "USER" });
  return { user: publicUser(user), token: signToken(user.id) };
}

export async function login(input: { email: string; password: string }) {
  const user = db.users.find((u) => u.email === input.email.toLowerCase());
  // Same error for unknown email and wrong password so emails cannot be enumerated.
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) throw unauthorized("Incorrect email or password");
  return { user: publicUser(user), token: signToken(user.id) };
}

/**
 * Guest account for a funnel visitor: no password and no login screen.
 * The visitor's real email is stored on each song (contactEmail), not here,
 * so a guest can never collide with or take over a registered account.
 */
export async function guest(input: { name: string }) {
  const email = `guest-${randomUUID()}@guest.invalid`;
  const passwordHash = await bcrypt.hash(randomBytes(32).toString("base64url"), 10);
  const user = db.users.insert({ email, name: input.name, passwordHash, role: "USER" });
  return { user: publicUser(user), token: signToken(user.id) };
}
