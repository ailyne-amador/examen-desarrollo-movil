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

import type { Request, Response } from "express";
import request from "supertest";
import { app } from "../../src/app";
import { errorHandler } from "../../src/middlewares/error-handler";

const ALLOWED_ORIGIN = "http://localhost:8081";

describe("hardening HTTP", () => {
  it("añade cabeceras Helmet y elimina X-Powered-By", async () => {
    const response = await request(app).get("/api/v1/no-existe").expect(404);

    expect(response.headers["x-powered-by"]).toBeUndefined();
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["content-security-policy"]).toBeDefined();
  });

  it("permite solo el origen CORS configurado", async () => {
    const allowed = await request(app)
      .options("/api/v1/events")
      .set("Origin", ALLOWED_ORIGIN)
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "authorization,content-type")
      .expect(204);
    const denied = await request(app)
      .get("/api/v1/no-existe")
      .set("Origin", "https://untrusted.example")
      .expect(404);

    expect(allowed.headers["access-control-allow-origin"]).toBe(ALLOWED_ORIGIN);
    expect(allowed.headers["access-control-allow-methods"]).toContain("POST");
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("responde 413 cuando el cuerpo supera 10 KB", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({ value: "x".repeat(11 * 1024) })
      .expect(413);

    expect(response.body).toEqual({
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "El cuerpo de la solicitud supera el tamaño permitido",
      },
    });
  });

  it("no expone errores internos en la respuesta", () => {
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as unknown as Response;
    const internalError = new Error("detalle interno con credenciales");

    errorHandler(internalError, {} as Request, response, jest.fn());

    expect(response.status).toHaveBeenCalledWith(500);
    const body = (response.json as jest.Mock).mock.calls[0][0];
    expect(body).toEqual({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Error interno del servidor",
      },
    });
    expect(JSON.stringify(body)).not.toContain("credenciales");
  });
});
