<script setup>
import { ref, reactive, watch, onMounted, onUnmounted, nextTick } from "vue";
import { Button, Card, CardContent, Input, Label, Checkbox, Tabs } from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { setSessionToken } from "@/lib/api";

const { IconCheck, IconX, IconUser, IconPackage, IconClock, IconAlertCircle, IconCheckCircle } =
  Icons;
const navigate = useNavigate();

const EASE = "cubic-bezier(0.3, 1.4, 0.5, 1)";

const tabs = [
  { key: "signin", label: "Sign in" },
  { key: "signup", label: "Create account" },
];

const registeredEmails = ["susan.raya@quorq.ai", "marek.olah@quorq.ai", "tomas.brandl@quorq.ai"];

const spines = [
  { title: "Piranesi", h: 184, w: 36, bg: "primary" },
  { title: "The Overstory", h: 212, w: 40, bg: "paper" },
  { title: "Klara and the Sun", h: 168, w: 32, bg: "accent" },
  { title: "The Dispossessed", h: 196, w: 40, bg: "neutral" },
  { title: "Bluets", h: 152, w: 32, bg: "paper" },
  { title: "Crossroads", h: 188, w: 36, bg: "primary" },
];

const facts = [
  {
    icon: "package",
    title: "Shelves you name",
    body: "Up to 100 characters each, and no two shelves with the same name.",
  },
  {
    icon: "check",
    title: "Read or unread",
    body: "One toggle per book. No ratings, no dates, nothing else to fill in.",
  },
  {
    icon: "user",
    title: "Yours only",
    body: "Someone else’s shelf is simply not found when they go looking.",
  },
];

const mode = ref("signin");
const email = ref("susan.raya@quorq.ai");
const password = ref("");
const stayIn = ref(true);
const showPassword = ref(false);

const status = ref("idle"); // idle | loading | done
const formError = ref("");
const offerSignIn = ref(false);
const signupSignedIn = ref(true);
const errors = reactive({ email: "", password: "" });
const noticeOpen = ref(true);
const mounted = ref(false);
const panelIn = ref(false);

let timer = null;
onMounted(() => {
  mounted.value = true;
});
onUnmounted(() => {
  if (timer) clearTimeout(timer);
});

watch(mode, () => {
  formError.value = "";
  offerSignIn.value = false;
  errors.email = "";
  errors.password = "";
  if (status.value !== "loading") status.value = "idle";
});

function switchMode(next) {
  mode.value = next;
}

function validate() {
  errors.email = "";
  errors.password = "";
  const mail = email.value.trim();
  if (!mail) errors.email = "Enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail))
    errors.email = "That address needs an @ and a domain, like name@example.com.";
  if (!password.value) errors.password = "Enter your password.";
  else if (mode.value === "signup" && password.value.length < 8)
    errors.password = "Use at least 8 characters.";
  return !errors.email && !errors.password;
}

function submit() {
  formError.value = "";
  offerSignIn.value = false;
  if (!validate()) {
    nextTick(() => {
      const id = errors.email ? "field-email" : "field-password";
      const el = document.getElementById(id);
      if (el) el.focus();
    });
    return;
  }
  if (mode.value === "signup") {
    submitSignup();
    return;
  }
  status.value = "loading";
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    const known = registeredEmails.includes(email.value.trim().toLowerCase());
    if (!known) {
      status.value = "idle";
      formError.value = "Email and password do not match an account. Check both and try again.";
      return;
    }
    status.value = "done";
    panelIn.value = false;
    nextTick(() => {
      panelIn.value = true;
    });
  }, 850);
}

async function submitSignup() {
  status.value = "loading";
  const { data, error, response } = await api.POST("/auth/signup", {
    body: { email: email.value.trim(), password: password.value },
  });
  if (error) {
    status.value = "idle";
    if (response.status === 409) {
      formError.value = "That email address is already registered.";
      offerSignIn.value = true;
    } else {
      formError.value =
        error.message || "Enter a valid email address and password to create your account.";
    }
    return;
  }
  if (data.token) {
    setSessionToken(data.token);
    signupSignedIn.value = true;
  } else {
    signupSignedIn.value = false;
  }
  status.value = "done";
  panelIn.value = false;
  nextTick(() => {
    panelIn.value = true;
  });
}

