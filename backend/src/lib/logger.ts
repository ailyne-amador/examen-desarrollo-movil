import pino, { type DestinationStream } from "pino";

const redactedPaths = [
  "req.headers.authorization",
  "req.headers.cookie",
  "req.body.password",
  "req.body.passwordHash",
  "req.body.accessToken",
  "req.body.refreshToken",
  "req.body.token",
];

export function createLogger(destination?: DestinationStream) {
  const options = {
    level: process.env.NODE_ENV === "test" ? "silent" : "info",
    redact: { paths: redactedPaths, censor: "[REDACTED]" },
  } as const;

  return destination ? pino(options, destination) : pino(options);
}

export const logger = createLogger();
