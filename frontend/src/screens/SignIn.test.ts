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

vi.mock("@/lib/api", () => ({
  getSessionToken: () => null,
  setSessionToken: vi.fn(),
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
