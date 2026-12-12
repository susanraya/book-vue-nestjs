/**
 * US-005: Create a shelf.
 *
 * Covers POST /shelves: successful creation of a uniquely named shelf (AC-010),
 * rejection of a duplicate name (AC-011), and validation failures for an empty
 * or overlong name (AC-012).
 */
import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createApp } from "../../src/app";

describe("us005 create a shelf", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  async function signUpAndSignIn(email: string): Promise<string> {
    const pw = randomUUID();

    await request(app.getHttpServer()).post("/auth/signup").send({ email, password: pw });

    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email, password: pw });

    return loginResponse.body.token;
  }

  it("TC-035 create a shelf with a unique name succeeds", async () => {
    const tok = await signUpAndSignIn("luis.perez+tc035@example.com");

    const createResponse = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "To Read" });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.name).toBe("To Read");

    const listResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: "To Read" })]),
    );
  });

  it("TC-037 create a shelf with a name exactly 100 characters long succeeds", async () => {
    const tok = await signUpAndSignIn("luis.perez+tc037@example.com");
    const name = "A".repeat(100);

    const createResponse = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.name).toBe(name);
  });

  it("TC-038 creating a shelf with a name already in use fails", async () => {
    const tok = await signUpAndSignIn("luis.perez+tc038@example.com");

    const firstCreate = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "To Read" });
    expect(firstCreate.status).toBe(201);

    const secondCreate = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "To Read" });

    expect(secondCreate.status).toBe(409);
    expect(secondCreate.body).toHaveProperty("message");

    const listResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    const toReadShelves = listResponse.body.filter(
      (shelf: { name: string }) => shelf.name === "To Read",
    );
    expect(toReadShelves).toHaveLength(1);
  });

  it("TC-040 creating a shelf with an empty name fails", async () => {
    const tok = await signUpAndSignIn("luis.perez+tc040@example.com");

    const createResponse = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "" });

    expect(createResponse.status).toBe(400);
    expect(createResponse.body).toMatchObject({
      message: expect.stringMatching(/name.*required/i),
    });

    const listResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual([]);
  });

  it("TC-041 creating a shelf with a name longer than 100 characters fails", async () => {
    const tok = await signUpAndSignIn("luis.perez+tc041@example.com");
    const name = "B".repeat(101);

    const createResponse = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name });

    expect(createResponse.status).toBe(400);
    expect(createResponse.body).toMatchObject({
      message: expect.stringMatching(/100|too long|exceed|maximum|length/i),
    });

    const listResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual([]);
  });
});
