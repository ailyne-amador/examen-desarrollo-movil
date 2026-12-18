import type { RequestHandler } from "express";
import { searchNominatim } from "./nominatim.client";
import type { GeocodingSearchQuery } from "./geocoding.schemas";

export const searchGeocodingController: RequestHandler = async (
  _request,
  response,
) => {
  const { q } = response.locals.validatedQuery as GeocodingSearchQuery;
  response.status(200).json({ results: await searchNominatim(q) });
};
