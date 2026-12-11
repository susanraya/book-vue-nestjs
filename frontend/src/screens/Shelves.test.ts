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
