/**
 * Business logic for Shelves (AC-010, AC-011, AC-012).
 */
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, eq, ne } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { db } from "../db";
import { SHELF_NAME_TAKEN, SHELF_NOT_FOUND, VALIDATION_ERROR } from "../errors";
import { shelves } from "../schema";
import { CreateShelfDto } from "./dto/create-shelf.dto";
import { RenameShelfDto } from "./dto/rename-shelf.dto";
import { ShelfDto } from "./dto/shelf.dto";

const MAX_NAME_LENGTH = 100;

@Injectable()
export class ShelvesService {
  /**
   * Creates a shelf for the signed-in person; rejects an empty or over-long name
   * (AC-012) and a name already used by one of their shelves (AC-011).
   */
  async create(userId: string, body: CreateShelfDto): Promise<ShelfDto> {
    const name = typeof body?.name === "string" ? body.name.trim() : "";

    if (!name) {
      throw new BadRequestException({ code: VALIDATION_ERROR.code, message: "name is required" });
    }
    if (name.length > MAX_NAME_LENGTH) {
      throw new BadRequestException({
        code: VALIDATION_ERROR.code,
        message: "name must be 100 characters or fewer",
      });
    }

    const database = await db();
    const existing = await database
      .select()
      .from(shelves)
      .where(and(eq(shelves.userId, userId), eq(shelves.name, name)))
      .limit(1);
    if (existing.length > 0) {
      throw new ConflictException({
        code: SHELF_NAME_TAKEN.code,
        message: SHELF_NAME_TAKEN.message,
      });
    }

    const id = randomUUID();
    await database.insert(shelves).values({ id, name, userId, createdAt: new Date() });

    return { id, name };
  }

  /** Lists the signed-in person's own shelves by name (AC-013, AC-014). */
  async list(userId: string): Promise<ShelfDto[]> {
    const database = await db();
    const rows = await database
      .select()
      .from(shelves)
      .where(eq(shelves.userId, userId))
      .orderBy(asc(shelves.createdAt));

    return rows.map((row) => ({ id: row.id, name: row.name }));
  }

  /**
   * Renames a shelf owned by the signed-in person; rejects an empty or over-long name
   * (AC-017), a name already used by another of their shelves (AC-016), and a shelf id
   * that is not owned by them with a not-found error (AC-015).
   */
  async rename(userId: string, shelfId: string, body: RenameShelfDto): Promise<ShelfDto> {
    const name = typeof body?.name === "string" ? body.name.trim() : "";

    if (!name) {
      throw new BadRequestException({ code: VALIDATION_ERROR.code, message: "name is required" });
    }
    if (name.length > MAX_NAME_LENGTH) {
      throw new BadRequestException({
        code: VALIDATION_ERROR.code,
        message: "name must be 100 characters or fewer",
      });
    }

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

    const nameTaken = await database
      .select()
      .from(shelves)
      .where(and(eq(shelves.userId, userId), eq(shelves.name, name), ne(shelves.id, shelfId)))
      .limit(1);
    if (nameTaken.length > 0) {
      throw new ConflictException({
        code: SHELF_NAME_TAKEN.code,
        message: SHELF_NAME_TAKEN.message,
      });
    }

    await database.update(shelves).set({ name }).where(eq(shelves.id, shelfId));

    return { id: shelfId, name };
  }
}
