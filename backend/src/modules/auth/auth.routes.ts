import { Router } from "express";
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
  validateBody(registerSchema),
  registerController,
);
authRouter.post("/auth/login", validateBody(loginSchema), loginController);
authRouter.post(
  "/auth/refresh",
  validateBody(refreshTokenSchema),
  refreshController,
);
authRouter.post(
  "/auth/logout",
  validateBody(refreshTokenSchema),
  logoutController,
);
authRouter.get("/auth/me", requireAuth, meController);
