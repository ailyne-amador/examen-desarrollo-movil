import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import { env } from "../../config/env";
import { AppError } from "../../utils/app-error";

const coordinateValueSchema = z
  .union([z.string().trim().min(1), z.number().finite()])
  .transform(Number);

const nominatimResultsSchema = z.array(
  z.object({
    display_name: z.string().trim().min(1).max(500),
    lat: coordinateValueSchema.pipe(z.number().finite().min(-90).max(90)),
    lon: coordinateValueSchema.pipe(z.number().finite().min(-180).max(180)),
    osm_type: z.string().trim().min(1).max(20),
    osm_id: z
      .union([z.string().regex(/^[1-9]\d*$/), z.number().int().positive()])
      .transform(String)
      .pipe(z.string().max(20)),
  }),
);

type GeocodingResult = {
  displayName: string;
  latitude: number;
  longitude: number;
  osmType: string;
  osmId: string;
};

const CACHE_TTL_MS = 60 * 60 * 1000;
const REQUEST_INTERVAL_MS = 1000;
const cache = new Map<
  string,
  { expiresAt: number; results: GeocodingResult[] }
>();
let nextRequestAt = 0;
let requestQueue: Promise<void> = Promise.resolve();

// shortcut: caché y límite por proceso; usar almacenamiento compartido al ejecutar varias instancias.
async function waitForRequestSlot(): Promise<void> {
  const slot = requestQueue.then(async () => {
    const delay = Math.max(0, nextRequestAt - Date.now());
    if (delay > 0) await sleep(delay);
    nextRequestAt = Date.now() + REQUEST_INTERVAL_MS;
  });

  requestQueue = slot.catch(() => undefined);
  await slot;
}

function buildSearchUrl(query: string): URL {
  const url = new URL(env.NOMINATIM_BASE_URL);
  url.pathname = `${url.pathname.replace(/\/+$/, "")}/search`;
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  return url;
}

async function fetchResults(query: string): Promise<GeocodingResult[]> {
  await waitForRequestSlot();

  let response: Response;
  try {
    response = await fetch(buildSearchUrl(query), {
      headers: { "User-Agent": env.NOMINATIM_USER_AGENT },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new AppError(
      503,
      "GEOCODING_UNAVAILABLE",
      "El servicio de búsqueda de direcciones no está disponible",
    );
  }

  if (!response.ok) {
    throw new AppError(
      502,
      "GEOCODING_UPSTREAM_ERROR",
      "No se pudo completar la búsqueda de direcciones",
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new AppError(
      502,
      "GEOCODING_INVALID_RESPONSE",
      "El servicio de direcciones devolvió una respuesta inválida",
    );
  }

  const parsed = nominatimResultsSchema.safeParse(payload);
  if (!parsed.success) {
    throw new AppError(
      502,
      "GEOCODING_INVALID_RESPONSE",
      "El servicio de direcciones devolvió una respuesta inválida",
    );
  }

  return parsed.data.slice(0, 5).map((result) => ({
    displayName: result.display_name,
    latitude: result.lat,
    longitude: result.lon,
    osmType: result.osm_type,
    osmId: result.osm_id,
  }));
}

export async function searchNominatim(
  query: string,
): Promise<GeocodingResult[]> {
  const now = Date.now();
  const cached = cache.get(query);
  if (cached && cached.expiresAt > now) return cached.results;
  if (cached) cache.delete(query);

  const results = await fetchResults(query);
  const cacheTime = Date.now();
  for (const [key, entry] of cache) {
    if (entry.expiresAt <= cacheTime) cache.delete(key);
  }
  cache.set(query, { expiresAt: cacheTime + CACHE_TTL_MS, results });
  return results;
}
