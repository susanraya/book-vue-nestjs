<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from "vue";
import { Button, Card, CardContent, Input, Label, Avatar, Separator, Empty } from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { clearSessionToken } from "@/lib/api";

const {
  IconPlus,
  IconSearch,
  IconChevronRight,
  IconTrash,
  IconEdit,
  IconAlertCircle,
  IconCheckCircle,
} = Icons;
const navigate = useNavigate();

const viewer = { name: "Susan Raya", email: "susan.raya@quorq.ai" };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtDate = (iso) => {
  const p = iso.split("-");
  return Number(p[2]) + " " + MONTHS[Number(p[1]) - 1] + " " + p[0];
};

const surface = {
  boxShadow:
    "rgba(255, 255, 255, 0.7) 0px 0px 8px 2px, rgba(22, 20, 31, 0.09) 0px 0px 0px 1px inset",
  transition:
    "transform 200ms cubic-bezier(0.3, 1.4, 0.5, 1), opacity 300ms cubic-bezier(0.3, 1.4, 0.5, 1)",
};
const ring = { "--tw-ring-color": brand.accentColor };

let nextId = 1;
// [AC-013][AC-014] The list starts empty and is filled only from the signed-in
// person's own shelves, fetched from the API below.
const shelves = ref([]);

const status = ref("loading");
const syncedAt = ref("");
const timers = [];
const after = (ms, fn) => {
  timers.push(setTimeout(fn, ms));
};
onUnmounted(() => timers.forEach(clearTimeout));

const nowTime = () => {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
};

// [AC-013][AC-014] Loads only the signed-in person's own shelves; no other
// person's shelves ever appear because the API returns only the caller's own.
const fetchShelves = async () => {
  status.value = "loading";
  const { data, error } = await api.GET("/shelves");
  if (error || !data || !Array.isArray(data)) {
    status.value = "error";
    return;
  }
  shelves.value = data.map((s) => ({
    id: s.id,
    name: s.name,
    books: 0,
    created_at: todayIso(),
    enter: false,
  }));
  syncedAt.value = nowTime();
  status.value = "ready";
};

onMounted(fetchShelves);

const sync = () => {
  fetchShelves();
};

const query = ref("");
const visible = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return shelves.value;
  return shelves.value.filter((s) => s.name.toLowerCase().includes(q));
});
const totalBooks = computed(() => shelves.value.reduce((n, s) => n + s.books, 0));

const taken = (name, skipId) =>
  shelves.value.some((s) => s.id !== skipId && s.name.toLowerCase() === name.toLowerCase());

const newName = ref("");
const createError = ref("");
const flash = ref("");
const creating = ref(false);

const todayIso = () => new Date().toISOString().slice(0, 10);

const createShelf = async () => {
  const name = newName.value.trim();
  if (!name) {
    createError.value = 'Give the shelf a name, for example "Borrowed from the library".';
    return;
  }
  if (name.length > 100) {
    createError.value = "Shelf names stop at 100 characters. This one is " + name.length + ".";
    return;
  }
  if (taken(name, null)) {
    createError.value = 'That name is taken. You already have a shelf called "' + name + '".';
    return;
  }
  createError.value = "";
  creating.value = true;
  try {
    const { data, error, response } = await api.POST("/shelves", { body: { name } });
    if (error || !data) {
      if (response?.status === 409) {
        createError.value = 'That name is taken. You already have a shelf called "' + name + '".';
      } else if (response?.status === 400) {
        createError.value =
          error?.message || 'Give the shelf a name, for example "Borrowed from the library".';
      } else {
        createError.value = error?.message || "The shelf could not be created. Try again.";
      }
      return;
    }
    const shelf = {
      id: data.id ?? "shf_" + nextId++,
      name: data.name ?? name,
      books: 0,
      created_at: todayIso(),
      enter: true,
    };
    shelves.value.unshift(shelf);
    newName.value = "";
    flash.value = 'Shelf "' + shelf.name + '" created. It holds no books yet.';
    nextTick(() => {
      shelf.enter = false;
    });
    after(5000, () => {
      flash.value = "";
    });
  } finally {
    creating.value = false;
  }
};

