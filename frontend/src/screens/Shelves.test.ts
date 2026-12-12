import { flushPromises, mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { routes } from "@/App.vue";

const postMock = vi.fn();

vi.mock("@/api/client", () => ({
  api: {
    POST: (...args: unknown[]) => postMock(...args),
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
  return { wrapper, router };
}

describe("Shelves - sign out", () => {
  beforeEach(() => {
    postMock.mockReset();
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
