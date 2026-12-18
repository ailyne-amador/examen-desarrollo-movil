import type { RequestHandler } from "express";
import { loginUser, registerUser, type AuthResult } from "./auth.service";
import type { LoginInput, RegisterInput } from "./auth.schemas";

export const registerController: RequestHandler<
  Record<string, string>,
  AuthResult,
  RegisterInput
> = async (request, response) => {
  response.status(201).json(await registerUser(request.body));
};

export const loginController: RequestHandler<
  Record<string, string>,
  AuthResult,
  LoginInput
> = async (request, response) => {
  response.status(200).json(await loginUser(request.body));
};
