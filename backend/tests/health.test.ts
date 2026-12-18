jest.mock("../src/lib/prisma", () => ({
  prisma: { $queryRaw: jest.fn() },
}));
jest.mock("../src/config/env", () => ({
  env: {
    CORS_ORIGIN: "http://localhost:8081",
    JWT_ACCESS_SECRET: "phase4-test-secret-0123456789-abcdefgh",
    JWT_REFRESH_SECRET: "phase5-refresh-secret-0123456789-abcdefgh",
  },
}));

import request from "supertest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";

const queryRaw = prisma.$queryRaw as jest.Mock;

describe("GET /api/v1/health", () => {
  beforeEach(() => queryRaw.mockReset());

  it("responde 200 cuando la API y la base de datos están disponibles", async () => {
    queryRaw.mockResolvedValue([]);

    await request(app)
      .get("/api/v1/health")
      .expect(200)
      .expect({ status: "ok", database: "ok" });
  });

  it("responde 503 sin exponer detalles cuando la base de datos falla", async () => {
    queryRaw.mockRejectedValue(new Error("connection failed"));

    await request(app)
      .get("/api/v1/health")
      .expect(503)
      .expect({ status: "error", database: "error" });
  });

  it("responde con el formato de error uniforme para rutas inexistentes", async () => {
    await request(app)
      .get("/api/v1/no-existe")
      .expect(404)
      .expect({
        error: {
          code: "NOT_FOUND",
          message: "Ruta no encontrada",
        },
      });
  });
});
