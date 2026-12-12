import { BadRequestException, ConflictException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import { AuthService } from "../auth/auth.service";
import { ShelvesService } from "./shelves.service";

async function makeUser(email: string): Promise<string> {
  const authService = new AuthService();
  const pw = randomUUID();
  const { user } = await authService.signup({ email, password: pw });
  return user.id;
}

describe("ShelvesService.create", () => {
  it("ac010 creates a shelf named 'To Read' when none exists for the person", async () => {
    const service = new ShelvesService();
    const userId = await makeUser("shelves-ac010@example.com");

    const shelf = await service.create(userId, { name: "To Read" });

    expect(shelf.name).toBe("To Read");
    expect(shelf.id).toBeTruthy();
  }, 15000);

  it("ac010 accepts a name exactly 100 characters long", async () => {
    const service = new ShelvesService();
    const userId = await makeUser("shelves-ac010b@example.com");
    const name = "A".repeat(100);

    const shelf = await service.create(userId, { name });

    expect(shelf.name).toBe(name);
  });

  it("ac011 rejects a second shelf with a name already used by the same person", async () => {
    const service = new ShelvesService();
    const userId = await makeUser("shelves-ac011@example.com");

    await service.create(userId, { name: "To Read" });

    await expect(service.create(userId, { name: "To Read" })).rejects.toThrow(ConflictException);
  });

  it("ac011 allows two different people to each have a shelf with the same name", async () => {
    const service = new ShelvesService();
    const userA = await makeUser("shelves-ac011b-a@example.com");
    const userB = await makeUser("shelves-ac011b-b@example.com");

    await service.create(userA, { name: "To Read" });

    await expect(service.create(userB, { name: "To Read" })).resolves.toMatchObject({
      name: "To Read",
    });
  });

  it("ac012 rejects an empty name with a validation message", async () => {
    const service = new ShelvesService();
    const userId = await makeUser("shelves-ac012@example.com");

    await expect(service.create(userId, { name: "" })).rejects.toThrow(BadRequestException);
  });

  it("ac012 rejects a name longer than 100 characters with a validation message", async () => {
    const service = new ShelvesService();
    const userId = await makeUser("shelves-ac012b@example.com");
    const name = "B".repeat(101);

    await expect(service.create(userId, { name })).rejects.toThrow(BadRequestException);
  });
});
