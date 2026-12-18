import { hashPassword, verifyPassword } from "../../lib/password";
import {
  hashRefreshToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  type RefreshTokenPayload,
} from "../../lib/tokens";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import type { LoginInput, RegisterInput } from "./auth.schemas";

export type PublicUser = {
  id: string;
  email: string;
  name: string;
};

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
};

export type AuthResult = {
  user: PublicUser;
} & TokenPair;

const DUMMY_PASSWORD = "not-a-real-user-password";
let dummyPasswordHash: Promise<string> | undefined;

type RefreshTokenStore = Pick<typeof prisma, "refreshToken">;

async function getDummyPasswordHash(): Promise<string> {
  dummyPasswordHash ??= hashPassword(DUMMY_PASSWORD);
  return dummyPasswordHash;
}

function readRefreshToken(token: string): RefreshTokenPayload {
  try {
    return verifyRefreshToken(token);
  } catch {
    throw new AppError(
      401,
      "INVALID_REFRESH_TOKEN",
      "Refresh token inválido o expirado",
    );
  }
}

async function persistRefreshToken(
  store: RefreshTokenStore,
  userId: string,
  familyId?: string,
): Promise<string> {
  const signedToken = signRefreshToken(userId, familyId);

  await store.refreshToken.create({
    data: {
      userId,
      familyId: signedToken.familyId,
      tokenHash: hashRefreshToken(signedToken.token),
      expiresAt: signedToken.expiresAt,
    },
  });

  return signedToken.token;
}

async function revokeRefreshFamily(
  store: RefreshTokenStore,
  userId: string,
  familyId: string,
  revokedAt: Date,
): Promise<void> {
  await store.refreshToken.updateMany({
    where: { userId, familyId, revokedAt: null },
    data: { revokedAt },
  });
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const passwordHash = await hashPassword(input.password);

  try {
    const { user, accessToken, refreshToken } = await prisma.$transaction(
      async (transaction) => {
        const user = await transaction.user.create({
          data: {
            name: input.name,
            email: input.email,
            passwordHash,
          },
        });
        const accessToken = signAccessToken(user.id);
        const refreshToken = await persistRefreshToken(transaction, user.id);

        return { user, accessToken, refreshToken };
      },
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      accessToken,
      refreshToken,
    };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") {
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

  const accessToken = signAccessToken(user.id);
  const refreshToken = await persistRefreshToken(prisma, user.id);

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    accessToken,
    refreshToken,
  };
}

export async function refreshSession(token: string): Promise<TokenPair> {
  const payload = readRefreshToken(token);
  const tokenHash = hashRefreshToken(token);

  const rotated = await prisma.$transaction(async (transaction) => {
    const storedToken = await transaction.refreshToken.findUnique({
      where: { tokenHash },
    });

    if (
      !storedToken ||
      storedToken.userId !== payload.sub ||
      storedToken.familyId !== payload.familyId
    ) {
      return null;
    }

    const now = new Date();

    if (storedToken.revokedAt) {
      await revokeRefreshFamily(
        transaction,
        storedToken.userId,
        storedToken.familyId,
        now,
      );
      return null;
    }

    if (storedToken.expiresAt.getTime() <= now.getTime()) {
      return null;
    }

    const { count } = await transaction.refreshToken.updateMany({
      where: { id: storedToken.id, revokedAt: null },
      data: { revokedAt: now },
    });

    if (count !== 1) {
      await revokeRefreshFamily(
        transaction,
        storedToken.userId,
        storedToken.familyId,
        now,
      );
      return null;
    }

    const accessToken = signAccessToken(storedToken.userId);
    const refreshToken = await persistRefreshToken(
      transaction,
      storedToken.userId,
      storedToken.familyId,
    );

    return { accessToken, refreshToken };
  });

  if (!rotated) {
    throw new AppError(
      401,
      "INVALID_REFRESH_TOKEN",
      "Refresh token inválido o expirado",
    );
  }

  return rotated;
}

export async function logoutUser(token: string): Promise<void> {
  const payload = readRefreshToken(token);

  await revokeRefreshFamily(prisma, payload.sub, payload.familyId, new Date());
}

export async function getCurrentUser(
  userId: string,
): Promise<{ user: PublicUser }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true },
  });

  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Autenticación requerida");
  }

  return { user };
}
