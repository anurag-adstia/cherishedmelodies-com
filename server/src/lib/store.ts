import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";
import { logger } from "./logger.js";
import type { BaseRecord, GenerationJob, Payment, Song, SongAsset, SongLyrics, SongWithRelations, Subscriber, User, WebhookEvent } from "./models.js";

/**
 * A tiny JSON-file database for the prototype phase.
 *
 * All records live in memory and are written back to DATA_FILE after every
 * mutation (coalesced per event-loop tick, written atomically via rename).
 * Node is single-threaded and generation runs in this same process, so every
 * read-check-write sequence inside one synchronous block is atomic.
 *
 * When we move to PostgreSQL, docs/schema.prisma mirrors these collections.
 */

interface DbShape {
  users: User[];
  songs: Song[];
  lyrics: SongLyrics[];
  jobs: GenerationJob[];
  assets: SongAsset[];
  payments: Payment[];
  webhookEvents: WebhookEvent[];
  subscribers: Subscriber[];
}

const EMPTY: DbShape = { users: [], songs: [], lyrics: [], jobs: [], assets: [], payments: [], webhookEvents: [], subscribers: [] };

type NewRecord<T extends BaseRecord> = Omit<T, keyof BaseRecord> & Partial<BaseRecord>;
type Patch<T> = Partial<Omit<T, "id" | "createdAt">> | ((current: T) => Partial<Omit<T, "id" | "createdAt">>);

class JsonStore {
  private data: DbShape;
  private readonly file: string;
  private scheduled = false;
  private writing: Promise<void> = Promise.resolve();

  constructor(file: string) {
    this.file = path.resolve(file);
    this.data = this.load();
  }

  private load(): DbShape {
    if (!existsSync(this.file)) {
      mkdirSync(path.dirname(this.file), { recursive: true });
      return structuredClone(EMPTY);
    }
    try {
      const parsed = JSON.parse(readFileSync(this.file, "utf8")) as Partial<DbShape>;
      const data = structuredClone(EMPTY);
      for (const key of Object.keys(EMPTY) as (keyof DbShape)[]) {
        if (Array.isArray(parsed[key])) (data[key] as unknown[]) = parsed[key] as unknown[];
      }
      data.songs = data.songs.map((s) => migrateSong(s as Song & LegacySongFields, data.users));
      return data;
    } catch (error) {
      throw new Error(`Could not read ${this.file}: ${(error as Error).message}. Fix or delete the file to start fresh.`);
    }
  }

  /** Queue a write for the end of this tick; many mutations in one request become one file write. */
  persistSoon(): void {
    if (this.scheduled) return;
    this.scheduled = true;
    setImmediate(() => {
      this.scheduled = false;
      this.writing = this.writing.then(() => this.write()).catch((error) => logger.error({ err: error }, "Failed to persist data file"));
    });
  }

  private async write(): Promise<void> {
    const tmp = `${this.file}.tmp`;
    await writeFile(tmp, JSON.stringify(this.data, null, 2));
    await rename(tmp, this.file);
  }

  /** Resolves once every scheduled write has hit disk. */
  async flush(): Promise<void> {
    if (this.scheduled) await new Promise<void>((r) => setImmediate(r));
    await this.writing;
  }

  collection<K extends keyof DbShape>(name: K): Collection<DbShape[K][number]> {
    return new Collection<DbShape[K][number]>(() => (this.data[name] ??= [] as never) as DbShape[K][number][], () => this.persistSoon());
  }
}

export class Collection<T extends BaseRecord> {
  constructor(
    private readonly rows: () => T[],
    private readonly changed: () => void,
  ) {}

  all(): T[] {
    return [...this.rows()];
  }

  get(id: string): T | undefined {
    return this.rows().find((r) => r.id === id);
  }

  find(pred: (r: T) => boolean): T | undefined {
    return this.rows().find(pred);
  }

  filter(pred: (r: T) => boolean): T[] {
    return this.rows().filter(pred);
  }

  count(pred: (r: T) => boolean = () => true): number {
    return this.rows().filter(pred).length;
  }

  insert(doc: NewRecord<T>): T {
    const now = new Date().toISOString();
    const record = { ...doc, id: doc.id ?? randomUUID(), createdAt: doc.createdAt ?? now, updatedAt: doc.updatedAt ?? now } as T;
    this.rows().push(record);
    this.changed();
    return record;
  }

  update(id: string, patch: Patch<T>): T {
    const rows = this.rows();
    const index = rows.findIndex((r) => r.id === id);
    if (index === -1) throw new Error(`Record ${id} not found`);
    const current = rows[index]!;
    const changes = typeof patch === "function" ? patch(current) : patch;
    const next = { ...current, ...changes, updatedAt: new Date().toISOString() } as T;
    rows[index] = next;
    this.changed();
    return next;
  }

