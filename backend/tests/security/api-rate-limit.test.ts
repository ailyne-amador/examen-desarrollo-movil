jest.mock("../../src/config/env", () => ({
  env: {
    CORS_ORIGIN: "http://localhost:8081",
    JWT_ACCESS_SECRET: "phase8-access-secret-0123456789-abcdefgh",
    JWT_REFRESH_SECRET: "phase8-refresh-secret-0123456789-abcdefgh",
    NOMINATIM_BASE_URL: "https://nominatim.openstreetmap.org",
    NOMINATIM_USER_AGENT: "eventos-app-tests/1.0 (contact: tests@example.com)",
  },
}));
jest.mock("../../src/lib/prisma", () => ({ prisma: {} }));

import request from "supertest";
import { app } from "../../src/app";

describe("límite general de solicitudes", () => {
  it("responde 429 después de 100 solicitudes en 15 minutos", async () => {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      await request(app).get("/api/v1/no-existe").expect(404);
    }

    await request(app)
      .get("/api/v1/no-existe")
      .expect(429)
      .expect({
        error: {
          code: "RATE_LIMITED",
          message: "Demasiadas solicitudes",
        },
      });
  });
});
