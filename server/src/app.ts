import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { ZodError } from "zod";
import { env, isProd } from "./config/env.js";
import { HttpError } from "./lib/errors.js";
import { logger } from "./lib/logger.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { filesRouter } from "./modules/files/files.routes.js";
import { webhooksRouter } from "./modules/payments/webhooks.routes.js";
import { shareRouter } from "./modules/share/share.routes.js";
import { checkoutRouter, orderRouter, previewRouter, stripeWebhookRouter, subscribeRouter } from "./modules/funnel/funnel.routes.js";
import { generateRouter, songsRouter, userSongsRouter } from "./modules/songs/songs.routes.js";
import { queueStats } from "./modules/generation/queue.js";
import { db } from "./lib/store.js";
import type { WebHandler } from "./web.js";

/** `web`, when given, serves every non-API route (the Next.js client). */
export function createApp(web?: WebHandler) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  const apiHelmet = helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } });
  app.use("/api", apiHelmet);
  app.use("/health", apiHelmet);
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN.length ? env.CLIENT_ORIGIN : true,
      credentials: true,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    }),
  );
  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url === "/health" || !!req.url?.startsWith("/_next/") },
      serializers: { req: (req) => ({ method: req.method, url: req.url }), res: (res) => ({ statusCode: res.statusCode }) },
    }),
  );

  // Every mutation marks the store dirty; flush once the response has gone out.
  app.use((_req, res, next) => {
    res.on("finish", () => void db.flush());
    next();
  });

  app.get("/health", async (_req, res) => {
    res.json({
      status: "ok",
      requirePayment: env.REQUIRE_PAYMENT,
      queue: queueStats(),
      providers: { lyrics: env.LYRICS_PROVIDER, music: env.MUSIC_PROVIDER, storage: "local", payments: env.PAYMENT_PROVIDER },
      dataFile: db.file,
    });
  });

  // Raw-body routes go before the JSON parser.
  app.use("/api/webhooks/stripe", stripeWebhookRouter);
  app.use("/api/webhooks", webhooksRouter);
  app.use("/api/files", filesRouter);

  app.use("/api", express.json({ limit: "200kb" }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: isProd ? 300 : 3000,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: { code: "RATE_LIMITED", message: "Too many requests. Please slow down." } },
  });
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: isProd ? 20 : 1000,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: { code: "RATE_LIMITED", message: "Too many sign-in attempts. Try again later." } },
  });

  app.use("/api", apiLimiter);
  app.use("/api/auth", authLimiter, authRouter);
  app.use("/api/generate", generateRouter);
  app.use("/api/songs", songsRouter);
  app.use("/api/users", userSongsRouter);
  app.use("/api/share", shareRouter);
  // Funnel: song preview page, checkout, popup sign-up, bought song.
  app.use("/api/preview", previewRouter);
  app.use("/api/checkout", checkoutRouter);
  app.use("/api/subscribe", subscribeRouter);
  app.use("/api/order", orderRouter);
  app.use("/api/admin", adminRouter);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
  });

  if (web) {
    // Next sets its own security headers and CSP; the API's strict helmet CSP would block its inline scripts.
    app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
    app.use((req, res, next) => {
      web(req, res).catch(next);
    });
  } else {
    app.use((_req, res) => {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
    });
  }

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
      return;
    }
    if (err instanceof ZodError) {
      res.status(400).json({ error: { code: "BAD_REQUEST", message: "Validation failed", details: err.issues } });
      return;
    }
    if (err instanceof SyntaxError && "body" in err) {
      res.status(400).json({ error: { code: "BAD_REQUEST", message: "Malformed JSON body" } });
      return;
    }
    req.log?.error({ err }, "Unhandled error");
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
  });

  return app;
}
