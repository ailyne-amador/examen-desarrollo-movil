import { createHash, randomUUID } from "node:crypto";
import jwt, { JsonWebTokenError, type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env";

const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

export type AccessTokenPayload = JwtPayload & {
  typ: "access";
  sub: string;
};

export type RefreshTokenPayload = JwtPayload & {
  typ: "refresh";
  sub: string;
  jti: string;
  familyId: string;
};

export type SignedRefreshToken = {
  token: string;
  familyId: string;
  expiresAt: Date;
};

export function signAccessToken(userId: string): string {
  return jwt.sign({ typ: "access" }, env.JWT_ACCESS_SECRET, {
    algorithm: "HS256",
    subject: userId,
    expiresIn: "15m",
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ["HS256"],
  });

  if (
    typeof payload === "string" ||
    payload.typ !== "access" ||
    typeof payload.sub !== "string"
  ) {
    throw new JsonWebTokenError("Invalid access token");
  }

  return payload as AccessTokenPayload;
}

export function signRefreshToken(
  userId: string,
  familyId: string = randomUUID(),
): SignedRefreshToken {
  const issuedAt = Math.floor(Date.now() / 1000);
  const token = jwt.sign(
    { typ: "refresh", familyId, iat: issuedAt },
    env.JWT_REFRESH_SECRET,
    {
      algorithm: "HS256",
      subject: userId,
      jwtid: randomUUID(),
      expiresIn: REFRESH_TOKEN_TTL_SECONDS,
    },
  );

  return {
    token,
    familyId,
    expiresAt: new Date((issuedAt + REFRESH_TOKEN_TTL_SECONDS) * 1000),
  };
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const payload = jwt.verify(token, env.JWT_REFRESH_SECRET, {
    algorithms: ["HS256"],
  });

  if (
    typeof payload === "string" ||
    payload.typ !== "refresh" ||
    typeof payload.sub !== "string" ||
    typeof payload.jti !== "string" ||
    typeof payload.familyId !== "string"
  ) {
    throw new JsonWebTokenError("Invalid refresh token");
  }

  return payload as RefreshTokenPayload;
}

export function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
