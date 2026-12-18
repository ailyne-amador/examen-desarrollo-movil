jest.mock("dotenv/config", () => ({}));

const originalEnvironment = { ...process.env };
const validEnvironment: Record<string, string | undefined> = {
  PORT: "3000",
  CORS_ORIGIN: "http://localhost:8081",
  DATABASE_URL: "postgresql://test:test@localhost:5432/eventos",
  TEST_DATABASE_URL: undefined,
  NOMINATIM_BASE_URL: "https://nominatim.openstreetmap.org",
  NOMINATIM_USER_AGENT: "eventos-app-tests/1.0 (contact: tests@example.com)",
  JWT_ACCESS_SECRET: "a".repeat(32),
  JWT_REFRESH_SECRET: "b".repeat(32),
};

async function loadEnvironment(
  overrides: Record<string, string | undefined> = {},
): Promise<void> {
  for (const [key, value] of Object.entries({
    ...validEnvironment,
    ...overrides,
  })) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  // La carga aislada permite ajustar process.env antes de validar el arranque.
  await jest.isolateModulesAsync(async () => {
    await import("../../src/config/env.js");
  });
}

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnvironment)) delete process.env[key];
  }
  Object.assign(process.env, originalEnvironment);
});

describe("secretos de configuración", () => {
  it.each(["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"])(
    "falla al iniciar si falta %s",
    async (secret) => {
      await expect(loadEnvironment({ [secret]: undefined })).rejects.toThrow(
        secret,
      );
    },
  );

  it.each(["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"])(
    "falla al iniciar si %s tiene menos de 32 caracteres",
    async (secret) => {
      await expect(loadEnvironment({ [secret]: "corto" })).rejects.toThrow(
        secret,
      );
    },
  );

  it("acepta secretos de exactamente 32 caracteres", async () => {
    await expect(
      loadEnvironment({
        JWT_ACCESS_SECRET: "a".repeat(32),
        JWT_REFRESH_SECRET: "b".repeat(32),
      }),
    ).resolves.toBeUndefined();
  });
});
