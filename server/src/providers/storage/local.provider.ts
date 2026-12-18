import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, readdir, rm, rmdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../../config/env.js";
import type { StorageProvider, StoredObject } from "./storage.provider.js";

/**
 * Disk-backed storage for development. Files live under LOCAL_STORAGE_DIR and
 * are served by GET /api/files/* only with a valid HMAC signature and expiry,
 * mirroring how S3 presigned URLs behave.
 */
export class LocalStorageProvider implements StorageProvider {
  readonly name = "local";
  readonly root = path.resolve(env.LOCAL_STORAGE_DIR);

  resolve(key: string): string {
    const full = path.resolve(this.root, key);
    if (!full.startsWith(this.root + path.sep)) throw new Error("Invalid storage key");
    return full;
  }

  async put(key: string, data: Buffer, _mimeType?: string): Promise<StoredObject> {
    const full = this.resolve(key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, data);
    const info = await stat(full);
    return { key, sizeBytes: info.size };
  }

  async signedUrl(key: string, { ttlSeconds, downloadName }: { ttlSeconds: number; downloadName?: string }): Promise<string> {
    const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
    const sig = sign(key, exp);
    const params = new URLSearchParams({ exp: String(exp), sig });
    if (downloadName) params.set("name", downloadName);
    return `${env.API_PUBLIC_URL}/api/files/${key.split("/").map(encodeURIComponent).join("/")}?${params.toString()}`;
  }

  async delete(key: string): Promise<void> {
    const full = this.resolve(key);
    await rm(full, { force: true });
    await this.pruneEmptyParents(path.dirname(full));
  }

  /** Removes now-empty directories between a deleted file and the storage root. */
  private async pruneEmptyParents(dir: string): Promise<void> {
    let current = dir;
    while (current.startsWith(this.root + path.sep)) {
      try {
        if ((await readdir(current)).length > 0) return;
        await rmdir(current);
      } catch {
        return;
      }
      current = path.dirname(current);
    }
  }

  verify(key: string, exp: number, sig: string): boolean {
    if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
    const expected = Buffer.from(sign(key, exp));
    const given = Buffer.from(sig);
    return expected.length === given.length && timingSafeEqual(expected, given);
  }
}

function sign(key: string, exp: number): string {
  return createHmac("sha256", env.JWT_SECRET).update(`${key}:${exp}`).digest("base64url");
}
