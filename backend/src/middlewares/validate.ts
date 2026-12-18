import type { RequestHandler } from "express";
import { z } from "zod";
import { AppError } from "../utils/app-error";

type RequestPart = "body" | "params" | "query";

function validatePart(schema: z.ZodType, part: RequestPart): RequestHandler {
  return (request, response, next) => {
    const result = schema.safeParse(request[part]);

    if (!result.success) {
      next(
        new AppError(
          400,
          "VALIDATION_ERROR",
          "Datos inválidos",
          result.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        ),
      );
      return;
    }

    if (part === "body") {
      request.body = result.data;
    } else {
      response.locals[part === "query" ? "validatedQuery" : "validatedParams"] =
        result.data;
    }

    next();
  };
}

export function validateBody(schema: z.ZodType): RequestHandler {
  return validatePart(schema, "body");
}

export function validateParams(schema: z.ZodType): RequestHandler {
  return validatePart(schema, "params");
}

export function validateQuery(schema: z.ZodType): RequestHandler {
  return validatePart(schema, "query");
}
