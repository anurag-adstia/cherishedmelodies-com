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
  res.setHeader("Cache-Control", "private, max-age=300");
  // Byte ranges let the browser's audio player seek instead of restarting from the top.
  res.setHeader("Accept-Ranges", "bytes");
  const name = typeof req.query.name === "string" ? req.query.name.replace(/[^\w.\- ]+/g, "") : "";
  if (name) res.setHeader("Content-Disposition", `attachment; filename="${name}"`);

  const range = parseRange(req.headers.range, info.size);
  if (range === "invalid") {
    res.status(416).setHeader("Content-Range", `bytes */${info.size}`);
    res.end();
    return;
  }
  if (range) {
    res.status(206);
    res.setHeader("Content-Range", `bytes ${range.start}-${range.end}/${info.size}`);
    res.setHeader("Content-Length", range.end - range.start + 1);
    if (req.method === "HEAD") return void res.end();
    createReadStream(full, { start: range.start, end: range.end }).pipe(res);
    return;
  }
  res.setHeader("Content-Length", info.size);
  if (req.method === "HEAD") return void res.end();
  createReadStream(full).pipe(res);
});

/** Parses a single `bytes=start-end` range. Returns undefined when absent, "invalid" when unsatisfiable. */
function parseRange(header: string | undefined, size: number): { start: number; end: number } | "invalid" | undefined {
  if (!header) return undefined;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m) return undefined; // unsupported form: serve the whole file
  const [, a, b] = m;
  let start: number;
  let end: number;
  if (a === "" && b === "") return undefined;
  if (a === "") {
    // suffix range: last N bytes
    const n = Number(b);
    if (n === 0) return "invalid";
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = Number(a);
    end = b === "" ? size - 1 : Math.min(Number(b), size - 1);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) return "invalid";
  return { start, end };
}
