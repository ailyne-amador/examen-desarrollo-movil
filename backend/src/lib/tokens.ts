import jwt, { JsonWebTokenError, type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env";

export type AccessTokenPayload = JwtPayload & {
  typ: "access";
  sub: string;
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
