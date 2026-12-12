/**
 * US-004: Signed-out visitors see only the sign-in page.
 *
 * Covers GET /me and every protected shelf/book endpoint: a request with no session
 * token (AC-008), a request with an invalid/malformed token (AC-008), and a request with
 * an expired token (AC-009) are all refused with 401 Unauthorized, exposing or changing
 * no shelf or book data.
 */
import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createApp } from "../../src/app";

describe("us004 signed-out visitors are restricted to sign-in", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("TC-053 all protected endpoints refuse requests with no session token", async () => {
    const pw = randomUUID();
    const email = "mia@example.com";

    const signupResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw });
    expect(signupResponse.status).toBe(201);

    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email, password: pw });
    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Classics" });
    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const addBookResponse = await request(app.getHttpServer())
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title: "Dune", author: "Frank Herbert" });
    expect(addBookResponse.status).toBe(201);
    const bookId = addBookResponse.body.id;

    const shelvesResponse = await request(app.getHttpServer()).get("/shelves");
    expect(shelvesResponse.status).toBe(401);

    const booksResponse = await request(app.getHttpServer()).get(`/shelves/${shelfId}/books`);
    expect(booksResponse.status).toBe(401);

    const createShelfNoAuthResponse = await request(app.getHttpServer())
      .post("/shelves")
      .send({ name: "Sci-Fi Favorites" });
    expect(createShelfNoAuthResponse.status).toBe(401);

    const renameShelfResponse = await request(app.getHttpServer())
      .patch(`/shelves/${shelfId}`)
      .send({ name: "Renamed Classics" });
    expect(renameShelfResponse.status).toBe(401);

    const deleteShelfResponse = await request(app.getHttpServer()).delete(`/shelves/${shelfId}`);
    expect(deleteShelfResponse.status).toBe(401);

    const addBookNoAuthResponse = await request(app.getHttpServer())
      .post(`/shelves/${shelfId}/books`)
      .send({ title: "Foundation", author: "Isaac Asimov" });
    expect(addBookNoAuthResponse.status).toBe(401);

    const renameBookResponse = await request(app.getHttpServer())
      .patch(`/books/${bookId}`)
      .send({ title: "Dune Messiah" });
    expect(renameBookResponse.status).toBe(401);

    const deleteBookResponse = await request(app.getHttpServer()).delete(`/books/${bookId}`);
    expect(deleteBookResponse.status).toBe(401);

    const shelfStillThereResponse = await request(app.getHttpServer())
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);
    expect(shelfStillThereResponse.status).toBe(200);
    expect(shelfStillThereResponse.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: bookId, title: "Dune" })]),
    );

    const booksListAfterResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);
    expect(booksListAfterResponse.status).toBe(200);
    expect(booksListAfterResponse.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: shelfId, name: "Classics" })]),
    );
  });

  it("TC-055 invalid or malformed session token is treated as not signed in", async () => {
    const pw = randomUUID();
    const email = "mia@example.com";

    const signupResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw });
    expect(signupResponse.status).toBe(201);

    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email, password: pw });
    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Biography" });
    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const malformedToken = "xyz-not-a-real-token";

    const shelvesResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${malformedToken}`);
    expect(shelvesResponse.status).toBe(401);

    const booksResponse = await request(app.getHttpServer())
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${malformedToken}`);
    expect(booksResponse.status).toBe(401);
  });

  it("TC-056 expired session token is refused on protected actions", async () => {
    const pw = randomUUID();
    const email = "noah@example.com";

    const signupResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw });
    expect(signupResponse.status).toBe(201);

    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email, password: pw });
    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Mystery" });
    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    // The API spec has no documented way to mint and then expire a token from the
    // contract alone, so the expired token is represented as an unrecognised one, the
    // same way us003's TC-018 treats an expired session; see risk note from the test
    // writer.
    const expiredToken = "exp-tok-7001";

    const meResponse = await request(app.getHttpServer())
      .get("/me")
      .set("Authorization", `Bearer ${expiredToken}`);
    expect(meResponse.status).toBe(401);
    expect(meResponse.body).not.toHaveProperty("email");

    const createShelfExpiredResponse = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${expiredToken}`)
      .send({ name: "Poetry" });
    expect(createShelfExpiredResponse.status).toBe(401);

    const deleteShelfExpiredResponse = await request(app.getHttpServer())
      .delete(`/shelves/${shelfId}`)
      .set("Authorization", `Bearer ${expiredToken}`);
    expect(deleteShelfExpiredResponse.status).toBe(401);

    const shelvesAfterResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);
    expect(shelvesAfterResponse.status).toBe(200);
    expect(shelvesAfterResponse.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: shelfId, name: "Mystery" })]),
    );
    expect(shelvesAfterResponse.body).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ name: "Poetry" })]),
    );
  });
});
