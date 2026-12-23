import { Router } from "express";
import { z } from "zod";
import { parseBody } from "../../lib/validate.js";
import { notFound } from "../../lib/errors.js";
import { db } from "../../lib/store.js";
import { currentUser, requireAuth } from "./auth.middleware.js";
import { guest, login, publicUser, register } from "./auth.service.js";

export const authRouter = Router();

const RegisterSchema = z.object({
  email: z.string().trim().email().max(254),
  name: z.string().trim().min(1).max(80),
  password: z.string().min(8).max(128),
});

const LoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
});

authRouter.post("/register", async (req, res) => {
  const result = await register(parseBody(RegisterSchema, req.body));
  res.status(201).json(result);
});

authRouter.post("/login", async (req, res) => {
  res.json(await login(parseBody(LoginSchema, req.body)));
});

const GuestSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

/** Funnel visitors: a private guest account, created on the song form's last step. */
authRouter.post("/guest", async (req, res) => {
  res.status(201).json(await guest(parseBody(GuestSchema, req.body)));
});

authRouter.get("/me", requireAuth, (req, res) => {
  const user = db.users.get(currentUser(req).id);
  if (!user) throw notFound("User");
  res.json({ user: publicUser(user) });
});
