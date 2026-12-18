import { Router } from "express";
import { requireAuth } from "../../middlewares/require-auth";
import { validateQuery } from "../../middlewares/validate";
import { searchGeocodingController } from "./geocoding.controller";
import { geocodingSearchQuerySchema } from "./geocoding.schemas";

export const geocodingRouter = Router();

geocodingRouter.get(
  "/geocoding/search",
  requireAuth,
  validateQuery(geocodingSearchQuerySchema),
  searchGeocodingController,
);