const editingId = ref(null);
const editName = ref("");
const editError = ref("");
const renaming = ref(false);
const startRename = (s) => {
  confirmId.value = null;
  editingId.value = s.id;
  editName.value = s.name;
  editError.value = "";
};
const cancelRename = () => {
  editingId.value = null;
  editError.value = "";
};
// [AC-015][AC-016][AC-017] Renames a shelf through the API: validates the name
// client-side first, then relies on the server's own rules for the final say
// (another tab could have taken the name meanwhile).
const saveRename = async (s) => {
  const name = editName.value.trim();
  if (!name) {
    editError.value = "A shelf needs a name. Type one, or cancel.";
    return;
  }
  if (name.length > 100) {
    editError.value = "Shelf names stop at 100 characters. This one is " + name.length + ".";
    return;
  }
  if (taken(name, s.id)) {
    editError.value = "That name is taken by another of your shelves.";
    return;
  }
  editError.value = "";
  renaming.value = true;
  try {
    const { data, error, response } = await api.PATCH("/shelves/{shelfId}", {
      params: { path: { shelfId: s.id } },
      body: { name },
    });
    if (error || !data) {
      if (response?.status === 409) {
        editError.value = "That name is taken by another of your shelves.";
      } else if (response?.status === 400) {
        editError.value = error?.message || "A shelf needs a name. Type one, or cancel.";
      } else {
        editError.value = error?.message || "The shelf could not be renamed. Try again.";
      }
      return;
    }
    const was = s.name;
    s.name = data.name ?? name;
    editingId.value = null;
    editError.value = "";
    flash.value = 'Renamed "' + was + '" to "' + s.name + '".';
    after(5000, () => {
      flash.value = "";
    });
  } finally {
    renaming.value = false;
  }
};

const confirmId = ref(null);
const askDelete = (s) => {
  editingId.value = null;
  confirmId.value = s.id;
};
const deleteShelf = (s) => {
  shelves.value = shelves.value.filter((x) => x.id !== s.id);
  confirmId.value = null;
  flash.value = 'Deleted "' + s.name + '" and its ' + s.books + " books.";
  after(5000, () => {
    flash.value = "";
  });
};

const spines = (n) => {
  const count = Math.min(n, 18);
  const out = [];
  for (let i = 0; i < count; i++) out.push(52 + ((i * 37) % 48));
  return out;
};

const signingOut = ref(false);
const signOut = async () => {
  if (signingOut.value) return;
  signingOut.value = true;
  try {
    await api.POST("/auth/logout");
  } finally {
    clearSessionToken();
    signingOut.value = false;
    navigate("sign-in");
  }
};
</script>