  /** Update every matching row; returns how many changed. */
  updateWhere(pred: (r: T) => boolean, patch: Patch<T>): number {
    const matches = this.rows().filter(pred);
    for (const row of matches) this.update(row.id, patch);
    return matches.length;
  }

  remove(id: string): boolean {
    const rows = this.rows();
    const index = rows.findIndex((r) => r.id === id);
    if (index === -1) return false;
    rows.splice(index, 1);
    this.changed();
    return true;
  }

  removeWhere(pred: (r: T) => boolean): number {
    const rows = this.rows();
    const before = rows.length;
    for (let i = rows.length - 1; i >= 0; i--) if (pred(rows[i]!)) rows.splice(i, 1);
    if (rows.length !== before) this.changed();
    return before - rows.length;
  }
}

/** Fields from the pre-funnel schema, so old data files keep loading. */
interface LegacySongFields {
  howWeMet?: string;
  memories?: string;
  personalMessage?: string | null;
  importantDate?: string | null;
}

const LEGACY_GENRES: Record<string, string> = { bollywood: "pop", acoustic: "country", indie: "pop" };
const LEGACY_VOCALS: Record<string, string> = { duet: "surprise", instrumental: "surprise" };
const LEGACY_RELATIONSHIPS: Record<string, string> = {
  partner: "girlfriend", wife: "wife", husband: "husband", girlfriend: "girlfriend", boyfriend: "boyfriend", "fiancé": "girlfriend", fiance: "girlfriend",
  "best friend": "friend", friend: "friend", mother: "mother", father: "father", sister: "sibling", brother: "sibling",
  daughter: "children", son: "children", grandparent: "other", colleague: "friend", other: "other",
};

function migrateSong(s: Song & LegacySongFields, users: User[]): Song {
  if (typeof s.story === "string" && typeof s.contactEmail === "string") return s;
  const user = users.find((u) => u.id === s.userId);
  const story = [s.howWeMet, s.memories, s.personalMessage].filter((x): x is string => typeof x === "string" && x.trim().length > 0).join(" ");
  const { howWeMet: _h, memories: _m, personalMessage: _p, importantDate: _d, ...rest } = s;
  void _h; void _m; void _p; void _d;
  return {
    ...rest,
    senderName: s.senderName ?? user?.name?.split(/\s+/)[0] ?? "Me",
    relationship: LEGACY_RELATIONSHIPS[(s.relationship ?? "other").toLowerCase()] ?? "other",
    genre: LEGACY_GENRES[s.genre] ?? s.genre ?? "pop",
    vocals: LEGACY_VOCALS[s.vocals] ?? s.vocals ?? "female",
    story: s.story ?? (story || "Written before the story field existed."),
    contactEmail: s.contactEmail ?? user?.email ?? "unknown@example.com",
    contactPhone: s.contactPhone ?? null,
    occasion: s.occasion ?? "just_because",
    mood: s.mood ?? "romantic",
    language: s.language ?? "english",
    duration: s.duration === "extended" ? "standard" : (s.duration ?? "standard"),
  };
}

const store = new JsonStore(env.DATA_FILE);

export const db = {
  users: store.collection("users"),
  songs: store.collection("songs"),
  lyrics: store.collection("lyrics"),
  jobs: store.collection("jobs"),
  assets: store.collection("assets"),
  payments: store.collection("payments"),
  webhookEvents: store.collection("webhookEvents"),
  subscribers: store.collection("subscribers"),
  flush: () => store.flush(),
  file: path.resolve(env.DATA_FILE),
};

const byCreated = (a: BaseRecord, b: BaseRecord) => a.createdAt.localeCompare(b.createdAt);

/** Joins a song with its lyric versions, jobs, assets and payments, each oldest first. */
export function withRelations(song: Song): SongWithRelations {
  return {
    ...song,
    lyrics: db.lyrics.filter((l) => l.songId === song.id).sort((a, b) => a.version - b.version),
    jobs: db.jobs.filter((j) => j.songId === song.id).sort(byCreated),
    assets: db.assets.filter((a) => a.songId === song.id).sort(byCreated),
    payments: db.payments.filter((p) => p.songId === song.id).sort(byCreated),
  };
}

export function loadSong(songId: string): SongWithRelations | undefined {
  const song = db.songs.get(songId);
  return song ? withRelations(song) : undefined;
}

/** Deletes a song and everything hanging off it. Returns the removed song, or undefined. */
export function deleteSongCascade(songId: string): SongWithRelations | undefined {
  const song = loadSong(songId);
  if (!song) return undefined;
  db.lyrics.removeWhere((l) => l.songId === songId);
  db.jobs.removeWhere((j) => j.songId === songId);
  db.assets.removeWhere((a) => a.songId === songId);
  db.payments.removeWhere((p) => p.songId === songId);
  db.songs.remove(songId);
  return song;
}
