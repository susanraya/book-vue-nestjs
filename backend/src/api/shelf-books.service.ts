/**
 * Business logic for the shelf/book endpoints the API spec declares without naming a
 * component that owns them: listing and adding a shelf's books, and deleting a shelf
 * and cascading the delete to its books.
 */
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { BookDto } from "../books/dto/book.dto";
import { db } from "../db";
import { SHELF_NOT_FOUND, VALIDATION_ERROR } from "../errors";
import { books, shelves } from "../schema";
import { AddBookDto } from "./dto/add-book.dto";

const MAX_FIELD_LENGTH = 255;

@Injectable()
export class ShelfBooksService {
  /** Lists a shelf's books newest-first. Not-found if the shelf is not owned (AC-008). */
  async list(userId: string, shelfId: string): Promise<BookDto[]> {
    await this.findOwnedShelf(userId, shelfId);

    const database = await db();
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

  /** Adds a book to a shelf owned by the signed-in person. Not-found if not owned. */
  async add(userId: string, shelfId: string, body: AddBookDto): Promise<BookDto> {
    await this.findOwnedShelf(userId, shelfId);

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
    if (title.length > MAX_FIELD_LENGTH || author.length > MAX_FIELD_LENGTH) {
      throw new BadRequestException({
        code: VALIDATION_ERROR.code,
        message: "title and author must be 255 characters or fewer",
      });
    }

    const database = await db();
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

  /** Deletes a shelf owned by the signed-in person, cascading to its books. Not-found if not owned. */
  async remove(userId: string, shelfId: string): Promise<void> {
    await this.findOwnedShelf(userId, shelfId);

    const database = await db();
    await database.delete(books).where(and(eq(books.shelfId, shelfId), eq(books.userId, userId)));
    await database.delete(shelves).where(and(eq(shelves.id, shelfId), eq(shelves.userId, userId)));
  }

  private async findOwnedShelf(userId: string, shelfId: string): Promise<void> {
    const database = await db();
    const existing = await database
      .select()
      .from(shelves)
      .where(and(eq(shelves.id, shelfId), eq(shelves.userId, userId)))
      .limit(1);
    if (existing.length === 0) {
      throw new NotFoundException({
        code: SHELF_NOT_FOUND.code,
        message: SHELF_NOT_FOUND.message,
      });
    }
  }
}
