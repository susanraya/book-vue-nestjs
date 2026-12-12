/**
 * Business logic for Books (AC-025, AC-026).
 */
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { db } from "../db";
import { BOOK_NOT_FOUND, SHELF_NOT_FOUND, VALIDATION_ERROR } from "../errors";
import { books, shelves } from "../schema";
import { BookDto } from "./dto/book.dto";
import { CreateBookDto } from "./dto/create-book.dto";
import { UpdateBookDto } from "./dto/update-book.dto";

@Injectable()
export class BooksService {
  /**
   * Adds a book to a shelf owned by the signed-in person; rejects a missing title or
   * author, and rejects a shelf id not owned by them with a not-found error.
   */
  async createForShelf(userId: string, shelfId: string, body: CreateBookDto): Promise<BookDto> {
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const author = typeof body?.author === "string" ? body.author.trim() : "";

    if (!title) {
      throw new BadRequestException({ code: VALIDATION_ERROR.code, message: "title is required" });
    }
    if (!author) {
      throw new BadRequestException({
        code: VALIDATION_ERROR.code,
        message: "author is required",
      });
    }

    const database = await db();
    const shelf = await database
      .select()
      .from(shelves)
      .where(and(eq(shelves.id, shelfId), eq(shelves.userId, userId)))
      .limit(1);
    if (shelf.length === 0) {
      throw new NotFoundException({
        code: SHELF_NOT_FOUND.code,
        message: SHELF_NOT_FOUND.message,
      });
    }

    const id = randomUUID();
    await database.insert(books).values({
      id,
      title,
      author,
      shelfId,
      userId,
      read: false,
      readDate: null,
      createdAt: new Date(),
    });

    return { id, title, author, shelfId, read: false, readDate: null };
  }

  /**
   * Lists the books on a shelf owned by the signed-in person, newest first; rejects a
   * shelf id not owned by them with a not-found error.
   */
  async listForShelf(userId: string, shelfId: string): Promise<BookDto[]> {
    const database = await db();
    const shelf = await database
      .select()
      .from(shelves)
      .where(and(eq(shelves.id, shelfId), eq(shelves.userId, userId)))
      .limit(1);
    if (shelf.length === 0) {
      throw new NotFoundException({
        code: SHELF_NOT_FOUND.code,
        message: SHELF_NOT_FOUND.message,
      });
    }

    const rows = await database
      .select()
      .from(books)
      .where(and(eq(books.shelfId, shelfId), eq(books.userId, userId)))
      .orderBy(desc(books.createdAt));

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      author: row.author,
      shelfId: row.shelfId,
      read: row.read,
      readDate: row.readDate,
    }));
  }

  /**
   * Toggles a book owned by the signed-in person between read and unread, clearing any
   * read date (AC-025, AC-026). Rejects a book id not owned by them with a not-found error.
   */
  async update(userId: string, bookId: string, body: UpdateBookDto): Promise<BookDto> {
    if (
      body != null &&
      "read" in body &&
      typeof body.read !== "boolean" &&
      body.read !== undefined
    ) {
      throw new BadRequestException({
        code: VALIDATION_ERROR.code,
        message: "read must be a boolean",
      });
    }

    const database = await db();
    const existing = await database
      .select()
      .from(books)
      .where(and(eq(books.id, bookId), eq(books.userId, userId)))
      .limit(1);
    if (existing.length === 0) {
      throw new NotFoundException({
        code: BOOK_NOT_FOUND.code,
        message: BOOK_NOT_FOUND.message,
      });
    }

    const book = existing[0];
    let read = book.read;
    let readDate: string | null = book.readDate;

    if (body?.read !== undefined) {
      read = body.read;
      // Marking read records no read date (AC-025); marking unread leaves none too (AC-026).
      readDate = null;
      await database.update(books).set({ read, readDate }).where(eq(books.id, bookId));
    }

    return {
      id: book.id,
      title: book.title,
      author: book.author,
      shelfId: book.shelfId,
      read,
      readDate,
    };
  }

  /**
   * Deletes a book owned by the signed-in person (AC-031). Rejects a book id not
   * owned by them with a not-found error.
   */
  async remove(userId: string, bookId: string): Promise<void> {
    const database = await db();
    const existing = await database
      .select()
      .from(books)
      .where(and(eq(books.id, bookId), eq(books.userId, userId)))
      .limit(1);
    if (existing.length === 0) {
      throw new NotFoundException({
        code: BOOK_NOT_FOUND.code,
        message: BOOK_NOT_FOUND.message,
      });
    }

    await database.delete(books).where(eq(books.id, bookId));
  }
}
