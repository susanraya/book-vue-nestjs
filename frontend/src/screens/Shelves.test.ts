import { flushPromises, mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { routes } from "@/App.vue";

const postMock = vi.fn();
const getMock = vi.fn();
const patchMock = vi.fn();

vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
    POST: (...args: unknown[]) => postMock(...args),
    PATCH: (...args: unknown[]) => patchMock(...args),
  },
}));

const clearSessionTokenMock = vi.fn();

vi.mock("@/lib/api", () => ({
  getSessionToken: () => null,
  setSessionToken: vi.fn(),
  clearSessionToken: (...args: unknown[]) => clearSessionTokenMock(...args),
  API_BASE_URL: "http://localhost:8000",
  API_PROJECT_ID: "",
}));

async function mountShelves() {
  const router = createRouter({ history: createMemoryHistory(), routes });
  await router.push("/shelves");
  await router.isReady();
  const { default: Shelves } = await import("@/screens/Shelves.vue");
  const wrapper = mount(Shelves, { global: { plugins: [router] } });
  await flushPromises();
  return { wrapper, router };
}

describe("Shelves - sign out", () => {
  beforeEach(() => {
    postMock.mockReset();
    getMock.mockReset();
    patchMock.mockReset();
    getMock.mockResolvedValue({ data: [], error: undefined, response: { status: 200 } });
    clearSessionTokenMock.mockReset();
  });

  it("[AC-006] signs out, clears the session and returns to the sign-in page", async () => {
    postMock.mockResolvedValue({ data: {}, error: undefined, response: { status: 200 } });

    const { wrapper, router } = await mountShelves();

    const signOutButton = wrapper.findAll("button").find((b) => b.text().includes("Sign out"));
    await signOutButton?.trigger("click");
    await flushPromises();

    expect(postMock).toHaveBeenCalledWith("/auth/logout");
    expect(clearSessionTokenMock).toHaveBeenCalled();
    expect(router.currentRoute.value.path).toBe("/sign-in");
  });

  it("[AC-007] clears the local session and lands on sign-in even if the server call fails", async () => {
    postMock.mockResolvedValue({
      data: undefined,
      error: { code: "server_error", message: "Something went wrong." },
      response: { status: 500 },
    });

    const { wrapper, router } = await mountShelves();

    const signOutButton = wrapper.findAll("button").find((b) => b.text().includes("Sign out"));
    await signOutButton?.trigger("click");
    await flushPromises();

    expect(clearSessionTokenMock).toHaveBeenCalled();
    expect(router.currentRoute.value.path).toBe("/sign-in");
  });
});

describe("Shelves - create shelf", () => {
  beforeEach(() => {
    postMock.mockReset();
    getMock.mockReset();
    patchMock.mockReset();
    getMock.mockResolvedValue({ data: [], error: undefined, response: { status: 200 } });
    clearSessionTokenMock.mockReset();
  });

  it("[AC-010] creates a shelf and adds it to the list", async () => {
    postMock.mockResolvedValue({
      data: { id: "shf_new", name: "Summer Reading" },
      error: undefined,
      response: { status: 201 },
    });

    const { wrapper } = await mountShelves();

    const input = wrapper.get<HTMLInputElement>("#shelf-name");
    await input.setValue("Summer Reading");
    await wrapper.get("form").trigger("submit.prevent");
    await flushPromises();

    expect(postMock).toHaveBeenCalledWith("/shelves", { body: { name: "Summer Reading" } });
    expect(wrapper.text()).toContain('Shelf "Summer Reading" created. It holds no books yet.');
    expect(wrapper.text()).toContain("Summer Reading");
    expect(input.element.value).toBe("");
  });

  it("[AC-011] shows the taken-name message and does not create the shelf", async () => {
    postMock.mockResolvedValue({
      data: undefined,
      error: { code: "SHELF_NAME_TAKEN", message: "A shelf with this name already exists." },
      response: { status: 409 },
    });

    const { wrapper } = await mountShelves();

    const input = wrapper.get<HTMLInputElement>("#shelf-name");
    await input.setValue("Winter Reads");
    await wrapper.get("form").trigger("submit.prevent");
    await flushPromises();

    expect(postMock).toHaveBeenCalledWith("/shelves", { body: { name: "Winter Reads" } });
    expect(wrapper.text()).toContain(
      'That name is taken. You already have a shelf called "Winter Reads".',
    );
  });

  it("[AC-012] shows a validation message for an empty name and does not call the API", async () => {
    const { wrapper } = await mountShelves();

    await wrapper.get("form").trigger("submit.prevent");
    await flushPromises();

    expect(postMock).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain(
      'Give the shelf a name, for example "Borrowed from the library".',
    );
  });

  it("[AC-012] shows a validation message for a name longer than 100 characters", async () => {
    const { wrapper } = await mountShelves();

    const longName = "a".repeat(101);
    const input = wrapper.get<HTMLInputElement>("#shelf-name");
    await input.setValue(longName);
    await wrapper.get("form").trigger("submit.prevent");
    await flushPromises();

    expect(postMock).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("Shelf names stop at 100 characters. This one is 101.");
  });
});

