/**
 * US-014: Delete a book.
 *
 * Covers DELETE /books/{bookId}: deleting an owned book removes it from the
 * shelf's book list (AC-031), and attempting to delete a book not owned by
 * the caller (or a book id that does not exist) returns not-found.
 */
import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createApp } from "../../src/app";

describe("us014 delete a book", () => {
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

  it("TC-019 owner deletes a book from their shelf", async () => {
    const tok = await signUpAndSignIn("alice.tc019@example.com");
    const shelfId = await createShelf(tok, "To Read");
    const bookId = await createBook(tok, shelfId, "Dune", "Frank Herbert");

    const beforeListResponse = await request(app.getHttpServer())
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(beforeListResponse.status).toBe(200);
    expect(beforeListResponse.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: bookId, title: "Dune", author: "Frank Herbert" }),
      ]),
    );
    expect(beforeListResponse.body).toHaveLength(1);

    const deleteResponse = await request(app.getHttpServer())
      .delete(`/books/${bookId}`)
      .set("Authorization", `Bearer ${tok}`);

    expect(deleteResponse.status).toBe(204);

    const afterListResponse = await request(app.getHttpServer())
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);

    expect(afterListResponse.status).toBe(200);
    expect(afterListResponse.body).toEqual([]);
  });

  it("TC-020 deleting a book you do not own is rejected", async () => {
    const aliceTok = await signUpAndSignIn("alice.tc020@example.com");
    const bobTok = await signUpAndSignIn("bob.tc020@example.com");
    const shelfId = await createShelf(aliceTok, "To Read");
    const bookId = await createBook(aliceTok, shelfId, "Dune", "Frank Herbert");

    const deleteResponse = await request(app.getHttpServer())
      .delete(`/books/${bookId}`)
      .set("Authorization", `Bearer ${bobTok}`);

    expect(deleteResponse.status).toBe(404);

    const listResponse = await request(app.getHttpServer())
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${aliceTok}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: bookId, title: "Dune", author: "Frank Herbert" }),
      ]),
    );
  });

  it("TC-021 deleting a book id that does not exist is rejected", async () => {
    const tok = await signUpAndSignIn("alice.tc021@example.com");

    const deleteResponse = await request(app.getHttpServer())
      .delete("/books/nonexistent-book-id-999")
      .set("Authorization", `Bearer ${tok}`);

    expect(deleteResponse.status).toBe(404);
  });
});
