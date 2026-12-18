import { hashPassword, verifyPassword } from "../../lib/password";
import { signAccessToken } from "../../lib/tokens";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import type { LoginInput, RegisterInput } from "./auth.schemas";

export type AuthResult = {
  user: {
    id: string;
    email: string;
    name: string;
  };
  accessToken: string;
};

const DUMMY_PASSWORD = "not-a-real-user-password";
let dummyPasswordHash: Promise<string> | undefined;

async function getDummyPasswordHash(): Promise<string> {
  dummyPasswordHash ??= hashPassword(DUMMY_PASSWORD);
  return dummyPasswordHash;
}

export async function registerUser(
  input: RegisterInput,
): Promise<AuthResult> {
  const passwordHash = await hashPassword(input.password);

  try {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
      },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      accessToken: signAccessToken(user.id),
    };
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "P2002"
    ) {
      throw new AppError(
        409,
        "EMAIL_ALREADY_REGISTERED",
        "El correo ya está registrado",
      );
    }

    throw error;
  }
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });
  const hash = user?.passwordHash ?? (await getDummyPasswordHash());
  const passwordIsValid = await verifyPassword(hash, input.password);

  if (!user || !passwordIsValid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Credenciales incorrectas");
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    accessToken: signAccessToken(user.id),
  };
}
