import { UnauthorizedException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import { AuthService } from "../../src/auth/auth.service";
import { SessionService } from "../../src/auth/session.service";
import { db } from "../../src/db";
import { sessions } from "../../src/schema";

describe("SessionService.revoke", () => {
  it("ac006 revokes a live session so it can no longer be used", async () => {
    const authService = new AuthService();
    const sessionService = new SessionService();
    const pw = randomUUID();
    const email = "signout1@example.com";
    await authService.signup({ email, password: pw });
    const { token } = await authService.login({ email, password: pw });

    const result = await sessionService.revoke(token);

    expect(result).toEqual({ success: true });

    const database = await db();
    const rows = await database.select().from(sessions).where(eq(sessions.token, token));
    expect(rows).toHaveLength(0);

    await expect(authService.userForToken(token)).rejects.toThrow(UnauthorizedException);
  }, 15000);

  it("ac007 rejects signing out with a missing, unknown or already-revoked token", async () => {
    const authService = new AuthService();
    const sessionService = new SessionService();

    await expect(sessionService.revoke(undefined)).rejects.toThrow(UnauthorizedException);
    await expect(sessionService.revoke("not-a-real-token")).rejects.toThrow(UnauthorizedException);

    const pw = randomUUID();
    const email = "signout2@example.com";
    await authService.signup({ email, password: pw });
    const { token } = await authService.login({ email, password: pw });
    await sessionService.revoke(token);

    await expect(sessionService.revoke(token)).rejects.toThrow(UnauthorizedException);
  });

  it("ac007 rejects revoking a session that has already expired", async () => {
    const authService = new AuthService();
    const sessionService = new SessionService();
    const pw = randomUUID();
    const email = "signout3@example.com";
    await authService.signup({ email, password: pw });
    const { token } = await authService.login({ email, password: pw });

    const database = await db();
    await database
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 60_000) })
      .where(eq(sessions.token, token));

    await expect(sessionService.revoke(token)).rejects.toThrow(UnauthorizedException);
    await expect(authService.userForToken(token)).rejects.toThrow(UnauthorizedException);
  });
});
