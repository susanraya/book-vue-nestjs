import { describe, expect, it, vi } from "vitest";

import { AuthenticatedRequest } from "../auth/session.guard";
import { ShelvesController } from "./shelves.controller";
import { ShelvesService } from "./shelves.service";

function makeRequest(userId: string): AuthenticatedRequest {
  return { user: { id: userId, email: "person@example.com" } } as unknown as AuthenticatedRequest;
}

describe("ShelvesController.getShelves", () => {
  it("ac013 returns the shelves the service lists for the signed-in person", async () => {
    const list = vi.fn().mockResolvedValue([{ id: "1", name: "Sci-Fi" }]);
    const controller = new ShelvesController({ list } as unknown as ShelvesService);

    const result = await controller.getShelves(makeRequest("user-1"));

    expect(list).toHaveBeenCalledWith("user-1");
    expect(result).toEqual([{ id: "1", name: "Sci-Fi" }]);
  });

  it("ac014 returns an empty list when the service finds no shelves", async () => {
    const list = vi.fn().mockResolvedValue([]);
    const controller = new ShelvesController({ list } as unknown as ShelvesService);

    const result = await controller.getShelves(makeRequest("user-2"));

    expect(result).toEqual([]);
  });
});

describe("ShelvesController.patchShelvesShelfId", () => {
  it("ac015 returns the shelf the service renames for the signed-in person", async () => {
    const rename = vi.fn().mockResolvedValue({ id: "shelf-1", name: "Favourites" });
    const controller = new ShelvesController({ rename } as unknown as ShelvesService);

    const result = await controller.patchShelvesShelfId(makeRequest("user-1"), "shelf-1", {
      name: "Favourites",
    });

    expect(rename).toHaveBeenCalledWith("user-1", "shelf-1", { name: "Favourites" });
    expect(result).toEqual({ id: "shelf-1", name: "Favourites" });
  });
});