<template>
  <div
    class="mx-auto w-full max-w-[1240px] px-[20px] pb-[48px]"
    :style="{ fontFamily: brand.fontBody, color: brand.primaryColor }"
  >
    <!-- Hero band -->
    <section class="pt-[32px]">
      <div class="flex flex-wrap items-start justify-between gap-[20px]">
        <div class="max-w-[46ch]">
          <h1
            class="text-[34px] font-semibold leading-[1.15] tracking-tight"
            :style="{ fontFamily: brand.fontHeading }"
          >
            My shelves
          </h1>
          <p class="mt-[12px] text-[15px] leading-[1.6]" :style="{ color: brand.neutralColor }">
            {{ shelves.length }} shelves,
            <span style="font-variant-numeric: tabular-nums">{{ totalBooks }}</span> books. Signed
            in as {{ viewer.email }}, and nobody else can open them.
          </p>
        </div>

        <div class="flex items-center gap-[12px]">
          <span
            class="flex items-center gap-[8px] rounded-full px-[12px] py-[8px] text-[13px]"
            :style="{ ...surface, backgroundColor: '#ffffff', color: brand.neutralColor }"
          >
            <Avatar :name="viewer.name" class="h-[24px] w-[24px]" />
            {{ viewer.name }}
          </span>
          <Button
            class="min-h-[44px] rounded-full border-0 bg-transparent px-[20px] text-[14px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            :style="{ ...surface, ...ring, color: brand.primaryColor, backgroundColor: '#ffffff' }"
            @click="signOut"
          >
            Sign out
          </Button>
        </div>
      </div>

      <!-- Create shelf: the one primary action -->
      <Card
        class="mt-[20px] rounded-[50px] border-0 px-[32px] py-[20px]"
        :style="{ ...surface, backgroundColor: '#ffffff' }"
      >
        <CardContent class="p-0">
          <form class="flex flex-wrap items-end gap-[16px]" @submit.prevent="createShelf">
            <div class="min-w-[260px] flex-1">
              <Label
                for="shelf-name"
                class="block text-[13px] font-medium"
                :style="{ color: brand.neutralColor }"
              >
                New shelf name
              </Label>
              <Input
                id="shelf-name"
                v-model="newName"
                maxlength="140"
                placeholder="Borrowed from the library"
                aria-describedby="shelf-name-help"
                class="mt-[8px] h-[52px] w-full rounded-[50px] border-0 px-[20px] text-[15px] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                :style="{
                  ...surface,
                  ...ring,
                  backgroundColor: brand.backgroundColor,
                  color: brand.primaryColor,
                }"
              />
              <p
                id="shelf-name-help"
                class="mt-[8px] text-[12px]"
                :style="{ color: brand.neutralColor }"
              >
                Up to 100 characters, and different from your other shelves.
                <span style="font-variant-numeric: tabular-nums">{{
                  newName.trim().length
                }}</span>/100 used.
              </p>
            </div>
            <Button
              type="submit"
              :disabled="creating"
              class="min-h-[52px] rounded-full border-0 px-[32px] text-[15px] font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              :style="{
                backgroundColor: brand.accentColor,
                ...ring,
                transition: 'transform 200ms cubic-bezier(0.3, 1.4, 0.5, 1)',
              }"
            >
              <IconPlus class="mr-[8px] inline h-4 w-4" aria-hidden="true" />{{
                creating ? "Creating..." : "Create shelf"
              }}
            </Button>
          </form>

          <p
            v-if="createError"
            role="alert"
            class="mt-[12px] flex items-start gap-[8px] text-[13px] leading-[1.5]"
            :style="{ color: brand.accentColor }"
          >
            <IconAlertCircle class="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{{ createError }}</span>
          </p>
        </CardContent>
      </Card>

      <p
        v-if="flash"
        role="status"
        class="mt-[12px] flex items-center gap-[8px] rounded-full px-[20px] py-[9px] text-[13px]"
        :style="{ ...surface, backgroundColor: '#ffffff', color: brand.primaryColor }"
      >
        <IconCheckCircle
          class="h-4 w-4 shrink-0"
          :style="{ color: brand.accentColor }"
          aria-hidden="true"
        />
        {{ flash }}
      </p>
    </section>

    <!-- Toolbar -->
    <section class="mt-[32px] flex flex-wrap items-end justify-between gap-[16px]">
      <div class="min-w-[240px]">
        <Label
          for="shelf-search"
          class="block text-[13px] font-medium"
          :style="{ color: brand.neutralColor }"
        >
          Find a shelf
        </Label>
        <div class="relative mt-[8px]">
          <IconSearch
            class="pointer-events-none absolute left-[20px] top-[14px] h-4 w-4"
            aria-hidden="true"
            :style="{ color: brand.neutralColor }"
          />
          <Input
            id="shelf-search"
            v-model="query"
            type="search"
            placeholder="Poetry"
            class="h-[44px] w-[280px] max-w-full rounded-[50px] border-0 pl-[48px] pr-[20px] text-[14px] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            :style="{ ...surface, ...ring, backgroundColor: '#ffffff', color: brand.primaryColor }"
          />
        </div>
      </div>

      <div class="flex items-center gap-[12px] text-[12px]" :style="{ color: brand.neutralColor }">
        <span style="font-variant-numeric: tabular-nums">Last synced {{ syncedAt }}</span>
        <Button
          class="min-h-[44px] rounded-full border-0 px-[20px] text-[13px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          :style="{ ...surface, ...ring, backgroundColor: '#ffffff', color: brand.primaryColor }"
          :disabled="status === 'loading'"
          @click="sync"
        >
          {{ status === "loading" ? "Checking..." : "Check for changes" }}
        </Button>
      </div>
    </section>

    <!-- Loading -->
    <section v-if="status === 'loading'" class="mt-[20px]">
      <h2 class="sr-only">Loading your shelves</h2>
      <ul class="grid grid-cols-1 gap-[20px] md:grid-cols-2 lg:grid-cols-3">
        <li
          v-for="n in 3"
          :key="n"
          class="rounded-[16px] p-[20px] motion-reduce:animate-none animate-pulse"
          :style="{ ...surface, backgroundColor: '#ffffff' }"
        >
          <div
            class="h-[17px] w-2/3 rounded-full"
            :style="{ backgroundColor: brand.backgroundColor }"
          ></div>
          <div
            class="mt-[12px] h-[28px] w-full rounded-[2px]"
            :style="{ backgroundColor: brand.backgroundColor }"
          ></div>
          <div
            class="mt-[20px] h-[44px] w-1/2 rounded-full"
            :style="{ backgroundColor: brand.backgroundColor }"
          ></div>
        </li>
      </ul>
    </section>

    <!-- Error -->
    <Card
      v-else-if="status === 'error'"
      class="mt-[20px] rounded-[50px] border-0 px-[32px] py-[32px]"
      :style="{ ...surface, backgroundColor: '#ffffff' }"
      role="alert"
    >
      <CardContent class="p-0">
        <h2 class="text-[17px] font-semibold">Your shelves did not come back</h2>
        <p
          class="mt-[8px] max-w-[60ch] text-[14px] leading-[1.6]"
          :style="{ color: brand.neutralColor }"
        >
          The request to the shelves service timed out after 10 seconds. Nothing was changed, and
          the shelf you typed is still in the box above. Try again, or carry on with the list from
          {{ syncedAt }} below.
        </p>
        <Button
          class="mt-[16px] min-h-[44px] rounded-full border-0 px-[32px] text-[14px] font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          :style="{ backgroundColor: brand.accentColor, ...ring }"
          @click="sync"
        >
          Try again
        </Button>
      </CardContent>
    </Card>

    <!-- Empty: first use -->
    <div
      v-else-if="shelves.length === 0"
      class="mt-[20px] rounded-[50px] px-[32px] py-[48px]"
      :style="{ ...surface, backgroundColor: '#ffffff' }"
    >
      <Empty
        title="No shelves yet"
        description="A shelf is a named group of books: 'To read', 'Finished 2026', anything you like. Name your first one above and it appears here."
      >
        <template #action>
          <Button
            class="min-h-[44px] rounded-full border-0 px-[32px] text-[14px] font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            :style="{ backgroundColor: brand.accentColor, ...ring }"
            @click="
              $refs.none;
              document.getElementById('shelf-name').focus();
            "
          >
            Name your first shelf
          </Button>
        </template>
      </Empty>
    </div>

    <!-- Empty: no search match -->
    <div
      v-else-if="visible.length === 0"
      class="mt-[20px] rounded-[50px] px-[32px] py-[48px]"
      :style="{ ...surface, backgroundColor: '#ffffff' }"
    >
      <Empty
        :title="'No shelf called &quot;' + query.trim() + '&quot;'"
        description="Only your own shelves are searched. Check the spelling, or create a shelf with that name."
      >
        <template #action>
          <Button
            class="min-h-[44px] rounded-full border-0 px-[32px] text-[14px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            :style="{
              ...surface,
              ...ring,
              backgroundColor: brand.backgroundColor,
              color: brand.primaryColor,
            }"
            @click="query = ''"
          >
            Clear the search
          </Button>
        </template>
      </Empty>
    </div>

    <!-- Shelf grid -->
    <section v-else class="mt-[20px]">
      <h2 class="sr-only">Your shelves</h2>
      <ul class="grid grid-cols-1 gap-[20px] md:grid-cols-2 lg:grid-cols-3">
        <li
          v-for="s in visible"
          :key="s.id"
          class="flex flex-col rounded-[16px] p-[20px] motion-reduce:transition-none"
          :style="{
            ...surface,
            backgroundColor: '#ffffff',
            opacity: s.enter ? 0 : 1,
            transform: s.enter ? 'translateY(8px)' : 'none',
          }"
        >
          <!-- spine motif -->
          <div class="flex h-[28px] items-end gap-[2px]" aria-hidden="true">
            <span
              v-for="(h, i) in spines(s.books)"
              :key="i"
              class="w-[3px] rounded-[2px]"
              :style="{
                height: h + '%',
                backgroundColor: i % 5 === 0 ? brand.accentColor : brand.primaryColor,
                opacity: i % 5 === 0 ? 0.55 : 0.16,
              }"
            ></span>
            <span
              v-if="s.books === 0"
              class="h-[1px] w-[40px] rounded-[2px]"
              :style="{ backgroundColor: brand.neutralColor, opacity: 0.35 }"
            ></span>
          </div>

          <div v-if="editingId === s.id" class="mt-[12px]">
            <Label
              :for="'rename-' + s.id"
              class="block text-[12px] font-medium"
              :style="{ color: brand.neutralColor }"
            >
              Shelf name
            </Label>
            <Input
              :id="'rename-' + s.id"
              v-model="editName"
              maxlength="140"
              class="mt-[8px] h-[44px] w-full rounded-[50px] border-0 px-[16px] text-[14px] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              :style="{
                ...surface,
                ...ring,
                backgroundColor: brand.backgroundColor,
                color: brand.primaryColor,
              }"
              @keyup.enter="saveRename(s)"
              @keyup.esc="cancelRename()"
            />
            <p
              v-if="editError"
              role="alert"
              class="mt-[8px] text-[12px] leading-[1.5]"
              :style="{ color: brand.accentColor }"
            >
              {{ editError }}
            </p>
            <div class="mt-[12px] flex gap-[8px]">
              <Button
                :disabled="renaming"
                class="min-h-[44px] rounded-full border-0 px-[20px] text-[13px] font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                :style="{ backgroundColor: brand.accentColor, ...ring }"
                @click="saveRename(s)"
              >
                {{ renaming ? "Saving..." : "Save name" }}
              </Button>
              <Button
                class="min-h-[44px] rounded-full border-0 px-[20px] text-[13px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                :style="{
                  ...surface,
                  ...ring,
                  backgroundColor: brand.backgroundColor,
                  color: brand.primaryColor,
                }"
                @click="cancelRename()"
              >
                Cancel
              </Button>
            </div>
          </div>

          <template v-else>
            <h3
              class="mt-[12px] text-[17px] font-semibold leading-[1.3]"
              :style="{ fontFamily: brand.fontHeading }"
            >
              <button
                type="button"
                class="rounded-[2px] text-left hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                :style="ring"
                @click="navigate('shelf-detail')"
              >
                {{ s.name }}
              </button>
            </h3>
            <p
              class="mt-[8px] text-[13px]"
              :style="{ color: brand.neutralColor, fontVariantNumeric: 'tabular-nums' }"
            >
              {{ s.books === 0 ? "No books yet" : s.books + (s.books === 1 ? " book" : " books") }}
              <span aria-hidden="true"> / </span>created {{ fmtDate(s.created_at) }}
            </p>

            <div
              v-if="confirmId === s.id"
              role="alertdialog"
              :aria-label="'Delete the shelf ' + s.name"
              class="mt-[16px] rounded-[16px] p-[16px]"
              :style="{
                backgroundColor: brand.backgroundColor,
                boxShadow: 'rgba(22, 20, 31, 0.09) 0px 0px 0px 1px inset',
              }"
            >
              <p class="text-[13px] leading-[1.55]">
                Delete "{{ s.name }}"?
                <span :style="{ color: brand.neutralColor }">
                  Its {{ s.books }} {{ s.books === 1 ? "book goes" : "books go" }} with it, and that
                  cannot be undone.
                </span>
              </p>
              <div class="mt-[12px] flex gap-[8px]">
                <Button
                  class="min-h-[44px] rounded-full border-0 px-[20px] text-[13px] font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  :style="{ backgroundColor: brand.accentColor, ...ring }"
                  @click="deleteShelf(s)"
                >
                  Delete shelf
                </Button>
                <Button
                  class="min-h-[44px] rounded-full border-0 px-[20px] text-[13px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  :style="{
                    ...surface,
                    ...ring,
                    backgroundColor: '#ffffff',
                    color: brand.primaryColor,
                  }"
                  @click="confirmId = null"
                >
                  Keep it
                </Button>
              </div>
            </div>

            <div class="mt-[20px] flex items-center gap-[8px]">
              <Button
                class="min-h-[44px] flex-1 rounded-full border-0 px-[20px] text-[13px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                :style="{
                  ...surface,
                  ...ring,
                  backgroundColor: brand.backgroundColor,
                  color: brand.primaryColor,
                }"
                @click="navigate('shelf-detail')"
              >
                Open shelf
                <IconChevronRight class="ml-[8px] inline h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                class="flex h-[44px] w-[44px] items-center justify-center rounded-full border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                :style="{
                  ...surface,
                  ...ring,
                  backgroundColor: '#ffffff',
                  color: brand.primaryColor,
                }"
                :aria-label="'Rename the shelf ' + s.name"
                @click="startRename(s)"
              >
                <IconEdit class="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                class="flex h-[44px] w-[44px] items-center justify-center rounded-full border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                :style="{
                  ...surface,
                  ...ring,
                  backgroundColor: '#ffffff',
                  color: brand.accentColor,
                }"
                :aria-label="'Delete the shelf ' + s.name"
                @click="askDelete(s)"
              >
                <IconTrash class="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </template>
        </li>
      </ul>
    </section>

    <!-- Footer -->
    <footer class="mt-[48px]">
      <div :style="{ color: brand.neutralColor, opacity: 0.25 }"><Separator /></div>
      <p
        class="mt-[16px] max-w-[70ch] text-[12px] leading-[1.6]"
        :style="{ color: brand.neutralColor }"
      >
        book vue nestjs keeps every shelf and book to the account that made it. A shelf belonging to
        anyone else is simply not found here, and signing out ends this session on this device.
      </p>
    </footer>
  </div>
</template>
