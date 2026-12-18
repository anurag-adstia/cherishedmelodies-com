export interface StoredObject {
  key: string;
  sizeBytes: number;
}

export interface StorageProvider {
  readonly name: string;
  put(key: string, data: Buffer, mimeType: string): Promise<StoredObject>;
  /** Short-lived URL a browser can fetch directly. */
  signedUrl(key: string, opts: { ttlSeconds: number; downloadName?: string }): Promise<string>;
  delete(key: string): Promise<void>;
}
