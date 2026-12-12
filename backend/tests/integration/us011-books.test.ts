/**
 * US-011: Mark a book read or unread.
 *
 * Covers PATCH /books/{bookId}: marking an owned unread book read shows read
 * status with no read date recorded (AC-025), and marking an owned read book
 * unread shows unread status (AC-026). Also covers rejection with a
 * not-found error when the book is not owned by the caller.
 */
import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createApp } from "../../src/app";

describe("us011 mark a book read or unread", () => {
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

  async function createBook(
    tok: string,
    shelfId: string,
    title: string,
    author: string,
  ): Promise<string> {
    const createResponse = await request(app.getHttpServer())
      .post(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ title, author });
    expect(createResponse.status).toBe(201);
    return createResponse.body.id;
  }

  it("TC-023 mark an unread book as read", async () => {
    const tok = await signUpAndSignIn("alice.tc023@example.com");
    const shelfId = await createShelf(tok, "To Read");
    const bookId = await createBook(tok, shelfId, "Dune", "Frank Herbert");

    const patchResponse = await request(app.getHttpServer())
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ read: true });

    expect(patchResponse.status).toBe(200);
    expect(patchResponse.body.read).toBe(true);
    expect(patchResponse.body.readDate).toBeNull();

    const listResponse = await request(app.getHttpServer())
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: bookId, title: "Dune", read: true, readDate: null }),
      ]),
    );
  });

  it("TC-024 cannot mark another person's book as read", async () => {
    const aliceTok = await signUpAndSignIn("alice.tc024@example.com");
    const bobTok = await signUpAndSignIn("bob.tc024@example.com");
    const bobsShelfId = await createShelf(bobTok, "Bob's Shelf");
    const bookId = await createBook(bobTok, bobsShelfId, "Moby Dick", "Herman Melville");

    const patchResponse = await request(app.getHttpServer())
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ read: true });

    expect(patchResponse.status).toBe(404);

    const listResponse = await request(app.getHttpServer())
      .get(`/shelves/${bobsShelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: bookId, title: "Moby Dick", read: false }),
      ]),
    );
  });

  it("TC-026 mark a read book as unread", async () => {
    const tok = await signUpAndSignIn("alice.tc026@example.com");
    const shelfId = await createShelf(tok, "Read");
    const bookId = await createBook(tok, shelfId, "1984", "George Orwell");

    const markReadResponse = await request(app.getHttpServer())
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ read: true });
    expect(markReadResponse.status).toBe(200);
    expect(markReadResponse.body.read).toBe(true);

    const patchResponse = await request(app.getHttpServer())
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${tok}`)
      .send({ read: false });

    expect(patchResponse.status).toBe(200);
    expect(patchResponse.body.read).toBe(false);

    const listResponse = await request(app.getHttpServer())
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: bookId, title: "1984", read: false })]),
    );
  });

  it("TC-027 cannot mark another person's book as unread", async () => {
    const aliceTok = await signUpAndSignIn("alice.tc027@example.com");
    const bobTok = await signUpAndSignIn("bob.tc027@example.com");
    const bobsShelfId = await createShelf(bobTok, "Bob's Shelf");
    const bookId = await createBook(bobTok, bobsShelfId, "War and Peace", "Leo Tolstoy");

    const markReadResponse = await request(app.getHttpServer())
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${bobTok}`)
      .send({ read: true });
    expect(markReadResponse.status).toBe(200);
    expect(markReadResponse.body.read).toBe(true);

    const patchResponse = await request(app.getHttpServer())
      .patch(`/books/${bookId}`)
      .set("Authorization", `Bearer ${aliceTok}`)
      .send({ read: false });

    expect(patchResponse.status).toBe(404);

    const listResponse = await request(app.getHttpServer())
      .get(`/shelves/${bobsShelfId}/books`)
      .set("Authorization", `Bearer ${bobTok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: bookId, title: "War and Peace", read: true }),
      ]),
    );
  });
});
