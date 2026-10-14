import { Router } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { z } from "zod";
import { badRequest } from "../../lib/errors.js";
import { parseBody } from "../../lib/validate.js";
import { LyricsContentSchema } from "../../shared/types.js";
import { currentUser } from "../auth/auth.middleware.js";
import { serializeLyrics, serializeSong } from "../songs/songs.serializer.js";
import { approveLyrics, generateLyrics, listLyrics, updateLyrics } from "./lyrics.service.js";

/** Mounted at /api/songs/:id/lyrics; mergeParams exposes the song id. */
export const lyricsRouter = Router({ mergeParams: true });

const songId = (params: Record<string, unknown>) => String(params.id);

const parseVersion = (raw: string) => {
  const v = Number(raw);
  if (!Number.isInteger(v) || v < 1) throw badRequest("Version must be a positive integer");
  return v;
};

/** Lyric generation calls a paid model, so it gets its own per-user limit. */
const generateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip ?? "anonymous"),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many lyric requests. Please try again later." } },
});

lyricsRouter.post("/", generateLimiter, async (req, res) => {
  const { note } = parseBody(z.object({ note: z.string().trim().max(500).optional() }), req.body ?? {});
  const lyrics = await generateLyrics(currentUser(req).id, songId(req.params), note);
  res.status(201).json(serializeLyrics(lyrics));
});

lyricsRouter.get("/", async (req, res) => {
  const versions = listLyrics(currentUser(req).id, songId(req.params));
  res.json({ lyrics: versions.map(serializeLyrics) });
});

lyricsRouter.patch("/:version", async (req, res) => {
  const content = parseBody(LyricsContentSchema, req.body);
  const updated = updateLyrics(currentUser(req).id, songId(req.params), parseVersion(String(req.params.version)), content);
  res.json(serializeLyrics(updated));
});

lyricsRouter.post("/approve", async (req, res) => {
  const { version } = parseBody(z.object({ version: z.number().int().positive() }), req.body);
  const song = approveLyrics(currentUser(req).id, songId(req.params), version);
  res.json(await serializeSong(song));
});
