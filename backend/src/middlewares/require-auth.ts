import type { RequestHandler } from "express";
import { verifyAccessToken } from "../lib/tokens";
import { AppError } from "../utils/app-error";

export const requireAuth: RequestHandler = (request, response, next) => {
  const token = /^Bearer\s+(\S+)$/i.exec(
    request.get("authorization") ?? "",
  )?.[1];

  if (!token) {
    next(new AppError(401, "UNAUTHORIZED", "Autenticación requerida"));
    return;
  }

  try {
    response.locals.userId = verifyAccessToken(token).sub;
  } catch {
    next(new AppError(401, "UNAUTHORIZED", "Autenticación requerida"));
    return;
  }

  next();
};
