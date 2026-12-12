import { flushPromises, mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { routes } from "@/App.vue";

const getMock = vi.fn();
const postMock = vi.fn();
const patchMock = vi.fn();
const deleteMock = vi.fn();

vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
    POST: (...args: unknown[]) => postMock(...args),
    PATCH: (...args: unknown[]) => patchMock(...args),
    DELETE: (...args: unknown[]) => deleteMock(...args),
  },
}));

vi.mock("@/lib/api", () => ({
  getSessionToken: () => null,
  setSessionToken: vi.fn(),
  clearSessionToken: vi.fn(),
  API_BASE_URL: "http://localhost:8000",
  API_PROJECT_ID: "",
}));

async function mountShelfDetail() {
  const router = createRouter({ history: createMemoryHistory(), routes });
  await router.push("/shelf-detail");
  await router.isReady();
  const { default: ShelfDetail } = await import("@/screens/ShelfDetail.vue");
  const wrapper = mount(ShelfDetail, { global: { plugins: [router] } });
  await flushPromises();
  return { wrapper, router };
}

function toggleButtonFor(
  wrapper: Awaited<ReturnType<typeof mountShelfDetail>>["wrapper"],
  title: string,
) {
  const row = wrapper.findAll("li").find((li) => li.text().includes(title));
  return row?.findAll("button").find((b) => b.text().startsWith("Mark "));
}

describe("ShelfDetail - toggle read status", () => {
  beforeEach(() => {
    getMock.mockReset();
    postMock.mockReset();
    patchMock.mockReset();
    deleteMock.mockReset();
  });

  it("[AC-025] marks an unread book read and shows it as read", async () => {
    patchMock.mockResolvedValue({
      data: {
        id: "bk_41",
        title: "The Bee Sting",
        author: "Paul Murray",
        shelfId: "shl_7f2",
        read: true,
        readDate: null,
      },
      error: undefined,
      response: { status: 200 },
    });

    const { wrapper } = await mountShelfDetail();

    const button = toggleButtonFor(wrapper, "The Bee Sting");
    expect(button?.text()).toBe("Mark read");
    await button?.trigger("click");
    await flushPromises();

    expect(patchMock).toHaveBeenCalledWith("/books/{bookId}", {
      params: { path: { bookId: "bk_41" } },
      body: { read: true },
    });

    const row = wrapper.findAll("li").find((li) => li.text().includes("The Bee Sting"));
    expect(row?.text()).toContain("Read");
    expect(
      row
        ?.findAll("button")
        .find((b) => b.text().startsWith("Mark "))
        ?.text(),
    ).toBe("Mark unread");
    expect(wrapper.text()).toContain("“The Bee Sting” is now marked read.");
  });

  it("[AC-026] marks a read book unread and shows it as unread", async () => {
    patchMock.mockResolvedValue({
      data: {
        id: "bk_40",
        title: "Orbital",
        author: "Samantha Harvey",
        shelfId: "shl_7f2",
        read: false,
        readDate: null,
      },
      error: undefined,
      response: { status: 200 },
    });

    const { wrapper } = await mountShelfDetail();

    const button = toggleButtonFor(wrapper, "Orbital");
    expect(button?.text()).toBe("Mark unread");
    await button?.trigger("click");
    await flushPromises();

    expect(patchMock).toHaveBeenCalledWith("/books/{bookId}", {
      params: { path: { bookId: "bk_40" } },
      body: { read: false },
    });

    const row = wrapper.findAll("li").find((li) => li.text().includes("Orbital"));
    expect(row?.text()).toContain("Unread");
    expect(
      row
        ?.findAll("button")
        .find((b) => b.text().startsWith("Mark "))
        ?.text(),
    ).toBe("Mark read");
    expect(wrapper.text()).toContain("“Orbital” is now marked unread.");
  });

  it("[AC-025] shows an error and keeps the previous status when the update fails", async () => {
    patchMock.mockResolvedValue({
      data: undefined,
      error: { code: "server_error", message: "Something went wrong." },
      response: { status: 500 },
    });

    const { wrapper } = await mountShelfDetail();

    const button = toggleButtonFor(wrapper, "The Bee Sting");
    await button?.trigger("click");
    await flushPromises();

    const row = wrapper.findAll("li").find((li) => li.text().includes("The Bee Sting"));
    expect(row?.text()).toContain("Unread");
    expect(wrapper.text()).toContain("“The Bee Sting” could not be updated. Try again.");
  });
});

describe("ShelfDetail - delete a book", () => {
  beforeEach(() => {
    getMock.mockReset();
    postMock.mockReset();
    patchMock.mockReset();
    deleteMock.mockReset();
  });

  it("[AC-031] removes the book from the shelf once the server confirms it is deleted", async () => {
    deleteMock.mockResolvedValue({ data: undefined, error: undefined, response: { status: 204 } });

    const { wrapper } = await mountShelfDetail();

    const row = wrapper.findAll("li").find((li) => li.text().includes("The Bee Sting"));
    const removeButton = row?.findAll("button").find((b) => b.text() === "Remove");
    await removeButton?.trigger("click");

    const dialog = wrapper.find('[aria-label="Remove The Bee Sting"]');
    expect(dialog.exists()).toBe(true);
    const confirmButton = dialog.findAll("button").find((b) => b.text().includes("Remove book"));
    await confirmButton?.trigger("click");
    await flushPromises();

    expect(deleteMock).toHaveBeenCalledWith("/books/{bookId}", {
      params: { path: { bookId: "bk_41" } },
    });

    expect(wrapper.findAll("li").some((li) => li.text().includes("The Bee Sting"))).toBe(false);
    expect(wrapper.text()).toContain("Removed “The Bee Sting” from Currently reading.");
  });

  it("[AC-031] shows an error and keeps the book on the shelf when the delete fails", async () => {
    deleteMock.mockResolvedValue({
      data: undefined,
      error: { code: "not_found", message: "No book with this id exists." },
      response: { status: 404 },
    });

    const { wrapper } = await mountShelfDetail();

    const row = wrapper.findAll("li").find((li) => li.text().includes("The Bee Sting"));
    const removeButton = row?.findAll("button").find((b) => b.text() === "Remove");
    await removeButton?.trigger("click");

    const dialog = wrapper.find('[aria-label="Remove The Bee Sting"]');
    const confirmButton = dialog.findAll("button").find((b) => b.text().includes("Remove book"));
    await confirmButton?.trigger("click");
    await flushPromises();

    expect(wrapper.findAll("li").some((li) => li.text().includes("The Bee Sting"))).toBe(true);
    expect(wrapper.text()).toContain("“The Bee Sting” could not be removed. Try again.");
  });
});
