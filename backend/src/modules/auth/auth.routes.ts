import { Router } from "express";
import {
  loginRateLimiter,
  refreshRateLimiter,
  registerRateLimiter,
} from "../../middlewares/rate-limiters";
import { requireAuth } from "../../middlewares/require-auth";
import { validateBody } from "../../middlewares/validate";
import {
  loginController,
  logoutController,
  meController,
  refreshController,
  registerController,
} from "./auth.controller";
import {
  loginSchema,
  refreshTokenSchema,
  registerSchema,
} from "./auth.schemas";

export const authRouter = Router();

authRouter.post(
  "/auth/register",
  registerRateLimiter,
  validateBody(registerSchema),
  registerController,
);
authRouter.post(
  "/auth/login",
  loginRateLimiter,
  validateBody(loginSchema),
  loginController,
);
authRouter.post(
  "/auth/refresh",
  refreshRateLimiter,
  validateBody(refreshTokenSchema),
  refreshController,
);
authRouter.post(
  "/auth/logout",
  validateBody(refreshTokenSchema),
  logoutController,
);
authRouter.get("/auth/me", requireAuth, meController);
