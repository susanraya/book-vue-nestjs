/**
 * Business logic for Auth.
 */
import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { db } from "../db";
import { EMAIL_ALREADY_REGISTERED, VALIDATION_ERROR } from "../errors";
import { users } from "../schema";
import { SignupResponseDto } from "./dto/signup-response.dto";
import { SignupDto } from "./dto/signup.dto";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = 10;

@Injectable()
export class AuthService {
  /** Creates an account; rejects a duplicate email or invalid input (AC-001, AC-002, AC-003). */
  async signup(body: SignupDto): Promise<SignupResponseDto> {
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email) {
      throw new BadRequestException({ code: VALIDATION_ERROR.code, message: "email is required" });
    }
    if (!password) {
      throw new BadRequestException({
        code: VALIDATION_ERROR.code,
        message: "password is required",
      });
    }
    if (!EMAIL_PATTERN.test(email)) {
      throw new BadRequestException({
        code: VALIDATION_ERROR.code,
        message: "email must be a valid email address",
      });
    }

    const database = await db();
    const existing = await database.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      throw new ConflictException({
        code: EMAIL_ALREADY_REGISTERED.code,
        message: EMAIL_ALREADY_REGISTERED.message,
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const id = randomUUID();
    await database.insert(users).values({ id, email, passwordHash, createdAt: new Date() });

    // No session mechanism exists yet (POST /auth/login is not implemented in this
    // story): the new account is directed to the sign-in page, which satisfies AC-001.
    return { user: { id, email } };
  }
}
