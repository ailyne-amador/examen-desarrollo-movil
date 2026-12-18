import type { RequestHandler } from "express";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  refreshSession,
  registerUser,
  type AuthResult,
  type PublicUser,
  type TokenPair,
} from "./auth.service";
import type {
  LoginInput,
  RefreshTokenInput,
  RegisterInput,
} from "./auth.schemas";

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

export const refreshController: RequestHandler<
  Record<string, string>,
  TokenPair,
  RefreshTokenInput
> = async (request, response) => {
  response.status(200).json(await refreshSession(request.body.refreshToken));
};

export const logoutController: RequestHandler<
  Record<string, string>,
  void,
  RefreshTokenInput
> = async (request, response) => {
  await logoutUser(request.body.refreshToken);
  response.status(204).end();
};

export const meController: RequestHandler<
  Record<string, string>,
  { user: PublicUser }
> = async (_request, response) => {
  response.status(200).json(await getCurrentUser(response.locals.userId));
};
