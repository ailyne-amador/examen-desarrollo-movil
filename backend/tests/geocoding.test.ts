jest.mock("../src/lib/prisma", () => ({ prisma: {} }));
jest.mock("../src/config/env", () => ({
  env: {
    CORS_ORIGIN: "http://localhost:8081",
    JWT_ACCESS_SECRET: "phase7-access-secret-0123456789-abcdefgh",
    JWT_REFRESH_SECRET: "phase7-refresh-secret-0123456789-abcdefgh",
    NOMINATIM_BASE_URL: "https://nominatim.openstreetmap.org",
    NOMINATIM_USER_AGENT: "eventos-app-tests/1.0 (contact: tests@example.com)",
  },
}));

import request from "supertest";
import { app } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";
import { searchNominatim } from "../src/modules/geocoding/nominatim.client";

const SEARCH_PATH = "/api/v1/geocoding/search";
const PLACE = {
  display_name: "Plaza de Armas, Santiago, Chile",
  lat: "-33.4372",
  lon: "-70.6506",
  osm_type: "way",
  osm_id: 123456,
};

let clock = 0;
let fetchMock: jest.SpyInstance;

function upstreamResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

function respondOnce(body: unknown, status = 200) {
  fetchMock.mockImplementationOnce(async () => {
    clock += 1000;
    return upstreamResponse(body, status);
  });
}

function authorization() {
  return `Bearer ${signAccessToken("test-user")}`;
}

beforeEach(() => {
  jest.spyOn(Date, "now").mockImplementation(() => clock);
  fetchMock = jest.spyOn(globalThis, "fetch").mockImplementation(async () => {
    throw new Error("Nominatim inesperado en esta prueba");
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("búsqueda de direcciones", () => {
  it("requiere autenticación y valida el largo de q", async () => {
    const anonymous = await request(app).get(SEARCH_PATH).query({ q: "abc" });
    const tooShort = await request(app)
      .get(SEARCH_PATH)
      .query({ q: "ab" })
      .set("Authorization", authorization());
    const tooLong = await request(app)
      .get(SEARCH_PATH)
      .query({ q: "a".repeat(201) })
      .set("Authorization", authorization());

    expect(anonymous.status).toBe(401);
    expect(tooShort.status).toBe(400);
    expect(tooLong.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("mapea resultados y usa el destino configurado con User-Agent", async () => {
    respondOnce([PLACE]);
    const query =
      "https://evil.example/places?q=' OR 1=1 -- <script>alert(1)</script>";
    const response = await request(app)
      .get(SEARCH_PATH)
      .query({ q: query })
      .set("Authorization", authorization());

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      results: [
        {
          displayName: PLACE.display_name,
          latitude: -33.4372,
          longitude: -70.6506,
          osmType: "way",
          osmId: "123456",
        },
      ],
    });

    const [target, options] = fetchMock.mock.calls[0] as [URL, RequestInit];
    const url = new URL(String(target));
    expect(url.origin).toBe("https://nominatim.openstreetmap.org");
    expect(url.pathname).toBe("/search");
    expect(url.searchParams.get("q")).toBe(query);
    expect(url.searchParams.get("format")).toBe("jsonv2");
    expect(url.searchParams.get("limit")).toBe("5");
    expect(new Headers(options.headers).get("User-Agent")).toBe(
      "eventos-app-tests/1.0 (contact: tests@example.com)",
    );
  });

  it("responde con una lista vacía si no hay resultados", async () => {
    respondOnce([]);
    const response = await request(app)
      .get(SEARCH_PATH)
      .query({ q: "abc" })
      .set("Authorization", authorization());

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ results: [] });
  });

  it("cachea búsquedas repetidas", async () => {
    respondOnce([PLACE]);
    const first = await request(app)
      .get(SEARCH_PATH)
      .query({ q: "búsqueda cacheada" })
      .set("Authorization", authorization());
    const second = await request(app)
      .get(SEARCH_PATH)
      .query({ q: "búsqueda cacheada" })
      .set("Authorization", authorization());

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("traduce fallos de red a un error 503 sin filtrar detalles", async () => {
    fetchMock.mockImplementationOnce(async () => {
      clock += 1000;
      throw new Error("detalle interno del upstream");
    });
    const response = await request(app)
      .get(SEARCH_PATH)
      .query({ q: "dirección real" })
      .set("Authorization", authorization());

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe("GEOCODING_UNAVAILABLE");
    expect(JSON.stringify(response.body)).not.toContain(
      "detalle interno del upstream",
    );
  });

  it("devuelve 503 cuando vence el timeout del servicio", async () => {
    jest.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort());
    fetchMock.mockImplementationOnce(async (_input, options) => {
      clock += 1000;
      if (options?.signal?.aborted) throw options.signal.reason;
      return upstreamResponse([]);
    });
    const response = await request(app)
      .get(SEARCH_PATH)
      .query({ q: "dirección lenta" })
      .set("Authorization", authorization());

    expect(AbortSignal.timeout).toHaveBeenCalledWith(10_000);
    expect(response.status).toBe(503);
  });

  it("traduce respuestas HTTP fallidas a un error 502", async () => {
    respondOnce({ error: "upstream error" }, 500);
    const response = await request(app)
      .get(SEARCH_PATH)
      .query({ q: "otra dirección" })
      .set("Authorization", authorization());

    expect(response.status).toBe(502);
    expect(response.body.error.code).toBe("GEOCODING_UPSTREAM_ERROR");
  });

  it("espacia las solicitudes al servicio por al menos un segundo", async () => {
    jest.spyOn(Date, "now").mockRestore();
    jest.useFakeTimers({ now: clock });
    jest.setSystemTime(clock + 10_000);
    fetchMock.mockImplementation(async () => upstreamResponse([]));

    await searchNominatim("límite uno");
    const second = searchNominatim("límite dos");
    await jest.advanceTimersByTimeAsync(999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    await second;
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("vuelve a consultar cuando vence el TTL de la caché", async () => {
    jest.spyOn(Date, "now").mockRestore();
    jest.useFakeTimers({ now: clock });
    jest.setSystemTime(clock + 20_000);
    respondOnce([PLACE]);
    await searchNominatim("consulta con expiración");

    await jest.advanceTimersByTimeAsync(60 * 60 * 1000 + 1);
    respondOnce([]);
    const results = await searchNominatim("consulta con expiración");

    expect(results).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
