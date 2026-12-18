import request from "supertest";
import { app } from "../src/app";

describe("GET /api/v1/health", () => {
  it("responde 200 cuando la API está disponible", async () => {
    await request(app)
      .get("/api/v1/health")
      .expect(200)
      .expect({ status: "ok" });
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