function useExisting() {
  mode.value = "signin";
  password.value = "";
  nextTick(() => {
    const el = document.getElementById("field-password");
    if (el) el.focus();
  });
}

const surface = {
  borderRadius: "50px",
  backgroundColor: "white",
  boxShadow:
    "rgba(255, 255, 255, 0.7) 0px 0px 8px 2px, rgba(22, 20, 31, 0.09) 0px 0px 0px 1px inset",
};

function fieldStyle(hasError) {
  return {
    borderRadius: "50px",
    backgroundColor: brand.backgroundColor,
    color: brand.primaryColor,
    boxShadow: hasError
      ? brand.accentColor + " 0px 0px 0px 1px inset"
      : "rgba(22, 20, 31, 0.14) 0px 0px 0px 1px inset",
    "--tw-ring-color": brand.accentColor,
    "--tw-ring-offset-color": "white",
    transition: "box-shadow 200ms " + EASE,
  };
}

function spineStyle(s) {
  const map = {
    primary: { backgroundColor: brand.primaryColor, color: "white" },
    accent: { backgroundColor: brand.accentColor, color: "white" },
    neutral: { backgroundColor: brand.neutralColor, color: "white" },
    paper: {
      backgroundColor: "white",
      color: brand.primaryColor,
      boxShadow: "rgba(22, 20, 31, 0.12) 0px 0px 0px 1px inset",
    },
  };
  return Object.assign(
    {
      height: s.h + "px",
      width: s.w + "px",
      borderRadius: "2px",
      writingMode: "vertical-rl",
      transform: "rotate(180deg)",
    },
    map[s.bg],
  );
}

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";
const muted = { color: brand.neutralColor };
</script>

