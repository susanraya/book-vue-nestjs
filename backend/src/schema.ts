/**
 * Drizzle tables.
 *
 * Add them here with `pgTable` from `drizzle-orm/pg-core`: `db()` creates every
 * table exported from this module the first time it connects.
 */
import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** One row per account. The password is stored only as a bcrypt hash (NFR-001). */
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").notNull(),
});

/** One row per signed-in session. The token is opaque and identifies the session. */
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  token: text("token").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  createdAt: timestamp("created_at").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});
