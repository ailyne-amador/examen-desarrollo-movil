jest.mock("../../src/config/env", () => ({
  env: {
    CORS_ORIGIN: "http://localhost:8081",
    JWT_ACCESS_SECRET: "phase8-access-secret-0123456789-abcdefgh",
    JWT_REFRESH_SECRET: "phase8-refresh-secret-0123456789-abcdefgh",
    NOMINATIM_BASE_URL: "https://nominatim.openstreetmap.org",
    NOMINATIM_USER_AGENT: "eventos-app-tests/1.0 (contact: tests@example.com)",
  },
}));
jest.mock("../../src/lib/prisma", () => ({
  prisma: { user: { findUnique: jest.fn().mockResolvedValue(null) } },
}));
jest.mock("../../src/lib/password", () => ({
  hashPassword: jest.fn().mockResolvedValue("test-hash"),
  verifyPassword: jest.fn().mockResolvedValue(false),
}));

import request from "supertest";
import { app } from "../../src/app";

describe("límite de intentos de login", () => {
  it("bloquea el décimo intento en registro, login y refresh", async () => {
    const endpoints = [
      { path: "/api/v1/auth/register", body: {}, status: 400 },
      {
        path: "/api/v1/auth/login",
        body: { email: "nadie@example.com", password: "ClaveSegura123" },
        status: 401,
      },
      { path: "/api/v1/auth/refresh", body: {}, status: 400 },
    ];

    for (const endpoint of endpoints) {
      for (let attempt = 1; attempt <= 10; attempt += 1) {
        const response = await request(app)
          .post(endpoint.path)
          .send(endpoint.body);

        expect(response.status).toBe(attempt < 10 ? endpoint.status : 429);
        if (attempt === 10) {
          expect(response.body).toEqual({
            error: {
              code: "RATE_LIMITED",
              message: "Demasiadas solicitudes",
            },
          });
        }
      }
    }
  });
});
