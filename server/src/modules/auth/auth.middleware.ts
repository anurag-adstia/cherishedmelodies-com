import type { NextFunction, Request, Response } from "express";
import { forbidden, unauthorized } from "../../lib/errors.js";
import { db } from "../../lib/store.js";
import { verifyToken } from "./auth.service.js";

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw unauthorized();
  const { sub } = verifyToken(header.slice("Bearer ".length).trim());
  const user = db.users.get(sub);
  if (!user) throw unauthorized("Account no longer exists");
  req.user = { id: user.id, email: user.email, name: user.name, role: user.role };
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) throw unauthorized();
  if (req.user.role !== "ADMIN") throw forbidden("Admin access required");
  next();
}

/** Narrow helper so route handlers do not repeat the undefined check. */
export function currentUser(req: Request): NonNullable<Request["user"]> {
  if (!req.user) throw unauthorized();
  return req.user;
}
