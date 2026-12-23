import { Router } from "express";
import { notFound } from "../../lib/errors.js";
import { db, withRelations } from "../../lib/store.js";
import { serializeAsset } from "../songs/songs.serializer.js";
import { latestAudio } from "../songs/songs.service.js";
import { isPreviewLocked } from "../funnel/funnel.service.js";

/** Public, unauthenticated view of a shared song. Never exposes the personal story fields. */
export const shareRouter = Router();

shareRouter.get("/:token", async (req, res) => {
  const match = db.songs.find((s) => s.shareToken === req.params.token && s.status === "COMPLETED");
  if (!match || isPreviewLocked(match)) throw notFound("Shared song");
  const song = withRelations(match);
  const audio = latestAudio(song);
  const approved = song.lyrics.find((l) => l.approved);
  res.json({
    title: song.title,
    senderName: song.senderName,
    recipientName: song.recipientName,
    occasion: song.occasion,
    genre: song.genre,
    mood: song.mood,
    language: song.language,
    vocals: song.vocals,
    lyrics: approved?.content ?? null,
    audio: audio ? await serializeAsset(audio) : null,
    createdAt: song.createdAt,
  });
});
