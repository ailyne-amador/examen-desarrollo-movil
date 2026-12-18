jest.mock("../src/lib/prisma", () => ({
  prisma: jest.requireActual("./setup/database").testPrisma,
}));
jest.mock("../src/config/env", () => ({
  env: {
    CORS_ORIGIN: "http://localhost:8081",
    JWT_ACCESS_SECRET: "phase6-access-secret-0123456789-abcdefgh",
    JWT_REFRESH_SECRET: "phase6-refresh-secret-0123456789-abcdefgh",
  },
}));

import request from "supertest";
import { app } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";
import {
  cleanTestDatabase,
  disconnectTestDatabase,
  prepareTestDatabase,
  testPrisma,
} from "./setup/database";

const EVENT = {
  name: "Reunión de equipo",
  description: "Planear el próximo trimestre",
  address: "Plaza de Armas, Santiago, Chile",
  latitude: -33.4372,
  longitude: -70.6506,
  osmType: "way",
  osmId: "123456",
  eventDate: "2027-01-15T22:00:00.000Z",
};

async function createTestUser(email: string) {
  const user = await testPrisma.user.create({
    data: { email, name: "Usuario de prueba", passwordHash: "no-se-usa" },
  });

  return { user, token: signAccessToken(user.id) };
}

async function seedEvent(userId: string, name: string, eventDate: string) {
  return testPrisma.event.create({
    data: {
      userId,
      name,
      description: null,
      address: EVENT.address,
      latitude: EVENT.latitude,
      longitude: EVENT.longitude,
      osmType: null,
      osmId: null,
      eventDate: new Date(eventDate),
    },
  });
}

describe("eventos", () => {
  beforeAll(async () => {
    await prepareTestDatabase();
  });

  beforeEach(async () => {
    await cleanTestDatabase();
  });

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  it("permite el CRUD y descarta userId enviado por el cliente", async () => {
    const owner = await createTestUser("ana@example.com");
    const other = await createTestUser("bruno@example.com");
    const created = await request(app)
      .post("/api/v1/events")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ ...EVENT, userId: other.user.id })
      .expect(201);

    expect(created.body).toMatchObject({
      name: EVENT.name,
      description: EVENT.description,
      address: EVENT.address,
      latitude: EVENT.latitude,
      longitude: EVENT.longitude,
      eventDate: EVENT.eventDate,
    });
    expect(created.body.userId).toBeUndefined();
    expect(typeof created.body.latitude).toBe("number");
    expect(typeof created.body.longitude).toBe("number");
    expect(
      (await testPrisma.event.findUnique({ where: { id: created.body.id } }))
        ?.userId,
    ).toBe(owner.user.id);

    await request(app)
      .get(`/api/v1/events/${created.body.id}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);

    const updated = await request(app)
      .put(`/api/v1/events/${created.body.id}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ ...EVENT, name: "Reunión actualizada", userId: other.user.id })
      .expect(200);

    expect(updated.body.name).toBe("Reunión actualizada");
    expect(
      (await testPrisma.event.findUnique({ where: { id: created.body.id } }))
        ?.userId,
    ).toBe(owner.user.id);

    await request(app)
      .delete(`/api/v1/events/${created.body.id}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(204);
    await request(app)
      .get(`/api/v1/events/${created.body.id}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(404);
  });

  it("pagina por fecha, filtra desde from y limita los resultados al usuario", async () => {
    const owner = await createTestUser("ana@example.com");
    const other = await createTestUser("bruno@example.com");
    await seedEvent(owner.user.id, "Evento A", "2027-01-01T10:00:00.000Z");
    await seedEvent(owner.user.id, "Evento B", "2027-01-02T10:00:00.000Z");
    await seedEvent(owner.user.id, "Evento C", "2027-01-03T10:00:00.000Z");
    await seedEvent(
      other.user.id,
      "Evento privado",
      "2027-01-02T12:00:00.000Z",
    );

    const firstPage = await request(app)
      .get("/api/v1/events")
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);
    expect(firstPage.body).toMatchObject({ page: 1, limit: 20, total: 3 });

    const page = await request(app)
      .get("/api/v1/events")
      .query({ page: 2, limit: 1 })
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);
    expect(page.body).toMatchObject({ page: 2, limit: 1, total: 3 });
    expect(
      page.body.events.map((event: { name: string }) => event.name),
    ).toEqual(["Evento B"]);

    const from = await request(app)
      .get("/api/v1/events")
      .query({ from: "2027-01-02T00:00:00.000Z" })
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);
    expect(from.body.total).toBe(2);
    expect(
      from.body.events.map((event: { name: string }) => event.name),
    ).toEqual(["Evento B", "Evento C"]);
  });

  it("responde 404 al consultar, editar o eliminar eventos ajenos", async () => {
    const owner = await createTestUser("ana@example.com");
    const other = await createTestUser("bruno@example.com");
    const created = await request(app)
      .post("/api/v1/events")
      .set("Authorization", `Bearer ${owner.token}`)
      .send(EVENT)
      .expect(201);

    await request(app)
      .get(`/api/v1/events/${created.body.id}`)
      .set("Authorization", `Bearer ${other.token}`)
      .expect(404);
    await request(app)
      .put(`/api/v1/events/${created.body.id}`)
      .set("Authorization", `Bearer ${other.token}`)
      .send(EVENT)
      .expect(404);
    await request(app)
      .delete(`/api/v1/events/${created.body.id}`)
      .set("Authorization", `Bearer ${other.token}`)
      .expect(404);

    await request(app)
      .get(`/api/v1/events/${created.body.id}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);
  });

  it("rechaza solicitudes anónimas y datos, parámetros o paginación inválidos", async () => {
    await request(app).get("/api/v1/events").expect(401);

    const owner = await createTestUser("ana@example.com");
    const invalidEvents = [
      { ...EVENT, name: "   " },
      { ...EVENT, name: 123 },
      { ...EVENT, address: "   " },
      { ...EVENT, latitude: "-33.4372" },
      { ...EVENT, eventDate: "no es una fecha" },
      { ...EVENT, latitude: 90.01 },
      { ...EVENT, longitude: -180.01 },
      { ...EVENT, description: "x".repeat(2001) },
    ];

    for (const event of invalidEvents) {
      await request(app)
        .post("/api/v1/events")
        .set("Authorization", `Bearer ${owner.token}`)
        .send(event)
        .expect(400);
    }

    await request(app)
      .get("/api/v1/events/not-a-uuid")
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(400);
    await request(app)
      .get("/api/v1/events")
      .query({ page: 0 })
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(400);
    await request(app)
      .get("/api/v1/events")
      .query({ limit: 101 })
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(400);

    expect(await testPrisma.event.count()).toBe(0);
  });

  it("trata cadenas SQL y HTML como texto en los eventos", async () => {
    const owner = await createTestUser("inyeccion@example.com");
    const name = "' OR 1=1 -- <script>alert('x')</script>";
    const description = '<img src=x onerror="alert(1)">';
    const created = await request(app)
      .post("/api/v1/events")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ ...EVENT, name, description })
      .expect(201);
    const stored = await testPrisma.event.findUnique({
      where: { id: created.body.id },
    });

    expect(created.body.name).toBe(name);
    expect(created.body.description).toBe(description);
    expect(stored?.name).toBe(name);
    expect(stored?.description).toBe(description);
  });
});
