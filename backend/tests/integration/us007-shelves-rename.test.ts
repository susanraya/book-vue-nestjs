/**
 * US-007: Rename a shelf.
 *
 * Covers PATCH /shelves/{shelfId}: successful rename to a unique name (AC-015),
 * rejection of a name already used by another owned shelf (AC-016), and
 * validation failures for an empty or overlong name (AC-017). Also covers
 * attempting to rename a shelf owned by another person.
 */
import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createApp } from "../../src/app";

describe("us007 rename a shelf", () => {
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

  async function createShelf(tok: string, name: string): Promise<string> {
    const createResponse = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name });
    expect(createResponse.status).toBe(201);
    return createResponse.body.id;
  }

  it("TC-044 rename shelf to a unique new name succeeds", async () => {
    const tok = await signUpAndSignIn("maria.tc044@example.com");
    const shelfId = await createShelf(tok, "To Read");

    const renameResponse = await request(app.getHttpServer())
      .patch(`/shelves/${shelfId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Favourites" });

    expect(renameResponse.status).toBe(200);
    expect(renameResponse.body.name).toBe("Favourites");

    const listResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: shelfId, name: "Favourites" })]),
    );
  });

  it("TC-046 rename a shelf owned by another person is rejected", async () => {
    const mariaTok = await signUpAndSignIn("maria.tc046@example.com");
    const johnTok = await signUpAndSignIn("john.tc046@example.com");
    const johnsShelfId = await createShelf(johnTok, "Classics");

    const renameResponse = await request(app.getHttpServer())
      .patch(`/shelves/${johnsShelfId}`)
      .set("Authorization", `Bearer ${mariaTok}`)
      .send({ name: "My Favourites" });

    expect(renameResponse.status).toBe(404);

    const mariaList = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${mariaTok}`);

    expect(mariaList.status).toBe(200);
    const mariaIds = mariaList.body.map((shelf: { id: string }) => shelf.id);
    expect(mariaIds).not.toContain(johnsShelfId);

    const johnList = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${johnTok}`);

    expect(johnList.status).toBe(200);
    expect(johnList.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: johnsShelfId, name: "Classics" })]),
    );
  });

  it("TC-047 rename shelf to a name already used by another owned shelf is rejected", async () => {
    const tok = await signUpAndSignIn("maria.tc047@example.com");
    await createShelf(tok, "Favourites");
    const toReadId = await createShelf(tok, "To Read");

    const renameResponse = await request(app.getHttpServer())
      .patch(`/shelves/${toReadId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Favourites" });

    expect(renameResponse.status).toBe(409);
    expect(renameResponse.body).toHaveProperty("message");

    const listResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: toReadId, name: "To Read" })]),
    );
  });

  it("TC-049 rename shelf with an empty name is rejected", async () => {
    const tok = await signUpAndSignIn("maria.tc049@example.com");
    const shelfId = await createShelf(tok, "To Read");

    const renameResponse = await request(app.getHttpServer())
      .patch(`/shelves/${shelfId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "" });

    expect(renameResponse.status).toBe(400);
    expect(renameResponse.body).toMatchObject({
      message: expect.stringMatching(/name.*required/i),
    });

    const listResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: shelfId, name: "To Read" })]),
    );
  });

  it("TC-050 rename shelf with a name over 100 characters is rejected", async () => {
    const tok = await signUpAndSignIn("maria.tc050@example.com");
    const shelfId = await createShelf(tok, "To Read");
    const name = "A".repeat(101);

    const renameResponse = await request(app.getHttpServer())
      .patch(`/shelves/${shelfId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ name });

    expect(renameResponse.status).toBe(400);
    expect(renameResponse.body).toMatchObject({
      message: expect.stringMatching(/100|too long|exceed|maximum|length/i),
    });

    const listResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: shelfId, name: "To Read" })]),
    );
  });
});
