import express from "express";
import { errorHandler } from "./middlewares/error-handler";
import { notFound } from "./middlewares/not-found";
import { authRouter } from "./modules/auth/auth.routes";
import { eventsRouter } from "./modules/events/events.routes";
import { geocodingRouter } from "./modules/geocoding/geocoding.routes";
import { healthRouter } from "./modules/health/health.routes";

export const app = express();

app.use(express.json());
app.use("/api/v1", healthRouter);
app.use("/api/v1", authRouter);
app.use("/api/v1", eventsRouter);
app.use("/api/v1", geocodingRouter);
app.use(notFound);
app.use(errorHandler);
