jest.mock("../src/lib/prisma", () => ({
  prisma: jest.requireActual("./setup/database").testPrisma,
}));
jest.mock("../src/config/env", () => ({
  env: {
    CORS_ORIGIN: "http://localhost:8081",
    JWT_ACCESS_SECRET: "phase4-test-secret-0123456789-abcdefgh",
    JWT_REFRESH_SECRET: "phase5-refresh-secret-0123456789-abcdefgh",
  },
}));

import { createHash } from "node:crypto";
import jwt from "jsonwebtoken";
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
const TEST_REFRESH_SECRET = "phase5-refresh-secret-0123456789-abcdefgh";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

async function createTestSession() {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({ name: USER.name, email: USER.email, password: PASSWORD })
    .expect(201);

  return response.body as {
    user: { id: string; email: string; name: string };
    accessToken: string;
    refreshToken: string;
  };
}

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
    expect(response.body).toHaveProperty("refreshToken", expect.any(String));
    const savedRefreshToken = await testPrisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(response.body.refreshToken) },
    });
    expect(savedRefreshToken?.userId).toBe(savedUser?.id);
    expect(savedRefreshToken?.tokenHash).not.toBe(response.body.refreshToken);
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
    expect(response.body).toHaveProperty("refreshToken", expect.any(String));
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

  it("rotates refresh tokens and revokes the family when a token is reused", async () => {
    const session = await createTestSession();
    const rotated = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: session.refreshToken })
      .expect(200);

    expect(rotated.body.accessToken).toEqual(expect.any(String));
    expect(rotated.body.refreshToken).not.toBe(session.refreshToken);

    const oldToken = await testPrisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(session.refreshToken) },
    });
    const newToken = await testPrisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(rotated.body.refreshToken) },
    });

    expect(oldToken).not.toBeNull();
    expect(newToken).not.toBeNull();
    expect(oldToken?.familyId).toBe(newToken?.familyId);
    expect(oldToken?.revokedAt).not.toBeNull();
    expect(newToken?.revokedAt).toBeNull();

    await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: session.refreshToken })
      .expect(401);

    const familyTokens = await testPrisma.refreshToken.findMany({
      where: { userId: session.user.id },
    });
    expect(familyTokens).toHaveLength(2);
    expect(familyTokens.every((token) => token.revokedAt !== null)).toBe(true);
    await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: rotated.body.refreshToken })
      .expect(401);
  });

  it("rejects expired refresh tokens and invalid refresh payloads", async () => {
    await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: "" })
      .expect(400);

    const expiredToken = jwt.sign(
      { typ: "refresh", familyId: "00000000-0000-4000-8000-000000000002" },
      TEST_REFRESH_SECRET,
      {
        algorithm: "HS256",
        subject: "00000000-0000-4000-8000-000000000001",
        jwtid: "expired-refresh-token",
        expiresIn: -1,
      },
    );

    await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: expiredToken })
      .expect(401);
  });

  it("protects /auth/me and rejects access/refresh token swapping", async () => {
    const session = await createTestSession();

    await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${session.accessToken}`)
      .expect(200)
      .expect({ user: session.user });

    await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${session.refreshToken}`)
      .expect(401);
    await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: session.accessToken })
      .expect(401);
    await request(app).get("/api/v1/auth/me").expect(401);
  });

  it("logs out by revoking the refresh-token family", async () => {
    const session = await createTestSession();
    const rotated = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: session.refreshToken })
      .expect(200);

    await request(app)
      .post("/api/v1/auth/logout")
      .send({ refreshToken: rotated.body.refreshToken })
      .expect(204);

    const familyTokens = await testPrisma.refreshToken.findMany({
      where: { userId: session.user.id },
    });
    expect(familyTokens).toHaveLength(2);
    expect(familyTokens.every((token) => token.revokedAt !== null)).toBe(true);
    await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: rotated.body.refreshToken })
      .expect(401);
  });
});
