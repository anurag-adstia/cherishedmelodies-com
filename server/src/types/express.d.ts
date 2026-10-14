import type { Role } from "../lib/models.js";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string; name: string; role: Role };
    }
  }
}

export {};
