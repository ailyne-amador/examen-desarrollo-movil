import { setImmediate } from "node:timers/promises";
import { PassThrough } from "node:stream";
import { createLogger } from "../../src/lib/logger";

describe("redacción de logs", () => {
  it("oculta contraseñas, cabeceras y tokens sensibles", async () => {
    const stream = new PassThrough();
    let output = "";
    stream.on("data", (chunk: Buffer) => {
      output += chunk.toString("utf8");
    });
    const logger = createLogger(stream);
    logger.level = "info";
    const secrets = [
      "authorization-secret",
      "cookie-secret",
      "password-secret",
      "password-hash-secret",
      "access-token-secret",
      "refresh-token-secret",
      "token-secret",
    ];

    logger.info(
      {
        req: {
          headers: {
            authorization: secrets[0],
            cookie: secrets[1],
          },
          body: {
            password: secrets[2],
            passwordHash: secrets[3],
            accessToken: secrets[4],
            refreshToken: secrets[5],
            token: secrets[6],
          },
        },
      },
      "request",
    );
    await setImmediate();

    for (const secret of secrets) {
      expect(output).not.toContain(secret);
    }
    expect(output).toContain("[REDACTED]");
    stream.end();
  });
});
