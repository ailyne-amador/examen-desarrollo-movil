jest.mock("../src/config/env", () => ({
  env: { JWT_ACCESS_SECRET: "phase4-test-secret-0123456789-abcdefgh" },
}));

import jwt from "jsonwebtoken";
import {
  signAccessToken,
  verifyAccessToken,
} from "../src/lib/tokens";

const USER_ID = "00000000-0000-4000-8000-000000000001";
const TEST_SECRET = "phase4-test-secret-0123456789-abcdefgh";

describe("access tokens", () => {
  it("signs a 15-minute JWT with the access type and user subject", () => {
    const payload = verifyAccessToken(signAccessToken(USER_ID));

    expect(payload.typ).toBe("access");
    expect(payload.sub).toBe(USER_ID);
    expect(payload.exp! - payload.iat!).toBe(15 * 60);
  });

  it("rejects tokens with a different type", () => {
    const token = jwt.sign({ typ: "refresh" }, TEST_SECRET, {
      algorithm: "HS256",
      subject: USER_ID,
      expiresIn: "15m",
    });

    expect(() => verifyAccessToken(token)).toThrow();
  });
});
