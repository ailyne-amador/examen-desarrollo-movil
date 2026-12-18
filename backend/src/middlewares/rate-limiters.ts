import { rateLimit } from "express-rate-limit";

const WINDOW_MS = 15 * 60 * 1000;
const AUTH_LIMIT = 9;
const API_LIMIT = 100;

function createAuthRateLimiter() {
  return rateLimit({
    windowMs: WINDOW_MS,
    limit: AUTH_LIMIT,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "Demasiadas solicitudes",
        },
      });
    },
  });
}

export const apiRateLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: API_LIMIT,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: "RATE_LIMITED",
        message: "Demasiadas solicitudes",
      },
    });
  },
});

export const loginRateLimiter = createAuthRateLimiter();
export const registerRateLimiter = createAuthRateLimiter();
export const refreshRateLimiter = createAuthRateLimiter();
