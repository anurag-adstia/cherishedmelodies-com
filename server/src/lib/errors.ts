/** Error that maps directly to an HTTP response. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const badRequest = (message: string, details?: unknown) => new HttpError(400, "BAD_REQUEST", message, details);
export const unauthorized = (message = "Authentication required") => new HttpError(401, "UNAUTHORIZED", message);
export const forbidden = (message = "You do not have access to this resource") => new HttpError(403, "FORBIDDEN", message);
export const notFound = (what = "Resource") => new HttpError(404, "NOT_FOUND", `${what} not found`);
export const conflict = (message: string) => new HttpError(409, "CONFLICT", message);
export const unprocessable = (message: string, details?: unknown) => new HttpError(422, "UNPROCESSABLE", message, details);

/**
 * Generation failures are split into transient (worth retrying with backoff)
 * and permanent (needs a human or a different input).
 */
export class GenerationError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly transient: boolean,
  ) {
    super(message);
    this.name = "GenerationError";
  }
}
