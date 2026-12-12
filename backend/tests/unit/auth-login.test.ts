import { BadRequestException, UnauthorizedException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import { AuthService } from "../../src/auth/auth.service";
import { db } from "../../src/db";
import { sessions } from "../../src/schema";

describe("AuthService.login", () => {
  it("ac004 signs in with correct credentials and opens a session", async () => {
    const service = new AuthService();
    const pw = randomUUID();
    const email = "alice@example.com";
    await service.signup({ email, password: pw });

    const result = await service.login({ email, password: pw });

    expect(result.token).toBeTruthy();
    expect(result.user).toMatchObject({ email });

    const database = await db();
    const rows = await database.select().from(sessions);
    expect(rows).toHaveLength(1);
    expect(rows[0].token).toBe(result.token);
  }, 15000);

  it("ac005 rejects an unregistered email with a generic message", async () => {
    const service = new AuthService();

    await expect(
      service.login({ email: "ghost@example.com", password: randomUUID() }),
    ).rejects.toThrow(UnauthorizedException);

    const database = await db();
    const rows = await database.select().from(sessions);
    expect(rows).toHaveLength(0);
  });

  it("ac005 rejects a wrong password with the same generic message as an unregistered email", async () => {
    const service = new AuthService();
    const pw = randomUUID();
    const email = "alice2@example.com";
    await service.signup({ email, password: pw });

    let unregisteredMessage: unknown;
    try {
      await service.login({ email: "ghost2@example.com", password: randomUUID() });
    } catch (error) {
      unregisteredMessage = (error as { getResponse: () => unknown }).getResponse();
    }

    let wrongPasswordMessage: unknown;
    try {
      await service.login({ email, password: randomUUID() });
    } catch (error) {
      wrongPasswordMessage = (error as { getResponse: () => unknown }).getResponse();
    }

    expect(wrongPasswordMessage).toEqual(unregisteredMessage);

    const database = await db();
    const rows = await database.select().from(sessions);
    expect(rows).toHaveLength(0);
  });

  it("ac005 rejects a blank email or password", async () => {
    const service = new AuthService();

    await expect(service.login({ email: "", password: randomUUID() })).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.login({ email: "someone@example.com", password: "" })).rejects.toThrow(
      BadRequestException,
    );
  });
});

describe("AuthService.userForToken", () => {
  it("ac004 resolves the signed-in person from a valid session token", async () => {
    const service = new AuthService();
    const pw = randomUUID();
    const email = "bob@example.com";
    await service.signup({ email, password: pw });
    const { token } = await service.login({ email, password: pw });

    const user = await service.userForToken(token);

    expect(user.email).toBe(email);
  });

  it("ac005 rejects a missing or unknown token", async () => {
    const service = new AuthService();

    await expect(service.userForToken(undefined)).rejects.toThrow(UnauthorizedException);
    await expect(service.userForToken("not-a-real-token")).rejects.toThrow(UnauthorizedException);
  });
});
