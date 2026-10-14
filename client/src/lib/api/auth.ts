"use client";

import type { User } from "../types";
import { ApiError, apiFetch, getToken, setToken } from "./http";

interface AuthResponse {
  user: ServerUser;
  token: string;
}

interface ServerUser {
  id: string;
  email: string;
  name: string;
  role: "USER" | "ADMIN";
  avatarInitials: string;
  memberSince: string;
}

const USER_KEY = "melodyfortwo.user";

/**
 * Until the real sign-in UI exists, every browser uses one demo account.
 * The credentials are public and only valid against a local server.
 */
const DEMO = {
  email: process.env.NEXT_PUBLIC_DEMO_EMAIL ?? "demo@melodyfortwo.com",
  name: "Rahul Sharma",
  password: process.env.NEXT_PUBLIC_DEMO_PASSWORD ?? "melody-demo-2026",
};

function toUser(u: ServerUser): User {
  return { id: u.id, name: u.name, email: u.email, avatarInitials: u.avatarInitials, credits: 0, memberSince: u.memberSince };
}

function remember(user: User) {
  try {
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // ignore
  }
}

export function cachedUser(): User | null {
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

let session: User | null = null;
let inflight: Promise<User> | null = null;

/** Returns a signed-in user, logging in (or registering) the demo account on first use. */
export function ensureSession(): Promise<User> {
  if (session) return Promise.resolve(session);
  if (inflight) return inflight;
  inflight = (async () => {
    if (getToken()) {
      try {
        const { user } = await apiFetch<{ user: ServerUser }>("/api/auth/me");
        const u = toUser(user);
        remember(u);
        session = u;
        return u;
      } catch (err) {
        if (!(err instanceof ApiError) || err.status !== 401) throw err;
        setToken(null);
      }
    }
    let auth: AuthResponse;
    try {
      auth = await apiFetch<AuthResponse>("/api/auth/login", { method: "POST", auth: false, body: { email: DEMO.email, password: DEMO.password } });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        auth = await apiFetch<AuthResponse>("/api/auth/register", { method: "POST", auth: false, body: DEMO });
      } else {
        throw err;
      }
    }
    setToken(auth.token);
    const u = toUser(auth.user);
    remember(u);
    session = u;
    return u;
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

export function signOut() {
  session = null;
  setToken(null);
  try {
    window.localStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}
