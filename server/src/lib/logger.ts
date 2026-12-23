import pino from "pino";
import { env, isProd } from "../config/env.js";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (isProd ? "info" : "debug"),
  transport: isProd ? undefined : { target: "pino-pretty", options: { colorize: true, translateTime: "HH:MM:ss" } },
  base: { service: "cherishedmelodies-api", env: env.NODE_ENV },
  // Personal stories must never end up in logs.
  redact: ["req.headers.authorization", "*.howWeMet", "*.memories", "*.personalMessage", "*.story"],
});
