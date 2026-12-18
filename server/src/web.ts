import { createRequire } from "node:module";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env, isProd } from "./config/env.js";

/**
 * Serves the Next.js client from this same process, so the site and the API
 * deploy as one app on one port. Next is loaded from the client's own
 * node_modules: one copy of Next and React, owned by the client package.
 */

export type WebHandler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

interface NextServer {
  prepare(): Promise<void>;
  getRequestHandler(): WebHandler;
  close?(): Promise<void>;
}

type CreateNext = (options: { dev: boolean; dir: string; port: number; httpServer: Server }) => NextServer;

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const clientDir = path.resolve(serverRoot, env.CLIENT_DIR);

export async function startWeb(httpServer: Server): Promise<{ handle: WebHandler; close: () => Promise<void> }> {
  const requireFromClient = createRequire(path.join(clientDir, "package.json"));
  const createNext = requireFromClient("next") as CreateNext;
  const nextApp = createNext({ dev: !isProd, dir: clientDir, port: env.PORT, httpServer });
  await nextApp.prepare();
  return { handle: nextApp.getRequestHandler(), close: async () => nextApp.close?.() };
}
