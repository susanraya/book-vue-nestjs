import { NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import { AuthService } from "../../src/auth/auth.service";
import { BooksService } from "../../src/books/books.service";
import { db } from "../../src/db";
import { books } from "../../src/schema";
import { ShelvesService } from "../../src/shelves/shelves.service";

async function makeUser(email: string): Promise<string> {
  const authService = new AuthService();
  const pw = randomUUID();
  const { user } = await authService.signup({ email, password: pw });
  return user.id;
}

async function makeBook(
  userId: string,
  shelfId: string,
  title: string,
  author: string,
  read: boolean,
): Promise<string> {
  const database = await db();
  const id = randomUUID();
  await database.insert(books).values({
    id,
    title,
    author,
    shelfId,
    userId,
    read,
    readDate: read ? "2024-01-01" : null,
    createdAt: new Date(),
  });
  return id;
}

describe("BooksService.update", () => {
  it("ac025 marks an unread book read with no read date recorded", async () => {
    const service = new BooksService();
    const userId = await makeUser("books-ac025@example.com");
    const shelf = await new ShelvesService().create(userId, { name: "To Read" });
    const bookId = await makeBook(userId, shelf.id, "Dune", "Frank Herbert", false);

    const result = await service.update(userId, bookId, { read: true });

    expect(result.read).toBe(true);
    expect(result.readDate).toBeNull();
  }, 15000);

  it("ac025 rejects marking a book read when it is not owned by the signed-in person", async () => {
    const service = new BooksService();
    const owner = await makeUser("books-ac025b-owner@example.com");
    const other = await makeUser("books-ac025b-other@example.com");
    const shelf = await new ShelvesService().create(owner, { name: "Bob's Shelf" });
    const bookId = await makeBook(owner, shelf.id, "Moby Dick", "Herman Melville", false);

    await expect(service.update(other, bookId, { read: true })).rejects.toThrow(NotFoundException);
  }, 15000);

  it("ac026 marks a read book unread", async () => {
    const service = new BooksService();
    const userId = await makeUser("books-ac026@example.com");
    const shelf = await new ShelvesService().create(userId, { name: "Read" });
    const bookId = await makeBook(userId, shelf.id, "1984", "George Orwell", true);

    const result = await service.update(userId, bookId, { read: false });

    expect(result.read).toBe(false);
  }, 15000);

  it("ac026 rejects marking a book unread when it is not owned by the signed-in person", async () => {
    const service = new BooksService();
    const owner = await makeUser("books-ac026b-owner@example.com");
    const other = await makeUser("books-ac026b-other@example.com");
    const shelf = await new ShelvesService().create(owner, { name: "Bob's Shelf" });
    const bookId = await makeBook(owner, shelf.id, "War and Peace", "Leo Tolstoy", true);

    await expect(service.update(other, bookId, { read: false })).rejects.toThrow(NotFoundException);
  }, 15000);

  it("rejects an unknown book id with not found", async () => {
    const service = new BooksService();
    const userId = await makeUser("books-unknown@example.com");

    await expect(service.update(userId, randomUUID(), { read: true })).rejects.toThrow(
      NotFoundException,
    );
  }, 15000);
});

describe("BooksService.remove", () => {
  it("ac031 deletes a book owned by the signed-in person", async () => {
    const service = new BooksService();
    const userId = await makeUser("books-ac031@example.com");
    const shelf = await new ShelvesService().create(userId, { name: "To Read" });
    const bookId = await makeBook(userId, shelf.id, "Dune", "Frank Herbert", false);

    await service.remove(userId, bookId);

    const database = await db();
    const remaining = await database.select().from(books).where(eq(books.id, bookId));
    expect(remaining).toHaveLength(0);
  }, 15000);

  it("ac031 rejects deleting a book not owned by the signed-in person", async () => {
    const service = new BooksService();
    const owner = await makeUser("books-ac031b-owner@example.com");
    const other = await makeUser("books-ac031b-other@example.com");
    const shelf = await new ShelvesService().create(owner, { name: "Bob's Shelf" });
    const bookId = await makeBook(owner, shelf.id, "Moby Dick", "Herman Melville", false);

    await expect(service.remove(other, bookId)).rejects.toThrow(NotFoundException);

    const database = await db();
    const remaining = await database.select().from(books).where(eq(books.id, bookId));
    expect(remaining).toHaveLength(1);
  }, 15000);

  it("ac031 rejects deleting an unknown book id with not found", async () => {
    const service = new BooksService();
    const userId = await makeUser("books-ac031c@example.com");

    await expect(service.remove(userId, randomUUID())).rejects.toThrow(NotFoundException);
  }, 15000);
});
