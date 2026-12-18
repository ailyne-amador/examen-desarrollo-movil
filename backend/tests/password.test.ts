import { hashPassword, verifyPassword } from "../src/lib/password";

describe("password helpers", () => {
  it("hashes with argon2id and verifies the password", async () => {
    const password = "ContraseñaSegura123";
    const hash = await hashPassword(password);

    expect(hash).toMatch(/^\$argon2id\$/);
    await expect(verifyPassword(hash, password)).resolves.toBe(true);
    await expect(verifyPassword(hash, "OtraClaveSegura123")).resolves.toBe(false);
  });
});
