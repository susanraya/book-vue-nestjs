/**
 * Business logic for Auth.
 */
import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { db } from "../db";
import {
  EMAIL_ALREADY_REGISTERED,
  INVALID_CREDENTIALS,
  UNAUTHORIZED,
  VALIDATION_ERROR,
} from "../errors";
import { sessions, users } from "../schema";
import { LoginResponseDto } from "./dto/login-response.dto";
import { LoginDto } from "./dto/login.dto";
import { SignupResponseDto } from "./dto/signup-response.dto";
import { SignupDto } from "./dto/signup.dto";
import { UserDto } from "./dto/user.dto";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = 10;
const DEFAULT_SESSION_TIMEOUT_MINUTES = 30;

// AC-002 requires the signup conflict to say "already registered"; AC-005/NFR-003 require
// the sign-in failure to name neither field. These wordings are specific to the rejection
// message shown to the person, so they are kept here rather than on the shared ErrorDto
// constants (which other call sites may still use for their own wording).
const EMAIL_ALREADY_REGISTERED_MESSAGE = "This email address is already registered.";
const GENERIC_SIGNIN_FAILURE_MESSAGE = "We could not sign you in. Please try again.";

/** How long a session stays valid after it is opened (NFR-002), in minutes. */
export function sessionTimeoutMinutes(env: NodeJS.ProcessEnv = process.env): number {
  const parsed = Number(env.SESSION_TIMEOUT_MINUTES);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_SESSION_TIMEOUT_MINUTES;
}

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
        message: EMAIL_ALREADY_REGISTERED_MESSAGE,
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const id = randomUUID();
    await database.insert(users).values({ id, email, passwordHash, createdAt: new Date() });

    // No session mechanism exists yet (POST /auth/login is not implemented in this
    // story): the new account is directed to the sign-in page, which satisfies AC-001.
    return { user: { id, email } };
  }

  /**
   * Verifies email/password and opens a session (AC-004); on any mismatch it throws the
   * same generic failure, naming neither field (AC-005, NFR-003).
   */
  async login(body: LoginDto): Promise<LoginResponseDto> {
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

    const database = await db();
    const existing = await database.select().from(users).where(eq(users.email, email)).limit(1);
    const account = existing[0];

    // A missing account and a wrong password both end here, with the same exception, so
    // neither response reveals which field was the problem.
    const passwordMatches = account
      ? await bcrypt.compare(password, account.passwordHash)
      : await bcrypt.compare(password, "$2b$10$invalidinvalidinvalidinOinvalidinvalidinvalidinval");
    if (!account || !passwordMatches) {
      throw new UnauthorizedException({
        code: INVALID_CREDENTIALS.code,
        message: GENERIC_SIGNIN_FAILURE_MESSAGE,
      });
    }

    const token = randomUUID();
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + sessionTimeoutMinutes() * 60_000);
    await database.insert(sessions).values({
      id: randomUUID(),
      token,
      userId: account.id,
      createdAt,
      expiresAt,
    });

    return { token, user: { id: account.id, email: account.email } };
  }

  /** Resolves the signed-in person from an opaque session token (AC-004). */
  async userForToken(token: string | undefined): Promise<UserDto> {
    if (!token) {
      throw new UnauthorizedException({ code: UNAUTHORIZED.code, message: UNAUTHORIZED.message });
    }

    const database = await db();
    const found = await database.select().from(sessions).where(eq(sessions.token, token)).limit(1);
    const session = found[0];
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException({ code: UNAUTHORIZED.code, message: UNAUTHORIZED.message });
    }

    const account = await database
      .select()
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);
    const user = account[0];
    if (!user) {
      throw new UnauthorizedException({ code: UNAUTHORIZED.code, message: UNAUTHORIZED.message });
    }

    return { id: user.id, email: user.email };
  }
}
