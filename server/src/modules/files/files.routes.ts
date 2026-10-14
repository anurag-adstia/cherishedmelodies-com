import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Router } from "express";
import { forbidden, notFound } from "../../lib/errors.js";
import { storageProvider } from "../../providers/storage/index.js";

const MIME: Record<string, string> = { mp3: "audio/mpeg", wav: "audio/wav", jpg: "image/jpeg", png: "image/png" };

/**
 * Serves files written by the local storage driver. Every link carries an
 * expiry and HMAC signature issued by LocalStorageProvider.signedUrl.
 */
export const filesRouter = Router();

filesRouter.get("/*key", async (req, res) => {
  const storage = storageProvider();
  const raw = req.params.key as unknown as string | string[];
  const key = (Array.isArray(raw) ? raw.join("/") : raw).split("/").map(decodeURIComponent).join("/");
  const exp = Number(req.query.exp);
  const sig = String(req.query.sig ?? "");
  if (!storage.verify(key, exp, sig)) throw forbidden("This download link is invalid or has expired");

  const full = storage.resolve(key);
  const info = await stat(full).catch(() => null);
  if (!info?.isFile()) throw notFound("File");

  const ext = key.split(".").pop()?.toLowerCase() ?? "";
  res.setHeader("Content-Type", MIME[ext] ?? "application/octet-stream");
  res.setHeader("Content-Length", info.size);
  res.setHeader("Cache-Control", "private, max-age=300");
  res.setHeader("Accept-Ranges", "none");
  const name = typeof req.query.name === "string" ? req.query.name.replace(/[^\w.\- ]+/g, "") : "";
  if (name) res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
  createReadStream(full).pipe(res);
});
