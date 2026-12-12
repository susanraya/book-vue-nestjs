import { BadRequestException, ConflictException } from "@nestjs/common";
import { describe, expect, it } from "vitest";

import { AuthService } from "../../src/auth/auth.service";
import { db } from "../../src/db";
import { users } from "../../src/schema";

describe("AuthService.signup", () => {
  it("ac001 creates an account, hashes the password, and returns the new user", async () => {
    const service = new AuthService();
    const result = await service.signup({ email: "newuser1@example.com", password: "Tr0ub4dor&3" });

    expect(result.user.email).toBe("newuser1@example.com");
    expect(result.user.id).toBeTruthy();
    // No session mechanism exists yet: the response directs to the sign-in page.
    expect(result.token).toBeUndefined();

    const database = await db();
    const rows = await database.select().from(users);
    expect(rows).toHaveLength(1);
    expect(rows[0].email).toBe("newuser1@example.com");
    expect(rows[0].passwordHash).not.toBe("Tr0ub4dor&3");
    expect(rows[0].passwordHash).toMatch(/^\$2[aby]\$/); // bcrypt hash format
  }, 15000);

  it("ac002 rejects a duplicate email and does not create a second account", async () => {
    const service = new AuthService();
    await service.signup({ email: "existing.user@example.com", password: "AnotherPass1!" });

    await expect(
      service.signup({ email: "existing.user@example.com", password: "AnotherPass1!" }),
    ).rejects.toThrow(ConflictException);

    const database = await db();
    const rows = await database.select().from(users);
    expect(rows).toHaveLength(1);
  });

  it("ac003 rejects a blank email", async () => {
    const service = new AuthService();
    await expect(service.signup({ email: "", password: "ValidPass123!" })).rejects.toThrow(
      BadRequestException,
    );

    const database = await db();
    const rows = await database.select().from(users);
    expect(rows).toHaveLength(0);
  });

  it("ac003 rejects a blank password", async () => {
    const service = new AuthService();
    await expect(service.signup({ email: "newuser5@example.com", password: "" })).rejects.toThrow(
      BadRequestException,
    );

    const database = await db();
    const rows = await database.select().from(users);
    expect(rows).toHaveLength(0);
  });

  it("ac003 rejects a malformed email", async () => {
    const service = new AuthService();
    await expect(
      service.signup({ email: "not-an-email", password: "ValidPass123!" }),
    ).rejects.toThrow(BadRequestException);

    const database = await db();
    const rows = await database.select().from(users);
    expect(rows).toHaveLength(0);
  });
});
