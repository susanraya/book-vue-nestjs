/**
 * US-004: Signed-out visitors see only the sign-in page.
 *
 * GET /me is used by the SPA to gate every view: it must return the signed-in person
 * when a valid session exists (AC-008) and refuse the request -- never returning a
 * person -- when there is no session, an unrecognised token, or an expired one
 * (AC-008, AC-009).
 */
import { UnauthorizedException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import { AuthService } from "../../src/auth/auth.service";
import { extractBearerToken } from "../../src/auth/session.guard";
import { db } from "../../src/db";
import { sessions } from "../../src/schema";

describe("GET /me session gating", () => {
  it("ac008 returns the signed-in person for a valid session token", async () => {
    const service = new AuthService();
    const pw = randomUUID();
    const email = "me-valid@example.com";
    await service.signup({ email, password: pw });
    const { token } = await service.login({ email, password: pw });

    const user = await service.userForToken(token);

    expect(user).toEqual({ id: expect.any(String), email });
  }, 15000);

  it("ac008 refuses the request when no session token is presented", async () => {
    const service = new AuthService();

    await expect(service.userForToken(undefined)).rejects.toThrow(UnauthorizedException);
  });

  it("ac008 refuses the request when the session token is unrecognised or malformed", async () => {
    const service = new AuthService();

    await expect(service.userForToken("xyz-not-a-real-token")).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it("ac009 refuses the action when the session has expired", async () => {
    const service = new AuthService();
    const pw = randomUUID();
    const email = "me-expired@example.com";
    await service.signup({ email, password: pw });
    const { token } = await service.login({ email, password: pw });

    const database = await db();
    await database
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 60_000) })
      .where(eq(sessions.token, token));

    await expect(service.userForToken(token)).rejects.toThrow(UnauthorizedException);
  }, 15000);

  it("ac008 extracts no token from a request with no Authorization header", () => {
    const request = { headers: {} } as import("express").Request;

    expect(extractBearerToken(request)).toBeUndefined();
  });
});
