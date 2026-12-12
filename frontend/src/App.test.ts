import { flushPromises, mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getMock = vi.fn();
const useMock = vi.fn();

vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
    use: (...args: unknown[]) => useMock(...args),
  },
}));

let token: string | null = null;
const clearSessionTokenMock = vi.fn(() => {
  token = null;
});

vi.mock("@/lib/api", () => ({
  getSessionToken: () => token,
  setSessionToken: vi.fn(),
  clearSessionToken: () => clearSessionTokenMock(),
  API_BASE_URL: "http://localhost:8000",
  API_PROJECT_ID: "",
}));

async function mountAppAt(path: string) {
  const { default: App, routes } = await import("./App.vue");
  const router = createRouter({ history: createMemoryHistory(), routes });
  await router.push(path);
  await router.isReady();
  const wrapper = mount(App, { global: { plugins: [router] } });
  await flushPromises();
  return { wrapper, router };
}

describe("App - sign-in-only view gate", () => {
  beforeEach(() => {
    getMock.mockReset();
    useMock.mockReset();
    clearSessionTokenMock.mockReset();
    token = null;
  });

  it("[AC-008] shows the sign-in page, not a shelf view, when there is no session on load", async () => {
    const { wrapper, router } = await mountAppAt("/shelves");

    expect(router.currentRoute.value.path).toBe("/sign-in");
    expect(wrapper.text()).not.toContain("My shelves");
    expect(getMock).not.toHaveBeenCalled();
    expect(clearSessionTokenMock).toHaveBeenCalled();
  });

  it("[AC-008] shows the sign-in page, not a shelf view, when /me refuses the session on load", async () => {
    token = crypto.randomUUID();
    getMock.mockResolvedValue({ data: undefined, error: { code: "unauthorized" } });

    const { wrapper, router } = await mountAppAt("/shelf-detail");

    expect(getMock).toHaveBeenCalledWith("/me");
    expect(router.currentRoute.value.path).toBe("/sign-in");
    expect(wrapper.text()).not.toContain("Shelf");
    expect(clearSessionTokenMock).toHaveBeenCalled();
  });

  it("[AC-008] renders the requested view once /me confirms a valid session", async () => {
    token = crypto.randomUUID();
    getMock.mockResolvedValue({ data: { id: crypto.randomUUID() }, error: undefined });

    const { wrapper, router } = await mountAppAt("/shelves");

    expect(router.currentRoute.value.path).toBe("/shelves");
    expect(wrapper.text()).toContain("My shelves");
  });

  it("[AC-008] re-checks the session and gates a later navigation to another view", async () => {
    token = crypto.randomUUID();
    getMock.mockResolvedValue({ data: { id: crypto.randomUUID() }, error: undefined });

    const { wrapper, router } = await mountAppAt("/shelves");
    expect(wrapper.text()).toContain("My shelves");

    getMock.mockResolvedValue({ data: undefined, error: { code: "unauthorized" } });
    await router.push("/shelf-detail");
    await flushPromises();

    expect(router.currentRoute.value.path).toBe("/sign-in");
    expect(wrapper.text()).not.toContain("Shelf");
  });

  it("[AC-009] returns to the sign-in page when a call is refused mid-use because the session expired", async () => {
    token = crypto.randomUUID();
    getMock.mockResolvedValue({ data: { id: crypto.randomUUID() }, error: undefined });

    const { wrapper, router } = await mountAppAt("/shelves");
    expect(wrapper.text()).toContain("My shelves");

    const middleware = useMock.mock.calls[0]?.[0];
    expect(middleware).toBeTruthy();
    await middleware.onResponse({ response: { status: 401 } });
    await flushPromises();

    expect(router.currentRoute.value.path).toBe("/sign-in");
    expect(clearSessionTokenMock).toHaveBeenCalled();
  });
});
