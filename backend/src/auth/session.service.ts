/**
 * Business logic for ending a session (AC-006, AC-007, NFR-002).
 */
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { eq } from "drizzle-orm";

import { db } from "../db";
import { UNAUTHORIZED } from "../errors";
import { sessions } from "../schema";
import { LogoutResponseDto } from "../api/dto/logout-response.dto";

@Injectable()
export class SessionService {
  /**
   * Revokes the session named by `token` so it can no longer reach a protected endpoint
   * (AC-006). A missing, unknown or already-expired token is refused rather than treated
   * as a success (AC-007, TC-014).
   */
  async revoke(token: string | undefined): Promise<LogoutResponseDto> {
    if (!token) {
      throw unauthorized();
    }

    const database = await db();
    const found = await database.select().from(sessions).where(eq(sessions.token, token)).limit(1);
    const session = found[0];
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      throw unauthorized();
    }

    await database.delete(sessions).where(eq(sessions.token, token));
    return { success: true };
  }
}

function unauthorized(): UnauthorizedException {
  return new UnauthorizedException({ code: UNAUTHORIZED.code, message: UNAUTHORIZED.message });
}
