"use client";

/** Empty by default: the API is served by the same app, so requests go to `/api/...` on the current origin. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
export const USE_MOCK_API = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";
/** While testing, lyrics approval starts generation directly and the checkout page is skipped. */
export const REQUIRE_PAYMENT = process.env.NEXT_PUBLIC_REQUIRE_PAYMENT === "true";

const TOKEN_KEY = "melodyfortwo.token";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage unavailable; the session will not survive a reload.
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
}

/** Thin fetch wrapper: JSON in/out, bearer token, and the server's `{ error }` envelope turned into ApiError. */
export async function apiFetch<T>(path: string, { method = "GET", body, auth = true, signal }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new ApiError(0, "NETWORK", `Could not reach the API${API_URL ? ` at ${API_URL}` : ""}. Is the server running?`);
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const envelope = (data as { error?: { code?: string; message?: string; details?: unknown } } | null)?.error;
    throw new ApiError(response.status, envelope?.code ?? "HTTP_ERROR", envelope?.message ?? `Request failed with ${response.status}`, envelope?.details);
  }
  return data as T;
}
