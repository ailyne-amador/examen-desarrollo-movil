jest.mock("../../src/config/env", () => ({
  env: {
    JWT_ACCESS_SECRET: "phase8-access-secret-0123456789-abcdefgh",
    JWT_REFRESH_SECRET: "phase8-refresh-secret-0123456789-abcdefgh",
  },
}));

import jwt from "jsonwebtoken";
import { signAccessToken, verifyAccessToken } from "../../src/lib/tokens";

const ACCESS_SECRET = "phase8-access-secret-0123456789-abcdefgh";
const USER_ID = "00000000-0000-4000-8000-000000000001";

describe("validación de access JWT", () => {
  it("rechaza un payload manipulado", () => {
    const [header, , signature] = signAccessToken(USER_ID).split(".");
    const payload = Buffer.from(
      JSON.stringify({ typ: "access", sub: "otro-usuario" }),
    ).toString("base64url");

    expect(() =>
      verifyAccessToken(`${header}.${payload}.${signature}`),
    ).toThrow();
  });

  it("rechaza tokens firmados con otro secreto", () => {
    const token = jwt.sign({ typ: "access" }, "otro-secreto-de-pruebas", {
      algorithm: "HS256",
      subject: USER_ID,
      expiresIn: "15m",
    });

    expect(() => verifyAccessToken(token)).toThrow();
  });

  it("rechaza un access token expirado", () => {
    const token = jwt.sign({ typ: "access" }, ACCESS_SECRET, {
      algorithm: "HS256",
      subject: USER_ID,
      expiresIn: -1,
    });

    expect(() => verifyAccessToken(token)).toThrow();
  });

  it("rechaza tokens sin firma con alg none", () => {
    const header = Buffer.from(
      JSON.stringify({ alg: "none", typ: "JWT" }),
    ).toString("base64url");
    const payload = Buffer.from(
      JSON.stringify({
        typ: "access",
        sub: USER_ID,
        exp: Math.floor(Date.now() / 1000) + 60,
      }),
    ).toString("base64url");

    expect(() => verifyAccessToken(`${header}.${payload}.`)).toThrow();
  });
});
