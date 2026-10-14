import { env } from "../../config/env.js";
import { logger } from "../../lib/logger.js";

export interface Email {
  to: string;
  subject: string;
  text: string;
}

/** Fire-and-forget notifications. Failures are logged, never thrown into the job. */
export async function sendEmail(email: Email): Promise<void> {
  try {
    if (env.EMAIL_DRIVER === "resend") {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: env.EMAIL_FROM, to: [email.to], subject: email.subject, text: email.text }),
      });
      if (!response.ok) logger.warn({ status: response.status }, "Email delivery failed");
      return;
    }
    logger.info({ to: email.to, subject: email.subject }, "Email (log driver)");
  } catch (error) {
    logger.warn({ err: error }, "Email delivery threw");
  }
}
