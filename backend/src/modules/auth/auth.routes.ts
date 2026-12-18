import { Router } from "express";
import { validateBody } from "../../middlewares/validate";
import { loginController, registerController } from "./auth.controller";
import { loginSchema, registerSchema } from "./auth.schemas";

export const authRouter = Router();

authRouter.post(
  "/auth/register",
  validateBody(registerSchema),
  registerController,
);
authRouter.post("/auth/login", validateBody(loginSchema), loginController);
