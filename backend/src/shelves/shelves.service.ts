/**
 * Business logic for Shelves (AC-010, AC-011, AC-012).
 */
import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { and, asc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { db } from "../db";
import { SHELF_NAME_TAKEN, VALIDATION_ERROR } from "../errors";
import { shelves } from "../schema";
import { CreateShelfDto } from "./dto/create-shelf.dto";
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
}
