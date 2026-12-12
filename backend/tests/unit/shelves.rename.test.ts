import { BadRequestException, ConflictException, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import { AuthService } from "../../src/auth/auth.service";
import { ShelvesService } from "../../src/shelves/shelves.service";

async function makeUser(email: string): Promise<string> {
  const authService = new AuthService();
  const pw = randomUUID();
  const { user } = await authService.signup({ email, password: pw });
  return user.id;
}

describe("ShelvesService.rename", () => {
  it("ac015 renames a shelf to an unused name and it is reflected in the list", async () => {
    const service = new ShelvesService();
    const userId = await makeUser("rename-ac015@example.com");
    const shelf = await service.create(userId, { name: "To Read" });

    const renamed = await service.rename(userId, shelf.id, { name: "Favourites" });

    expect(renamed.name).toBe("Favourites");
    expect(renamed.id).toBe(shelf.id);
    const list = await service.list(userId);
    expect(list).toContainEqual({ id: shelf.id, name: "Favourites" });
  }, 15000);

  it("ac015 rejects renaming a shelf not owned by the signed-in person", async () => {
    const service = new ShelvesService();
    const owner = await makeUser("rename-ac015b-owner@example.com");
    const other = await makeUser("rename-ac015b-other@example.com");
    const shelf = await service.create(owner, { name: "Classics" });

    await expect(service.rename(other, shelf.id, { name: "My Favourites" })).rejects.toThrow(
      NotFoundException,
    );
    const ownerList = await service.list(owner);
    expect(ownerList).toContainEqual({ id: shelf.id, name: "Classics" });
  }, 15000);

  it("ac015 rejects renaming an unknown shelf id with not found", async () => {
    const service = new ShelvesService();
    const userId = await makeUser("rename-ac015c@example.com");

    await expect(service.rename(userId, randomUUID(), { name: "Favourites" })).rejects.toThrow(
      NotFoundException,
    );
  }, 15000);

  it("ac016 rejects renaming to a name already used by another owned shelf", async () => {
    const service = new ShelvesService();
    const userId = await makeUser("rename-ac016@example.com");
    await service.create(userId, { name: "Favourites" });
    const toRead = await service.create(userId, { name: "To Read" });

    await expect(service.rename(userId, toRead.id, { name: "Favourites" })).rejects.toThrow(
      ConflictException,
    );
  }, 15000);

  it("ac016 allows renaming a shelf to the name it already has", async () => {
    const service = new ShelvesService();
    const userId = await makeUser("rename-ac016b@example.com");
    const shelf = await service.create(userId, { name: "Favourites" });

    await expect(service.rename(userId, shelf.id, { name: "Favourites" })).resolves.toMatchObject({
      name: "Favourites",
    });
  }, 15000);

  it("ac017 rejects renaming with an empty name", async () => {
    const service = new ShelvesService();
    const userId = await makeUser("rename-ac017@example.com");
    const shelf = await service.create(userId, { name: "To Read" });

    await expect(service.rename(userId, shelf.id, { name: "" })).rejects.toThrow(
      BadRequestException,
    );
  }, 15000);

  it("ac017 rejects renaming with a name longer than 100 characters", async () => {
    const service = new ShelvesService();
    const userId = await makeUser("rename-ac017b@example.com");
    const shelf = await service.create(userId, { name: "To Read" });
    const name = "A".repeat(101);

    await expect(service.rename(userId, shelf.id, { name })).rejects.toThrow(BadRequestException);
  }, 15000);
});
