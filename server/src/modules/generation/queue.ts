import { env } from "../../config/env.js";
import { GenerationError } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { processGeneration } from "./generation.processor.js";

export interface GenerationJobData {
  jobId: string;
  songId: string;
}

/**
 * In-process job runner for the prototype. Jobs are picked up immediately,
 * limited to GENERATION_CONCURRENCY at a time, and retried with exponential
 * backoff on transient failures. A Redis-backed queue can replace this module
 * behind the same `enqueueGeneration` call once we deploy.
 */

const waiting: GenerationJobData[] = [];
let running = 0;

export async function enqueueGeneration(data: GenerationJobData): Promise<void> {
  waiting.push(data);
  setImmediate(pump);
}

function pump(): void {
  while (running < env.GENERATION_CONCURRENCY && waiting.length) {
    const next = waiting.shift()!;
    running++;
    runWithRetries(next)
      .catch((error) => logger.error({ err: error, ...next }, "Generation runner crashed"))
      .finally(() => {
        running--;
        pump();
      });
  }
}

async function runWithRetries(data: GenerationJobData): Promise<void> {
  for (let attempt = 1; attempt <= env.GENERATION_MAX_ATTEMPTS; attempt++) {
    try {
      await processGeneration(data.jobId, attempt, env.GENERATION_MAX_ATTEMPTS);
      return;
    } catch (error) {
      const transient = error instanceof GenerationError && error.transient;
      if (!transient || attempt === env.GENERATION_MAX_ATTEMPTS) return;
      const delay = 15_000 * 2 ** (attempt - 1);
      logger.warn({ jobId: data.jobId, attempt, delay }, "Transient generation failure, retrying");
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

export function queueStats() {
  return { running, waiting: waiting.length };
}
