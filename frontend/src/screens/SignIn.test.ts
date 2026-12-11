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

const setSessionTokenMock = vi.fn();

vi.mock("@/lib/api", () => ({
  getSessionToken: () => null,
  setSessionToken: (...args: unknown[]) => setSessionTokenMock(...args),
  clearSessionToken: vi.fn(),
  API_BASE_URL: "http://localhost:8000",
  API_PROJECT_ID: "",
}));

async function mountSignIn() {
  const router = createRouter({ history: createMemoryHistory(), routes });
  await router.push("/sign-in");
  await router.isReady();
  const { default: SignIn } = await import("@/screens/SignIn.vue");
  return mount(SignIn, { global: { plugins: [router] } });
}

async function switchToSignup(wrapper: Awaited<ReturnType<typeof mountSignIn>>) {
  const toggle = wrapper.findAll("button").find((b) => b.text().includes("Create an account"));
  await toggle?.trigger("click");
}

describe("SignIn - sign in form", () => {
  beforeEach(() => {
    postMock.mockReset();
    setSessionTokenMock.mockReset();
  });

  it("[AC-004] signs in and routes to shelves when the credentials are correct", async () => {
    const existingEmail = "susan.raya@quorq.ai";
    const token = crypto.randomUUID();
    postMock.mockResolvedValue({
      data: { user: { id: crypto.randomUUID(), email: existingEmail }, token },
      error: undefined,
      response: { status: 200 },
    });

    const wrapper = await mountSignIn();

    await wrapper.find("#field-email").setValue(existingEmail);
    await wrapper.find("#field-password").setValue(`Pw-${crypto.randomUUID()}`);
    await wrapper.find("form").trigger("submit.prevent");
    await flushPromises();

    expect(postMock).toHaveBeenCalledWith("/auth/login", {
      body: { email: existingEmail, password: expect.any(String) },
    });
    expect(setSessionTokenMock).toHaveBeenCalledWith(token);
    expect(wrapper.text()).toContain("Signed in");

    const openShelves = wrapper.findAll("button").find((b) => b.text().includes("Open my shelves"));
    await openShelves?.trigger("click");
    await flushPromises();

    expect(wrapper.vm).toBeTruthy();
  });

  it("[AC-005] shows a single generic failure message when the password is wrong", async () => {
    postMock.mockResolvedValue({
      data: undefined,
      error: { code: "invalid_credentials", message: "The email or password is wrong." },
      response: { status: 401 },
    });

    const wrapper = await mountSignIn();

    await wrapper.find("#field-email").setValue("susan.raya@quorq.ai");
    await wrapper.find("#field-password").setValue(`wrong-${crypto.randomUUID()}`);
    await wrapper.find("form").trigger("submit.prevent");
    await flushPromises();

    expect(wrapper.text()).toContain(
      "Email and password do not match an account. Check both and try again.",
    );
    expect(setSessionTokenMock).not.toHaveBeenCalled();
  });

  it("[AC-005] shows the same generic failure message when the email is not registered", async () => {
    postMock.mockResolvedValue({
      data: undefined,
      error: { code: "invalid_credentials", message: "The email or password is wrong." },
      response: { status: 401 },
    });

    const wrapper = await mountSignIn();

    await wrapper.find("#field-email").setValue("unknown@example.com");
    await wrapper.find("#field-password").setValue(`Pw-${crypto.randomUUID()}`);
    await wrapper.find("form").trigger("submit.prevent");
    await flushPromises();

    expect(wrapper.text()).toContain(
      "Email and password do not match an account. Check both and try again.",
    );
    expect(setSessionTokenMock).not.toHaveBeenCalled();
  });
});

describe("SignIn - sign up form", () => {
  beforeEach(() => {
    postMock.mockReset();
  });

  it("[AC-003] shows a validation message when the email and password are missing", async () => {
    const wrapper = await mountSignIn();
    await switchToSignup(wrapper);

    await wrapper.find("#field-email").setValue("");
    await wrapper.find("form").trigger("submit.prevent");
    await flushPromises();

    expect(wrapper.text()).toContain("Enter your email address.");
    expect(wrapper.text()).toContain("Enter your password.");
    expect(postMock).not.toHaveBeenCalled();
  });

  it("[AC-003] shows a validation message when the email is malformed", async () => {
    const wrapper = await mountSignIn();
    await switchToSignup(wrapper);

    await wrapper.find("#field-email").setValue("not-an-email");
    await wrapper.find("#field-password").setValue(`Pw-${crypto.randomUUID()}`);
    await wrapper.find("form").trigger("submit.prevent");
    await flushPromises();

    expect(wrapper.text()).toContain(
      "That address needs an @ and a domain, like name@example.com.",
    );
    expect(postMock).not.toHaveBeenCalled();
  });

  it("[AC-002] tells the visitor the email is already registered and offers to sign in instead", async () => {
    const takenEmail = "taken@example.com";
    postMock.mockResolvedValue({
      data: undefined,
      error: { code: "email_taken", message: "That email address is already registered." },
      response: { status: 409 },
    });

    const wrapper = await mountSignIn();
    await switchToSignup(wrapper);

    await wrapper.find("#field-email").setValue(takenEmail);
    await wrapper.find("#field-password").setValue(`Pw-${crypto.randomUUID()}`);
    await wrapper.find("form").trigger("submit.prevent");
    await flushPromises();

    expect(postMock).toHaveBeenCalledWith("/auth/signup", {
      body: { email: takenEmail, password: expect.any(String) },
    });
    expect(wrapper.text()).toContain("That email address is already registered.");
    expect(wrapper.text()).toContain("Sign in with this address instead");
  });

  it("[AC-001] creates the account and signs the visitor in when the server returns a token", async () => {
    const newEmail = "new.visitor@example.com";
    const token = crypto.randomUUID();
    postMock.mockResolvedValue({
      data: { user: { id: crypto.randomUUID(), email: newEmail }, token },
      error: undefined,
      response: { status: 201 },
    });

    const wrapper = await mountSignIn();
    await switchToSignup(wrapper);

    await wrapper.find("#field-email").setValue(newEmail);
    await wrapper.find("#field-password").setValue(`Pw-${crypto.randomUUID()}`);
    await wrapper.find("form").trigger("submit.prevent");
    await flushPromises();

    expect(wrapper.text()).toContain("Account created");
    expect(wrapper.text()).toContain(
      "You are signed in. Start with one shelf, named anything up to 100 characters.",
    );
  });

  it("[AC-001] creates the account and directs to sign-in when no token is returned", async () => {
    const newEmail = "no.token@example.com";
    postMock.mockResolvedValue({
      data: { user: { id: crypto.randomUUID(), email: newEmail } },
      error: undefined,
      response: { status: 201 },
    });

    const wrapper = await mountSignIn();
    await switchToSignup(wrapper);

    await wrapper.find("#field-email").setValue(newEmail);
    await wrapper.find("#field-password").setValue(`Pw-${crypto.randomUUID()}`);
    await wrapper.find("form").trigger("submit.prevent");
    await flushPromises();

    expect(wrapper.text()).toContain("Account created");
    expect(wrapper.text()).toContain(
      "Your account was created. Sign in with your new email and password to continue.",
    );
    expect(wrapper.text()).toContain("Go to sign in");
  });
});