<template>
  <div
    class="min-h-screen"
    :style="{
      backgroundColor: brand.backgroundColor,
      color: brand.primaryColor,
      fontFamily: brand.fontBody,
    }"
  >
    <header class="w-full">
      <div class="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-5 py-4">
        <div class="flex items-center gap-2">
          <span
            class="inline-block h-5 w-2"
            :style="{ backgroundColor: brand.accentColor, borderRadius: '2px' }"
            aria-hidden="true"
          ></span>
          <span class="text-[15px] font-semibold tracking-tight">book vue nestjs</span>
        </div>
        <Button
          type="button"
          class="h-11 rounded-full bg-transparent px-5 text-[13px] font-medium"
          :class="ring"
          :style="{
            color: brand.primaryColor,
            boxShadow: 'rgba(22, 20, 31, 0.14) 0px 0px 0px 1px inset',
            '--tw-ring-color': brand.accentColor,
            '--tw-ring-offset-color': brand.backgroundColor,
          }"
          @click="switchMode(mode === 'signin' ? 'signup' : 'signin')"
        >
          {{
            mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"
          }}
        </Button>
      </div>
    </header>

    <main class="mx-auto max-w-[1240px] px-5 pb-12">
      <section class="grid items-center gap-10 py-8 lg:grid-cols-[1fr_440px] lg:py-12">
        <div
          class="motion-reduce:transition-none"
          :style="{
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'none' : 'translateY(12px)',
            transition: 'opacity 300ms ' + EASE + ', transform 300ms ' + EASE,
          }"
        >
          <h1 class="max-w-[16ch] text-[34px] font-semibold leading-[1.15] tracking-tight">
            Your books, on shelves only you can open.
          </h1>
          <p class="mt-5 max-w-[48ch] text-[15px] leading-[1.6]" :style="muted">
            Sign in to see your shelves, add a title and author, and mark what you have finished.
            Signed out, this page is all there is.
          </p>

          <div class="mt-10 hidden lg:block" aria-hidden="true">
            <div class="flex items-end gap-2 pl-1">
              <div
                v-for="s in spines"
                :key="s.title"
                class="flex items-center justify-start px-2 py-3 text-[11px] font-medium tracking-wide motion-reduce:transition-none"
                :style="spineStyle(s)"
              >
                {{ s.title }}
              </div>
            </div>
            <div
              class="mt-2 h-px w-[380px]"
              :style="{ backgroundColor: 'rgba(22, 20, 31, 0.18)' }"
            ></div>
            <p class="mt-3 text-[12px]" :style="muted">
              Finished 2026, To read, Borrowed from Lena.
            </p>
          </div>
        </div>

        <div
          class="w-full motion-reduce:transition-none"
          :style="{
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'none' : 'translateY(16px)',
            transition: 'opacity 300ms ' + EASE + ', transform 300ms ' + EASE,
          }"
        >
          <Card class="border-0 bg-transparent p-5 sm:p-8" :style="surface">
            <CardContent class="p-0">
              <div
                v-if="noticeOpen && status !== 'done'"
                class="mb-5 flex items-start gap-3 p-4"
                role="status"
                :style="{ borderRadius: '16px', backgroundColor: brand.backgroundColor }"
              >
                <IconClock
                  class="mt-[2px] h-4 w-4 shrink-0"
                  :style="{ color: brand.accentColor }"
                  aria-hidden="true"
                />
                <p class="flex-1 text-[13px] leading-[1.5]" :style="{ color: brand.primaryColor }">
                  Your session ended at
                  <span style="font-variant-numeric: tabular-nums">09:41</span> today, so we signed
                  you out. We kept your email address.
                </p>
                <button
                  type="button"
                  class="-m-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  :class="ring"
                  :style="{
                    color: brand.neutralColor,
                    '--tw-ring-color': brand.accentColor,
                    '--tw-ring-offset-color': 'white',
                  }"
                  aria-label="Dismiss session message"
                  @click="noticeOpen = false"
                >
                  <IconX class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div v-if="status !== 'done'">
                <h2 class="text-[17px] font-semibold tracking-tight">
                  {{
                    mode === "signin" ? "Sign in to your shelves" : "Create your bookshelf account"
                  }}
                </h2>
                <p class="mt-2 text-[13px] leading-[1.5]" :style="muted">
                  {{
                    mode === "signin"
                      ? "Email and password. Sessions end when you sign out."
                      : "One email address, one password. No card, no mailing list."
                  }}
                </p>

                <div class="mt-5">
                  <Tabs v-model="mode" :tabs="tabs" />
                </div>

                <form class="mt-5" novalidate @submit.prevent="submit">
                  <div
                    v-if="formError"
                    role="alert"
                    class="mb-5 p-4"
                    :style="{
                      borderRadius: '16px',
                      backgroundColor: brand.backgroundColor,
                      boxShadow: brand.accentColor + ' 0px 0px 0px 1px inset',
                    }"
                  >
                    <div class="flex items-start gap-3">
                      <IconAlertCircle
                        class="mt-[2px] h-4 w-4 shrink-0"
                        :style="{ color: brand.accentColor }"
                        aria-hidden="true"
                      />
                      <div>
                        <p class="text-[13px] font-medium leading-[1.5]">{{ formError }}</p>
                        <button
                          v-if="offerSignIn"
                          type="button"
                          class="mt-2 rounded-full text-[13px] font-semibold underline underline-offset-4"
                          :class="ring"
                          :style="{
                            color: brand.accentColor,
                            '--tw-ring-color': brand.accentColor,
                            '--tw-ring-offset-color': brand.backgroundColor,
                          }"
                          @click="useExisting"
                        >
                          Sign in with this address instead
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label for="field-email" class="block px-5 text-[13px] font-medium"
                      >Email address</Label
                    >
                    <Input
                      id="field-email"
                      v-model="email"
                      type="email"
                      autocomplete="email"
                      class="mt-2 h-12 w-full border-0 px-5 text-[15px]"
                      :class="ring"
                      :style="fieldStyle(!!errors.email)"
                      :aria-invalid="errors.email ? 'true' : 'false'"
                      :aria-describedby="errors.email ? 'error-email' : undefined"
                    />
                    <p
                      v-if="errors.email"
                      id="error-email"
                      class="mt-2 flex items-start gap-2 px-5 text-[13px]"
                      :style="{ color: brand.accentColor }"
                    >
                      <IconAlertCircle class="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{{ errors.email }}</span>
                    </p>
                  </div>

                  <div class="mt-5">
                    <div class="flex items-baseline justify-between gap-3 px-5">
                      <Label for="field-password" class="text-[13px] font-medium">Password</Label>
                      <button
                        type="button"
                        class="rounded-full px-2 py-1 text-[12px] font-medium"
                        :class="ring"
                        :style="{
                          color: brand.neutralColor,
                          '--tw-ring-color': brand.accentColor,
                          '--tw-ring-offset-color': 'white',
                        }"
                        @click="showPassword = !showPassword"
                      >
                        {{ showPassword ? "Hide password" : "Show password" }}
                      </button>
                    </div>
                    <p
                      v-if="mode === 'signup'"
                      class="mt-1 px-5 text-[12px] leading-[1.5]"
                      :style="muted"
                    >
                      At least 8 characters. Stored hashed, never as plain text.
                    </p>
                    <Input
                      id="field-password"
                      v-model="password"
                      :type="showPassword ? 'text' : 'password'"
                      :autocomplete="mode === 'signin' ? 'current-password' : 'new-password'"
                      placeholder="&lt;your-password&gt;"
                      class="mt-2 h-12 w-full border-0 px-5 text-[15px]"
                      :class="ring"
                      :style="fieldStyle(!!errors.password)"
                      :aria-invalid="errors.password ? 'true' : 'false'"
                      :aria-describedby="errors.password ? 'error-password' : undefined"
                    />
                    <p
                      v-if="errors.password"
                      id="error-password"
                      class="mt-2 flex items-start gap-2 px-5 text-[13px]"
                      :style="{ color: brand.accentColor }"
                    >
                      <IconAlertCircle class="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{{ errors.password }}</span>
                    </p>
                  </div>

                  <div v-if="mode === 'signin'" class="mt-5 flex items-center gap-3 px-5">
                    <Checkbox
                      id="field-stay"
                      v-model="stayIn"
                      :class="ring"
                      :style="{
                        '--tw-ring-color': brand.accentColor,
                        '--tw-ring-offset-color': 'white',
                      }"
                    />
                    <Label for="field-stay" class="text-[13px] font-normal" :style="muted"
                      >Keep me signed in on this device</Label
                    >
                  </div>

                  <Button
                    type="submit"
                    class="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full border-0 text-[15px] font-semibold text-white"
                    :class="ring"
                    :style="{
                      backgroundColor: brand.accentColor,
                      opacity: status === 'loading' ? 0.75 : 1,
                      '--tw-ring-color': brand.accentColor,
                      '--tw-ring-offset-color': 'white',
                      transition: 'opacity 200ms ' + EASE,
                    }"
                    :disabled="status === 'loading'"
                  >
                    <span
                      v-if="status === 'loading'"
                      class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
                      aria-hidden="true"
                    ></span>
                    <span>
                      {{
                        status === "loading"
                          ? mode === "signin"
                            ? "Checking your details"
                            : "Creating your account"
                          : mode === "signin"
                            ? "Sign in"
                            : "Create account"
                      }}
                    </span>
                  </Button>

                  <p class="mt-4 px-5 text-center text-[12px] leading-[1.5]" :style="muted">
                    {{
                      mode === "signin"
                        ? "Signed-out visitors can only reach this page."
                        : "Creating an account makes one empty bookshelf. Nothing is shared."
                    }}
                  </p>
                </form>
              </div>

              <div
                v-else
                class="py-2 motion-reduce:transition-none"
                :style="{
                  opacity: panelIn ? 1 : 0,
                  transform: panelIn ? 'none' : 'translateY(8px)',
                  transition: 'opacity 250ms ' + EASE + ', transform 250ms ' + EASE,
                }"
              >
                <IconCheckCircle
                  class="h-6 w-6"
                  :style="{ color: brand.accentColor }"
                  aria-hidden="true"
                />
                <h2 class="mt-4 text-[17px] font-semibold tracking-tight">
                  {{ mode === "signin" ? "Signed in" : "Account created" }}
                </h2>
                <p class="mt-2 text-[13px] leading-[1.6]" :style="muted">
                  {{
                    mode === "signin"
                      ? "Your session is open on this device. Your shelves are where you left them."
                      : signupSignedIn
                        ? "You are signed in. Start with one shelf, named anything up to 100 characters."
                        : "Your account was created. Sign in with your new email and password to continue."
                  }}
                </p>
                <p v-if="mode === 'signin' || signupSignedIn" class="mt-4 text-[13px]">
                  <span :style="muted">Signed in as </span>{{ email }}
                </p>
                <p v-else class="mt-4 text-[13px]">
                  <span :style="muted">Account email </span>{{ email }}
                </p>
                <Button
                  v-if="mode === 'signin' || signupSignedIn"
                  type="button"
                  class="mt-5 h-12 w-full rounded-full border-0 text-[15px] font-semibold text-white"
                  :class="ring"
                  :style="{
                    backgroundColor: brand.accentColor,
                    '--tw-ring-color': brand.accentColor,
                    '--tw-ring-offset-color': 'white',
                  }"
                  @click="navigate('shelves')"
                >
                  {{ mode === "signin" ? "Open my shelves" : "Make my first shelf" }}
                </Button>
                <Button
                  v-else
                  type="button"
                  class="mt-5 h-12 w-full rounded-full border-0 text-[15px] font-semibold text-white"
                  :class="ring"
                  :style="{
                    backgroundColor: brand.accentColor,
                    '--tw-ring-color': brand.accentColor,
                    '--tw-ring-offset-color': 'white',
                  }"
                  @click="switchMode('signin')"
                >
                  Go to sign in
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section class="pt-8" aria-labelledby="facts-heading">
        <h2 id="facts-heading" class="text-[17px] font-semibold tracking-tight">
          Three things this app does
        </h2>
        <ul class="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <li
            v-for="f in facts"
            :key="f.title"
            class="pt-5"
            :style="{ borderTop: '1px solid rgba(22, 20, 31, 0.14)' }"
          >
            <div class="flex items-center gap-2">
              <IconPackage
                v-if="f.icon === 'package'"
                class="h-4 w-4"
                :style="{ color: brand.accentColor }"
                aria-hidden="true"
              />
              <IconCheck
                v-else-if="f.icon === 'check'"
                class="h-4 w-4"
                :style="{ color: brand.accentColor }"
                aria-hidden="true"
              />
              <IconUser
                v-else
                class="h-4 w-4"
                :style="{ color: brand.accentColor }"
                aria-hidden="true"
              />
              <h3 class="text-[14px] font-semibold">{{ f.title }}</h3>
            </div>
            <p class="mt-2 max-w-[42ch] text-[13px] leading-[1.6]" :style="muted">{{ f.body }}</p>
          </li>
        </ul>
      </section>

      <footer class="mt-12 pt-5" :style="{ borderTop: '1px solid rgba(22, 20, 31, 0.14)' }">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-[12px] font-medium">book vue nestjs</p>
          <p class="text-[12px]" :style="muted">
            Trouble signing in? Ask whoever set up the account to reset your password.
          </p>
        </div>
      </footer>
    </main>
  </div>
</template>
