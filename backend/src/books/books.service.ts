/**
 * Business logic for Books (AC-025, AC-026).
 */
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";

import { db } from "../db";
import { BOOK_NOT_FOUND, VALIDATION_ERROR } from "../errors";
import { books } from "../schema";
import { BookDto } from "./dto/book.dto";
import { UpdateBookDto } from "./dto/update-book.dto";

@Injectable()
export class BooksService {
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
