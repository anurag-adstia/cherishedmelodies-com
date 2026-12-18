import { LocalStorageProvider } from "./local.provider.js";
import type { StorageProvider } from "./storage.provider.js";

let instance: LocalStorageProvider | undefined;

/** Local disk only for now; S3 comes back behind the same interface when we deploy. */
export function storageProvider(): LocalStorageProvider {
  if (!instance) instance = new LocalStorageProvider();
  return instance;
}

export { LocalStorageProvider };
export type { StorageProvider } from "./storage.provider.js";
