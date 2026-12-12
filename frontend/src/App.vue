<script lang="ts">
import type { RouteRecordRaw } from "vue-router";

import SignIn from "@/screens/SignIn.vue";
import Shelves from "@/screens/Shelves.vue";
import ShelfDetail from "@/screens/ShelfDetail.vue";

// Screens marked bare (shown before sign-in, or hidden from the menu) render on their own.
export const routes: RouteRecordRaw[] = [
  { path: "/sign-in", component: SignIn, meta: { bare: true } },
  { path: "/shelves", component: Shelves },
  { path: "/shelf-detail", component: ShelfDetail },
  { path: "/:pathMatch(.*)*", redirect: "/sign-in" },
];
</script>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { RouterLink, RouterView, useRoute, useRouter } from "vue-router";

import { api } from "@/api/client";
import { clearSessionToken, getSessionToken } from "@/lib/api";

const route = useRoute();
const router = useRouter();
const bare = computed(() => route.meta.bare === true);

// A shelf, book or management view only ever renders once /me has confirmed the session
// is still valid. Until that is known (or once it is refused) nothing but the sign-in
// page is shown, so a signed-out or expired-session visitor is never shown that view
// (AC-008, AC-009).
const authorized = ref(false);

async function hasValidSession(): Promise<boolean> {
  if (!getSessionToken()) return false;
  const { error } = await api.GET("/me");
  return !error;
}

async function enforceSession(): Promise<void> {
  if (bare.value) {
    authorized.value = true;
    return;
  }
  const ok = await hasValidSession();
  authorized.value = ok;
  if (!ok) {
    clearSessionToken();
    await router.replace("/sign-in");
  }
}

// Re-checked on load and on every navigation to a shelf, book or management view.
watch(() => route.fullPath, enforceSession, { immediate: true });

// A call refused mid-use because the session has expired is sent back to the sign-in
// page too, not just a failed load (AC-009).
api.use({
  onResponse({ response }: { response: Response }) {
    if (response.status === 401) {
      authorized.value = false;
      clearSessionToken();
      void router.replace("/sign-in");
    }
    return response;
  },
});

function linkClass(path: string): string {
  const active = path === "/" ? route.path === "/" : route.path.startsWith(path);
  return [
    "flex items-center gap-2 rounded-[var(--brand-radius)] px-3 py-2 text-sm font-medium transition-colors",
    active ? "bg-[var(--brand-hover)] text-[var(--brand-fg)]" : "text-[var(--brand-fg-muted)]",
  ].join(" ");
}
</script>

<template>
  <RouterView v-if="bare" />
  <div v-else-if="authorized" class="flex min-h-screen">
    <aside
      class="w-56 shrink-0 border-r p-4"
      style="background-color: var(--brand-surface); border-color: var(--brand-border)"
    >
      <p class="mb-4 px-3 text-sm font-semibold" style="font-family: var(--brand-font-heading)">
        {{ "book vue nestjs" }}
      </p>
      <nav aria-label="App menu" class="flex flex-col gap-1">
        <RouterLink to="/shelves" :class="linkClass('/shelves')">
          {{ "My shelves" }}
        </RouterLink>
        <RouterLink to="/shelf-detail" :class="linkClass('/shelf-detail')">
          {{ "Shelf" }}
        </RouterLink>
      </nav>
    </aside>
    <main class="flex-1 overflow-auto">
      <RouterView />
    </main>
  </div>
</template>
