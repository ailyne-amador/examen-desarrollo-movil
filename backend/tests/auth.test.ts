jest.mock("../src/lib/prisma", () => ({
  prisma: jest.requireActual("./setup/database").testPrisma,
}));
jest.mock("../src/config/env", () => ({
  env: { JWT_ACCESS_SECRET: "phase4-test-secret-0123456789-abcdefgh" },
}));

import request from "supertest";
import { app } from "../src/app";
import { hashPassword } from "../src/lib/password";
import {
  cleanTestDatabase,
  disconnectTestDatabase,
  prepareTestDatabase,
  testPrisma,
} from "./setup/database";

const USER = {
  email: "ana@example.com",
  name: "Ana",
};
const PASSWORD = "ContraseñaSegura123";

describe("auth endpoints", () => {
  beforeAll(async () => {
    await prepareTestDatabase();
  });

  beforeEach(async () => {
    await cleanTestDatabase();
  });

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  it("registra al usuario, normaliza el email y no expone el hash", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: " Ana ",
        email: " ANA@EXAMPLE.COM ",
        password: PASSWORD,
      })
      .expect(201);
    const savedUser = await testPrisma.user.findUnique({
      where: { email: USER.email },
    });

    expect(response.body.user).toEqual({
      id: savedUser?.id,
      ...USER,
    });
    expect(response.body).toHaveProperty("accessToken", expect.any(String));
    expect(response.body.user).not.toHaveProperty("passwordHash");
    expect(savedUser?.passwordHash).toMatch(/^\$argon2id\$/);
    expect(savedUser?.passwordHash).not.toBe(PASSWORD);
  });

  it("rechaza una solicitud de registro inválida sin crear usuario", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({ name: " ", email: "no-es-correo", password: "corta" })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(await testPrisma.user.count()).toBe(0);
  });

  it("responde 409 cuando el email ya está registrado", async () => {
    await request(app)
      .post("/api/v1/auth/register")
      .send({ name: USER.name, email: USER.email, password: PASSWORD })
      .expect(201);

    await request(app)
      .post("/api/v1/auth/register")
      .send({ name: USER.name, email: "ANA@EXAMPLE.COM", password: PASSWORD })
      .expect(409)
      .expect({
        error: {
          code: "EMAIL_ALREADY_REGISTERED",
          message: "El correo ya está registrado",
        },
      });
  });

  it("inicia sesión y devuelve solo los datos públicos del usuario", async () => {
    const passwordHash = await hashPassword(PASSWORD);
    const savedUser = await testPrisma.user.create({
      data: { ...USER, passwordHash },
    });

    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: " ANA@EXAMPLE.COM ", password: PASSWORD })
      .expect(200);

    expect(response.body.user).toEqual({
      id: savedUser.id,
      ...USER,
    });
    expect(response.body).toHaveProperty("accessToken", expect.any(String));
    expect(response.body.user).not.toHaveProperty("passwordHash");
  });

  it("usa el mismo error para un usuario inexistente y una contraseña errónea", async () => {
    const passwordHash = await hashPassword(PASSWORD);
    await testPrisma.user.create({
      data: { ...USER, passwordHash },
    });

    const missingUser = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "nadie@example.com", password: PASSWORD })
      .expect(401);
    const wrongPassword = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: USER.email, password: "ClaveIncorrecta123" })
      .expect(401);

    expect(missingUser.body).toEqual(wrongPassword.body);
  });
});
