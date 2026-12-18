import cors from "cors";
import express from "express";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { logger } from "./lib/logger";
import { apiRateLimiter } from "./middlewares/rate-limiters";
import { errorHandler } from "./middlewares/error-handler";
import { notFound } from "./middlewares/not-found";
import { authRouter } from "./modules/auth/auth.routes";
import { eventsRouter } from "./modules/events/events.routes";
import { geocodingRouter } from "./modules/geocoding/geocoding.routes";
import { healthRouter } from "./modules/health/health.routes";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => callback(null, origin === env.CORS_ORIGIN),
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 600,
  }),
);
app.use(pinoHttp({ logger }));
app.use("/api/v1", apiRateLimiter);
app.use(express.json({ limit: "10kb" }));
app.use("/api/v1", healthRouter);
app.use("/api/v1", authRouter);
app.use("/api/v1", eventsRouter);
app.use("/api/v1", geocodingRouter);
app.use(notFound);
app.use(errorHandler);