describe("Shelves - list my shelves", () => {
  beforeEach(() => {
    postMock.mockReset();
    getMock.mockReset();
    patchMock.mockReset();
    clearSessionTokenMock.mockReset();
  });

  it("[AC-013] lists only the signed-in person's own shelves by name", async () => {
    getMock.mockResolvedValue({
      data: [
        { id: "shf_1", name: "To read" },
        { id: "shf_2", name: "Finished 2026" },
      ],
      error: undefined,
      response: { status: 200 },
    });

    const { wrapper } = await mountShelves();

    expect(getMock).toHaveBeenCalledWith("/shelves");
    expect(wrapper.text()).toContain("To read");
    expect(wrapper.text()).toContain("Finished 2026");
  });

  it("[AC-014] shows an empty state inviting me to create a shelf when I have none", async () => {
    getMock.mockResolvedValue({ data: [], error: undefined, response: { status: 200 } });

    const { wrapper } = await mountShelves();

    expect(wrapper.text()).toContain("No shelves yet");
    expect(wrapper.text()).toContain("Name your first one above and it appears here.");
    expect(wrapper.findAll("li").length).toBe(0);
  });
});

describe("Shelves - rename shelf", () => {
  beforeEach(() => {
    postMock.mockReset();
    getMock.mockReset();
    patchMock.mockReset();
    clearSessionTokenMock.mockReset();
    getMock.mockResolvedValue({
      data: [
        { id: "shf_1", name: "To read" },
        { id: "shf_2", name: "Favourites" },
      ],
      error: undefined,
      response: { status: 200 },
    });
  });

  async function openRename(wrapper: Awaited<ReturnType<typeof mountShelves>>["wrapper"]) {
    const renameButton = wrapper
      .findAll("button")
      .find((b) => b.attributes("aria-label") === "Rename the shelf To read");
    await renameButton?.trigger("click");
  }

  it("[AC-015] renames the shelf and shows the updated name in my list", async () => {
    patchMock.mockResolvedValue({
      data: { id: "shf_1", name: "Favourites 2" },
      error: undefined,
      response: { status: 200 },
    });

    const { wrapper } = await mountShelves();
    await openRename(wrapper);

    const input = wrapper.get<HTMLInputElement>("#rename-shf_1");
    await input.setValue("Favourites 2");
    const saveButton = wrapper.findAll("button").find((b) => b.text() === "Save name");
    await saveButton?.trigger("click");
    await flushPromises();

    expect(patchMock).toHaveBeenCalledWith("/shelves/{shelfId}", {
      params: { path: { shelfId: "shf_1" } },
      body: { name: "Favourites 2" },
    });
    expect(wrapper.text()).toContain('Renamed "To read" to "Favourites 2".');
    expect(wrapper.text()).toContain("Favourites 2");
  });

  it("[AC-016] shows the taken-name message when another shelf already has that name", async () => {
    const { wrapper } = await mountShelves();
    await openRename(wrapper);

    const input = wrapper.get<HTMLInputElement>("#rename-shf_1");
    await input.setValue("Favourites");
    const saveButton = wrapper.findAll("button").find((b) => b.text() === "Save name");
    await saveButton?.trigger("click");
    await flushPromises();

    expect(patchMock).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("That name is taken by another of your shelves.");
  });

  it("[AC-016] shows the taken-name message when the server rejects the rename as a duplicate", async () => {
    patchMock.mockResolvedValue({
      data: undefined,
      error: { code: "SHELF_NAME_TAKEN", message: "A shelf with this name already exists." },
      response: { status: 409 },
    });

    const { wrapper } = await mountShelves();
    await openRename(wrapper);

    const input = wrapper.get<HTMLInputElement>("#rename-shf_1");
    await input.setValue("Something new");
    const saveButton = wrapper.findAll("button").find((b) => b.text() === "Save name");
    await saveButton?.trigger("click");
    await flushPromises();

    expect(patchMock).toHaveBeenCalled();
    expect(wrapper.text()).toContain("That name is taken by another of your shelves.");
  });

  it("[AC-017] shows a validation message for an empty name and does not call the API", async () => {
    const { wrapper } = await mountShelves();
    await openRename(wrapper);

    const input = wrapper.get<HTMLInputElement>("#rename-shf_1");
    await input.setValue("");
    const saveButton = wrapper.findAll("button").find((b) => b.text() === "Save name");
    await saveButton?.trigger("click");
    await flushPromises();

    expect(patchMock).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("A shelf needs a name. Type one, or cancel.");
  });

  it("[AC-017] shows a validation message for a name longer than 100 characters", async () => {
    const { wrapper } = await mountShelves();
    await openRename(wrapper);

    const longName = "a".repeat(101);
    const input = wrapper.get<HTMLInputElement>("#rename-shf_1");
    await input.setValue(longName);
    const saveButton = wrapper.findAll("button").find((b) => b.text() === "Save name");
    await saveButton?.trigger("click");
    await flushPromises();

    expect(patchMock).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("Shelf names stop at 100 characters. This one is 101.");
  });
});
