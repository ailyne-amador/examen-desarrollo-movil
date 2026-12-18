import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";

const connectionString = process.env.TEST_DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "TEST_DATABASE_URL es obligatoria para las pruebas de integración",
  );
}

// Evita borrar la base de desarrollo si la URL de pruebas se configura mal.
if (new URL(connectionString).pathname !== "/eventos_test") {
  throw new Error("TEST_DATABASE_URL debe apuntar a la base eventos_test");
}

export const testPrisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

export async function prepareTestDatabase() {
  await testPrisma.$connect();
  await cleanTestDatabase();
}

export async function cleanTestDatabase() {
  await testPrisma.user.deleteMany();
}

export async function disconnectTestDatabase() {
  await testPrisma.$disconnect();
}
