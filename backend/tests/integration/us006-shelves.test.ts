/**
 * US-006: View my list of shelves.
 *
 * Covers GET /shelves: a signed-in person sees only their own shelves by name
 * (AC-013), and a person with no shelves sees an empty list and no other
 * person's shelves (AC-014).
 */
import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createApp } from "../../src/app";

describe("us006 view my list of shelves", () => {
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

  async function createShelf(tok: string, name: string): Promise<void> {
    const createResponse = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name });
    expect(createResponse.status).toBe(201);
  }

  it("TC-001 list returns only the signed-in person's own shelves", async () => {
    const mariaTok = await signUpAndSignIn("maria.tc001@example.com");
    const tomTok = await signUpAndSignIn("tom.tc001@example.com");

    await createShelf(mariaTok, "Sci-Fi");
    await createShelf(mariaTok, "Cookbooks");
    await createShelf(tomTok, "Tom's Picks");

    const listResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${mariaTok}`);

    expect(listResponse.status).toBe(200);
    const names = listResponse.body.map((shelf: { name: string }) => shelf.name);
    expect(names.sort()).toEqual(["Cookbooks", "Sci-Fi"]);
    expect(names).not.toContain("Tom's Picks");
  });

  it("TC-002 listing shelves without any session header is rejected", async () => {
    const mariaTok = await signUpAndSignIn("maria.tc002@example.com");
    await createShelf(mariaTok, "Sci-Fi");

    const listResponse = await request(app.getHttpServer()).get("/shelves");

    expect(listResponse.status).toBe(401);
    expect(listResponse.body).not.toHaveProperty("shelves");
    expect(Array.isArray(listResponse.body)).toBe(false);
  });

  it("TC-003 listing shelves with an invalid or expired session token is rejected", async () => {
    const mariaTok = await signUpAndSignIn("maria.tc003@example.com");
    await createShelf(mariaTok, "Sci-Fi");

    const listResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", "Bearer expired-token-123");

    expect(listResponse.status).toBe(401);
    expect(listResponse.body).not.toHaveProperty("shelves");
    expect(Array.isArray(listResponse.body)).toBe(false);
  });

  it("TC-005 listing shelves for a person with none returns an empty list", async () => {
    const elenaTok = await signUpAndSignIn("elena.tc005@example.com");

    const listResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${elenaTok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual([]);
  });
});
