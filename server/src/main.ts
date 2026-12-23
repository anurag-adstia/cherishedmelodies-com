import { createServer } from "node:http";
import { createApp } from "./app.js";
import { assertProviderConfig, env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { db } from "./lib/store.js";
import { reconcileStaleJobs, recoverInterruptedJobs } from "./modules/generation/generation.processor.js";
import { enqueueGeneration } from "./modules/generation/queue.js";
import { clientDir, startWeb } from "./web.js";

async function main() {
  assertProviderConfig();

  const recovered = recoverInterruptedJobs(enqueueGeneration);
  if (recovered.requeued || recovered.failed) logger.warn(recovered, "Recovered jobs left over from the previous run");
  setInterval(() => reconcileStaleJobs(), 5 * 60 * 1000).unref();

  // The HTTP server exists before Next starts so Next can attach its dev-mode HMR websocket to it.
  const server = createServer();
  const web = env.SERVE_CLIENT ? await startWeb(server) : undefined;
  server.on("request", createApp(web?.handle));
  server.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        client: web ? clientDir : "not served (SERVE_CLIENT=false)",
        dataFile: db.file,
        lyrics: env.LYRICS_PROVIDER,
        music: env.MUSIC_PROVIDER,
        requirePayment: env.REQUIRE_PAYMENT,
      },
      web ? "Cherished Melodies listening (site + API)" : "Cherished Melodies API listening",
    );
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutting down");
    server.close();
    await web?.close().catch(() => undefined);
    await db.flush();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((error) => {
  logger.fatal({ err: error }, "API failed to start");
  process.exit(1);
});
