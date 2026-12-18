jest.mock("../src/config/env", () => ({
  env: {
    CORS_ORIGIN: "http://localhost:8081",
    JWT_ACCESS_SECRET: "phase4-test-secret-0123456789-abcdefgh",
    JWT_REFRESH_SECRET: "phase5-refresh-secret-0123456789-abcdefgh",
  },
}));

import jwt from "jsonwebtoken";
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "../src/lib/tokens";

const USER_ID = "00000000-0000-4000-8000-000000000001";
const REFRESH_SECRET = "phase5-refresh-secret-0123456789-abcdefgh";
const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;

describe("access tokens", () => {
  it("signs a 15-minute JWT with the access type and user subject", () => {
    const payload = verifyAccessToken(signAccessToken(USER_ID));

    expect(payload.typ).toBe("access");
    expect(payload.sub).toBe(USER_ID);
    expect(payload.exp! - payload.iat!).toBe(15 * 60);
  });

  it("rejects refresh tokens as access tokens", () => {
    expect(() => verifyAccessToken(signRefreshToken(USER_ID).token)).toThrow();
  });
});

describe("refresh tokens", () => {
  it("signs a 30-day JWT with its family and unique token id", () => {
    const signedToken = signRefreshToken(USER_ID);
    const payload = verifyRefreshToken(signedToken.token);

    expect(payload.typ).toBe("refresh");
    expect(payload.sub).toBe(USER_ID);
    expect(payload.familyId).toBe(signedToken.familyId);
    expect(payload.jti).toEqual(expect.any(String));
    expect(payload.exp! - payload.iat!).toBe(REFRESH_TTL_SECONDS);
    expect(signedToken.expiresAt).toEqual(new Date(payload.exp! * 1000));
  });

  it("rejects access tokens as refresh tokens", () => {
    expect(() => verifyRefreshToken(signAccessToken(USER_ID))).toThrow();
  });

  it("rejects expired refresh tokens", () => {
    const token = jwt.sign(
      { typ: "refresh", familyId: "00000000-0000-4000-8000-000000000002" },
      REFRESH_SECRET,
      {
        algorithm: "HS256",
        subject: USER_ID,
        jwtid: "expired-refresh-token",
        expiresIn: -1,
      },
    );

    expect(() => verifyRefreshToken(token)).toThrow();
  });
});
