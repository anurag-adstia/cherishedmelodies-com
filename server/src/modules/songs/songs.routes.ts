import { Router } from "express";
import { z } from "zod";
import { unprocessable } from "../../lib/errors.js";
import { parseBody } from "../../lib/validate.js";
import { SongFormSchema } from "../../shared/types.js";
import { currentUser, requireAuth } from "../auth/auth.middleware.js";
import { startGeneration } from "../generation/generation.service.js";
import { lyricsRouter } from "../lyrics/lyrics.routes.js";
import { paymentsRouter } from "../payments/payments.routes.js";
import { serializeSong } from "./songs.serializer.js";
import { approveLyrics, generateLyrics } from "../lyrics/lyrics.service.js";
import { createSong, deleteSong, downloadUrl, getOwnedSong, listSongs, setSharing, updateSong } from "./songs.service.js";

export const songsRouter = Router();
songsRouter.use(requireAuth);

/** Only funnel preview paths are accepted, so the email link can never point off-site. */
const ReturnPathSchema = z.object({
  returnPath: z.string().regex(/^\/cherished-musical-memories\/[a-z0-9]{3,20}\/preview$/).optional(),
});

songsRouter.post("/", async (req, res) => {
  const { returnPath } = parseBody(ReturnPathSchema, req.body);
  const song = createSong(currentUser(req).id, parseBody(SongFormSchema, req.body), returnPath ?? null);
  res.status(201).json(await serializeSong(song));
});

songsRouter.get("/:id", async (req, res) => {
  res.json(await serializeSong(getOwnedSong(currentUser(req).id, req.params.id)));
});

songsRouter.patch("/:id", async (req, res) => {
  const song = updateSong(currentUser(req).id, req.params.id, parseBody(SongFormSchema, req.body));
  res.json(await serializeSong(song));
});

songsRouter.delete("/:id", async (req, res) => {
  await deleteSong(currentUser(req).id, req.params.id);
  res.status(204).end();
});

/**
 * Start audio generation for a song whose lyrics are approved.
 * If nothing is approved yet, the latest lyric version is approved first.
 * With REQUIRE_PAYMENT=false this is all that is needed after writing lyrics.
 */
songsRouter.post("/:id/generate", async (req, res) => {
  const user = currentUser(req);
  let song = getOwnedSong(user.id, req.params.id);
  if (!song.lyrics.some((l) => l.approved)) {
    const latest = song.lyrics.at(-1);
    if (!latest) throw unprocessable("Generate lyrics before generating audio");
    song = approveLyrics(user.id, song.id, latest.version);
  }
  res.status(202).json(await serializeSong(await startGeneration(song.id, song.jobs.some((j) => j.status === "COMPLETED") ? "regenerate" : "initial")));
});

/** Request an additional audio version (entitlement checked by the plan). */
songsRouter.post("/:id/regenerate", async (req, res) => {
  const song = getOwnedSong(currentUser(req).id, req.params.id);
  res.status(202).json(await serializeSong(await startGeneration(song.id, "regenerate")));
});

/** Free retry after a failed generation. */
songsRouter.post("/:id/retry", async (req, res) => {
  const song = getOwnedSong(currentUser(req).id, req.params.id);
  res.status(202).json(await serializeSong(await startGeneration(song.id, "retry")));
});

songsRouter.get("/:id/download", async (req, res) => {
  res.json(await downloadUrl(currentUser(req).id, req.params.id));
});

songsRouter.post("/:id/share", async (req, res) => {
  const { enabled } = parseBody(z.object({ enabled: z.boolean() }), req.body);
  const shareToken = setSharing(currentUser(req).id, req.params.id, enabled);
  res.json({ shareToken });
});

songsRouter.use("/:id/lyrics", lyricsRouter);
songsRouter.use("/:id", paymentsRouter);

/**
 * One call from story to queued song: creates the draft, writes lyrics,
 * approves them and starts audio generation. Poll GET /api/songs/:id until
 * status is COMPLETED, then use the asset url or GET /api/songs/:id/download.
 */
export const generateRouter = Router();
generateRouter.use(requireAuth);
generateRouter.post("/", async (req, res) => {
  const user = currentUser(req);
  const { lyricsNote, ...form } = parseBody(SongFormSchema.extend({ lyricsNote: z.string().trim().max(500).optional() }), req.body);
  const draft = createSong(user.id, form);
  const lyrics = await generateLyrics(user.id, draft.id, lyricsNote);
  approveLyrics(user.id, draft.id, lyrics.version);
  res.status(202).json(await serializeSong(await startGeneration(draft.id, "initial")));
});

/** GET /api/users/me/songs lives here so both routers share one auth setup. */
export const userSongsRouter = Router();
userSongsRouter.use(requireAuth);
userSongsRouter.get("/me/songs", async (req, res) => {
  const songs = listSongs(currentUser(req).id);
  res.json({ songs: await Promise.all(songs.map(serializeSong)) });
});
