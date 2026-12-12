<script setup>
import { ref, reactive, computed, onUnmounted } from "vue";
import { Button, Input, Label, Select, Tabs, Empty } from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";

const {
  IconPlus,
  IconSearch,
  IconCheck,
  IconClock,
  IconTrash,
  IconDownload,
  IconArrowLeft,
  IconAlertCircle,
  IconCheckCircle,
} = Icons;
const navigate = useNavigate();

const MAX_BOOKS_PER_SHELF = 50;

const rgba = (hex, a) => {
  const n = parseInt(String(hex).slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};
const line = rgba(brand.primaryColor, 0.09);
const surface = "rgba(255, 255, 255, 0.72)";
const depth = `rgba(255, 255, 255, 0.7) 0px 0px 8px 2px, ${rgba(brand.primaryColor, 0.09)} 0px 0px 0px 1px inset`;
const ease = "ease-[cubic-bezier(0.3,1.4,0.5,1)]";
const focusRing = {
  "--tw-ring-color": brand.accentColor,
  "--tw-ring-offset-color": brand.backgroundColor,
};
const card = { backgroundColor: surface, boxShadow: depth, borderRadius: "16px" };
const pill = { borderRadius: "50px" };

const shelf = { id: "shl_7f2", name: "Currently reading" };
const otherShelves = ref([
  { id: "shl_1a9", name: "To read", book_count: 50 },
  { id: "shl_3c4", name: "Finished 2026", book_count: 31 },
  { id: "shl_9b1", name: "Lent to friends", book_count: 4 },
]);

const books = ref([
  {
    id: "bk_41",
    title: "The Bee Sting",
    author: "Paul Murray",
    is_read: false,
    added: "Dec 11, 2026",
  },
  { id: "bk_40", title: "Orbital", author: "Samantha Harvey", is_read: true, added: "Dec 9, 2026" },
  {
    id: "bk_38",
    title: "Tomorrow, and Tomorrow, and Tomorrow",
    author: "Gabrielle Zevin",
    is_read: false,
    added: "Dec 5, 2026",
  },
  {
    id: "bk_35",
    title: "Piranesi",
    author: "Susanna Clarke",
    is_read: true,
    added: "Nov 28, 2026",
  },
  {
    id: "bk_31",
    title: "Klara and the Sun",
    author: "Kazuo Ishiguro",
    is_read: false,
    added: "Nov 21, 2026",
  },
  {
    id: "bk_28",
    title: "A Fine Balance",
    author: "Rohinton Mistry",
    is_read: true,
    added: "Nov 14, 2026",
  },
  {
    id: "bk_22",
    title: "Chess Story",
    author: "Stefan Zweig",
    is_read: true,
    added: "Oct 30, 2026",
  },
  {
    id: "bk_19",
    title: "The Overstory",
    author: "Richard Powers",
    is_read: false,
    added: "Oct 22, 2026",
  },
]);

const query = ref("");
const tab = ref("all");
const loading = ref(false);
const syncedAt = ref("09:14");
const notice = ref(null);
const panel = ref(null); // { id, mode }
const form = reactive({ title: "", author: "", errorTitle: "", errorAuthor: "" });
const edit = reactive({ title: "", author: "", errorTitle: "", errorAuthor: "" });
const move = reactive({ target: "", error: "" });
const togglingId = ref(null);
const toggleErrors = reactive({});
const removingId = ref(null);
const removeErrors = reactive({});
let timer = null;

const readCount = computed(() => books.value.filter((b) => b.is_read).length);
const slotsLeft = computed(() => MAX_BOOKS_PER_SHELF - books.value.length);
const isFull = computed(() => books.value.length >= MAX_BOOKS_PER_SHELF);

const tabs = computed(() => [
  { key: "all", label: `All ${books.value.length}` },
  { key: "unread", label: `Unread ${books.value.length - readCount.value}` },
  { key: "read", label: `Read ${readCount.value}` },
]);

const visible = computed(() => {
  const q = query.value.trim().toLowerCase();
  return books.value.filter((b) => {
    if (tab.value === "read" && !b.is_read) return false;
    if (tab.value === "unread" && b.is_read) return false;
    if (!q) return true;
    return (b.title + " " + b.author).toLowerCase().includes(q);
  });
});

const moveOptions = computed(() => [
  { value: "", label: "Choose a shelf" },
  ...otherShelves.value.map((s) => ({
    value: s.id,
    label: `${s.name} (${s.book_count} of ${MAX_BOOKS_PER_SHELF})`,
  })),
]);

function closePanel() {
  panel.value = null;
  move.error = "";
}

function openEdit(b) {
  panel.value = { id: b.id, mode: "edit" };
  edit.title = b.title;
  edit.author = b.author;
  edit.errorTitle = "";
  edit.errorAuthor = "";
}

function openMove(b) {
  panel.value = { id: b.id, mode: "move" };
  move.target = "";
  move.error = "";
}

function check(value, field) {
  const v = value.trim();
  if (!v) return field === "title" ? "Enter the book title." : "Enter the author.";
  if (v.length > 255) return `Keep the ${field} to 255 characters or fewer.`;
  return "";
}

function addBook() {
  form.errorTitle = check(form.title, "title");
  form.errorAuthor = check(form.author, "author");
  if (form.errorTitle || form.errorAuthor || isFull.value) return;
  const book = {
    id: "bk_" + Math.floor(Math.random() * 9000 + 100),
    title: form.title.trim(),
    author: form.author.trim(),
    is_read: false,
    added: "Dec 12, 2026",
  };
  books.value.unshift(book);
  notice.value = { text: `Added “${book.title}” to ${shelf.name}.`, undo: null };
  form.title = "";
  form.author = "";
  tab.value = "all";
  query.value = "";
}

function saveEdit(b) {
  edit.errorTitle = check(edit.title, "title");
  edit.errorAuthor = check(edit.author, "author");
  if (edit.errorTitle || edit.errorAuthor) return;
  b.title = edit.title.trim();
  b.author = edit.author.trim();
  notice.value = { text: `Saved changes to “${b.title}”.`, undo: null };
  closePanel();
}

function confirmMove(b) {
  const target = otherShelves.value.find((s) => s.id === move.target);
  if (!target) {
    move.error = "Choose a shelf to move this book to.";
    return;
  }
  if (target.book_count >= MAX_BOOKS_PER_SHELF) {
    move.error = `“${target.name}” is full. It holds ${MAX_BOOKS_PER_SHELF} of ${MAX_BOOKS_PER_SHELF} books. Remove a book there, or pick another shelf.`;
    return;
  }
  books.value = books.value.filter((x) => x.id !== b.id);
  target.book_count += 1;
  notice.value = { text: `Moved “${b.title}” to ${target.name}.`, undo: null };
  closePanel();
}

// [AC-025][AC-026] Toggles a book's read status through the API and reflects
// the status the server confirms, rather than assuming the request succeeded.
async function toggleRead(b) {
  if (togglingId.value) return;
  togglingId.value = b.id;
  delete toggleErrors[b.id];
  try {
    const nextRead = !b.is_read;
    const { data, error } = await api.PATCH("/books/{bookId}", {
      params: { path: { bookId: b.id } },
      body: { read: nextRead },
    });
    if (error || !data) {
      toggleErrors[b.id] = `“${b.title}” could not be updated. Try again.`;
      return;
    }
    b.is_read = data.read;
    notice.value = {
      text: `“${b.title}” is now marked ${data.read ? "read" : "unread"}.`,
      undo: null,
    };
  } finally {
    togglingId.value = null;
  }
}

// [AC-031] Deletes the book through the API and only takes it off the shelf
// once the server confirms it is gone.
async function removeBook(b) {
  if (removingId.value) return;
  removingId.value = b.id;
  delete removeErrors[b.id];
  try {
    const { error } = await api.DELETE("/books/{bookId}", {
      params: { path: { bookId: b.id } },
    });
    if (error) {
      removeErrors[b.id] = `“${b.title}” could not be removed. Try again.`;
      return;
    }
    const index = books.value.findIndex((x) => x.id === b.id);
    if (index !== -1) books.value.splice(index, 1);
    notice.value = { text: `Removed “${b.title}” from ${shelf.name}.`, undo: null };
    closePanel();
  } finally {
    removingId.value = null;
  }
}

function refresh() {
  if (loading.value) return;
  loading.value = true;
  notice.value = null;
  timer = setTimeout(() => {
    loading.value = false;
    syncedAt.value = "just now";
  }, 800);
}

function focusTitle() {
  const el = document.getElementById("book-title");
  if (el) el.focus();
}

onUnmounted(() => {
  if (timer) clearTimeout(timer);
});
</script>

<template>
  <div
    class="min-h-full"
    :style="{
      backgroundColor: brand.backgroundColor,
      color: brand.primaryColor,
      fontFamily: brand.fontBody,
    }"
  >
    <div class="mx-auto w-full max-w-[1240px] px-4 py-5 sm:px-5">
      <Button
        class="inline-flex min-h-[44px] items-center gap-2 px-4 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        :style="{
          ...pill,
          ...focusRing,
          backgroundColor: 'transparent',
          color: brand.neutralColor,
          border: `1px solid ${line}`,
        }"
        @click="navigate('shelves')"
      >
        <IconArrowLeft class="h-4 w-4" aria-hidden="true" />
        My shelves
      </Button>

      <header class="mt-3 p-5" :style="card">
        <div class="flex flex-wrap items-start justify-between gap-5">
          <div class="min-w-0">
            <h1
              class="text-[32px] font-semibold leading-tight tracking-tight"
              :style="{ fontFamily: brand.fontHeading }"
            >
              {{ shelf.name }}
            </h1>
            <p
              class="mt-2 max-w-[62ch] text-[14px] leading-6"
              :style="{ color: brand.neutralColor, fontVariantNumeric: 'tabular-nums' }"
            >
              {{ books.length }} of {{ MAX_BOOKS_PER_SHELF }} books, newest added first.
              {{ readCount }} read, {{ books.length - readCount }} still to finish.
            </p>
          </div>
          <div class="flex items-center gap-2">
            <span
              class="inline-flex min-h-[36px] items-center gap-2 px-3 text-[12px]"
              :style="{
                ...pill,
                color: brand.neutralColor,
                border: `1px solid ${line}`,
                fontVariantNumeric: 'tabular-nums',
              }"
            >
              <IconClock class="h-3.5 w-3.5" aria-hidden="true" />
              Updated {{ syncedAt }}
            </span>
            <Button
              class="inline-flex min-h-[44px] items-center gap-2 px-4 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50"
              :style="{
                ...pill,
                ...focusRing,
                backgroundColor: 'transparent',
                color: brand.primaryColor,
                border: `1px solid ${line}`,
              }"
              :disabled="loading"
              @click="refresh"
            >
              <IconDownload class="h-4 w-4" aria-hidden="true" />
              {{ loading ? "Loading books" : "Reload books" }}
            </Button>
          </div>
        </div>

        <div class="mt-5">
          <div class="flex gap-[2px]" aria-hidden="true">
            <span
              v-for="i in MAX_BOOKS_PER_SHELF"
              :key="i"
              class="h-3 flex-1 transition-colors duration-200"
              :style="{
                borderRadius: '2px',
                backgroundColor:
                  i <= books.length ? brand.accentColor : rgba(brand.primaryColor, 0.1),
              }"
            ></span>
          </div>
          <p
            class="mt-2 text-[12px]"
            :style="{ color: brand.neutralColor, fontVariantNumeric: 'tabular-nums' }"
          >
            Shelf capacity: {{ books.length }} of {{ MAX_BOOKS_PER_SHELF }} slots used,
            <span :style="{ color: slotsLeft <= 5 ? brand.accentColor : brand.neutralColor }"
              >{{ slotsLeft }} left</span
            >.
          </p>
        </div>
      </header>

      <p
        v-if="notice"
        role="status"
        class="mt-3 flex flex-wrap items-center gap-3 px-5 py-3 text-[13px]"
        :style="{
          ...pill,
          backgroundColor: rgba(brand.accentColor, 0.08),
          color: brand.primaryColor,
        }"
      >
        <IconCheckCircle
          class="h-4 w-4 shrink-0"
          :style="{ color: brand.accentColor }"
          aria-hidden="true"
        />
        {{ notice.text }}
        <Button
          v-if="notice.undo"
          class="min-h-[36px] px-3 text-[13px] font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          :style="{
            ...pill,
            ...focusRing,
            backgroundColor: 'transparent',
            color: brand.accentColor,
          }"
          @click="notice.undo()"
        >
          Put it back
        </Button>
      </p>

      <div class="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="list-heading" class="min-w-0" @keydown.escape="closePanel">
          <div class="flex flex-wrap items-end justify-between gap-3">
            <h2 id="list-heading" class="text-[17px] font-semibold">Books on this shelf</h2>
            <div>
              <Label
                for="shelf-search"
                class="block text-[12px]"
                :style="{ color: brand.neutralColor }"
              >
                Search this shelf
              </Label>
              <div class="relative mt-1">
                <IconSearch
                  class="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2"
                  :style="{ color: brand.neutralColor }"
                  aria-hidden="true"
                />
                <Input
                  id="shelf-search"
                  v-model="query"
                  type="search"
                  placeholder="Title or author"
                  class="min-h-[44px] w-[260px] max-w-full pl-10 pr-4 text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  :style="{
                    ...pill,
                    ...focusRing,
                    backgroundColor: surface,
                    border: `1px solid ${line}`,
                    color: brand.primaryColor,
                  }"
                />
              </div>
            </div>
          </div>

          <div class="mt-3">
            <Tabs v-model="tab" :tabs="tabs" />
          </div>

          <div class="mt-3 overflow-hidden" :style="card">
            <ul v-if="loading" class="divide-y" :style="{ borderColor: line }">
              <li
                v-for="n in 4"
                :key="n"
                class="flex items-center gap-3 px-5 py-4 motion-safe:animate-pulse"
              >
                <span
                  class="h-10 w-[3px]"
                  :style="{ backgroundColor: rgba(brand.primaryColor, 0.12), borderRadius: '2px' }"
                ></span>
                <span class="flex-1 space-y-2">
                  <span
                    class="block h-4 w-2/5"
                    :style="{ backgroundColor: rgba(brand.primaryColor, 0.1), borderRadius: '2px' }"
                  ></span>
                  <span
                    class="block h-3 w-1/4"
                    :style="{
                      backgroundColor: rgba(brand.primaryColor, 0.07),
                      borderRadius: '2px',
                    }"
                  ></span>
                </span>
                <span
                  class="h-7 w-20"
                  :style="{ backgroundColor: rgba(brand.primaryColor, 0.07), borderRadius: '50px' }"
                ></span>
              </li>
            </ul>

            <div v-else-if="books.length === 0" class="px-5 py-8">
              <Empty
                title="This shelf is empty"
                description="Add the first book with its title and author. The shelf holds up to 50 books."
              >
                <template #action>
                  <Button
                    class="min-h-[44px] px-5 text-[14px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                    :style="{
                      ...pill,
                      ...focusRing,
                      backgroundColor: brand.accentColor,
                      color: '#ffffff',
                    }"
                    @click="focusTitle"
                  >
                    Add the first book
                  </Button>
                </template>
              </Empty>
            </div>

            <div v-else-if="visible.length === 0" class="px-5 py-8">
              <Empty
                :title="
                  query
                    ? `No books match “${query}”`
                    : tab === 'read'
                      ? 'Nothing marked read yet'
                      : 'Every book here is read'
                "
                :description="
                  query
                    ? 'Try part of a title or an author\'s surname, or clear the search to see all 8 books.'
                    : tab === 'read'
                      ? 'Mark a book read from its row and it will show up here.'
                      : 'Well done. Add a new book or switch back to all books.'
                "
              >
                <template #action>
                  <Button
                    class="min-h-[44px] px-5 text-[14px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                    :style="{
                      ...pill,
                      ...focusRing,
                      backgroundColor: 'transparent',
                      color: brand.primaryColor,
                      border: `1px solid ${line}`,
                    }"
                    @click="
                      query = '';
                      tab = 'all';
                    "
                  >
                    Show all books
                  </Button>
                </template>
              </Empty>
            </div>

            <TransitionGroup
              v-else
              tag="ul"
              class="divide-y"
              :style="{ borderColor: line }"
              :enter-active-class="`transition duration-300 ${ease} motion-reduce:transition-none`"
              enter-from-class="opacity-0 -translate-y-1"
              :leave-active-class="`transition duration-200 ${ease} motion-reduce:transition-none`"
              leave-to-class="opacity-0"
            >
              <li v-for="b in visible" :key="b.id">
                <div class="flex flex-wrap items-center gap-3 px-5 py-4">
                  <span
                    class="h-10 w-[3px] shrink-0 transition-colors duration-200"
                    :style="{
                      borderRadius: '2px',
                      backgroundColor: b.is_read
                        ? brand.accentColor
                        : rgba(brand.primaryColor, 0.18),
                    }"
                    aria-hidden="true"
                  ></span>
                  <div class="min-w-0 flex-1 basis-[220px]">
                    <h3 class="truncate text-[15px] font-semibold">{{ b.title }}</h3>
                    <p class="truncate text-[13px]" :style="{ color: brand.neutralColor }">
                      {{ b.author }}
                    </p>
                  </div>
                  <p
                    class="text-[13px]"
                    :style="{ color: brand.neutralColor, fontVariantNumeric: 'tabular-nums' }"
                  >
                    Added {{ b.added }}
                  </p>
                  <span
                    class="inline-flex min-h-[28px] items-center gap-1 px-3 text-[12px] font-medium"
                    :style="
                      b.is_read
                        ? {
                            ...pill,
                            backgroundColor: rgba(brand.accentColor, 0.1),
                            color: brand.accentColor,
                          }
                        : { ...pill, color: brand.neutralColor, border: `1px solid ${line}` }
                    "
                  >
                    <IconCheck v-if="b.is_read" class="h-3.5 w-3.5" aria-hidden="true" />
                    {{ b.is_read ? "Read" : "Unread" }}
                  </span>
                  <div class="flex items-center gap-2">
                    <Button
                      class="min-h-[44px] px-4 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50"
                      :style="{
                        ...pill,
                        ...focusRing,
                        backgroundColor: 'transparent',
                        color: brand.accentColor,
                        border: `1px solid ${rgba(brand.accentColor, 0.35)}`,
                      }"
                      :disabled="togglingId === b.id"
                      @click="toggleRead(b)"
                    >
                      {{
                        togglingId === b.id
                          ? "Updating..."
                          : b.is_read
                            ? "Mark unread"
                            : "Mark read"
                      }}
                    </Button>
                    <Button
                      class="min-h-[44px] px-3 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                      :style="{
                        ...pill,
                        ...focusRing,
                        backgroundColor: 'transparent',
                        color: brand.neutralColor,
                      }"
                      @click="openEdit(b)"
                    >
                      Edit
                    </Button>
                    <Button
                      class="min-h-[44px] px-3 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                      :style="{
                        ...pill,
                        ...focusRing,
                        backgroundColor: 'transparent',
                        color: brand.neutralColor,
                      }"
                      @click="openMove(b)"
                    >
                      Move
                    </Button>
                    <Button
                      class="min-h-[44px] px-3 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                      :style="{
                        ...pill,
                        ...focusRing,
                        backgroundColor: 'transparent',
                        color: brand.neutralColor,
                      }"
                      @click="panel = { id: b.id, mode: 'delete' }"
                    >
                      Remove
                    </Button>
                  </div>
                </div>
                <p
                  v-if="toggleErrors[b.id]"
                  role="alert"
                  class="mx-5 mb-3 flex items-start gap-2 text-[13px]"
                  :style="{ color: brand.accentColor }"
                >
                  <IconAlertCircle class="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                  {{ toggleErrors[b.id] }}
                </p>

                <Transition
                  :enter-active-class="`transition duration-250 ${ease} motion-reduce:transition-none`"
                  enter-from-class="opacity-0 -translate-y-1"
                  leave-active-class="transition duration-200 motion-reduce:transition-none"
                  leave-to-class="opacity-0"
                >
                  <div
                    v-if="panel && panel.id === b.id"
                    class="mx-5 mb-4 p-5"
                    :style="{
                      borderRadius: '16px',
                      backgroundColor: rgba(brand.primaryColor, 0.04),
                    }"
                  >
                    <form
                      v-if="panel.mode === 'edit'"
                      class="grid gap-3 sm:grid-cols-2"
                      @submit.prevent="saveEdit(b)"
                    >
                      <div>
                        <Label
                          :for="`t-${b.id}`"
                          class="block text-[12px]"
                          :style="{ color: brand.neutralColor }"
                          >Title</Label
                        >
                        <Input
                          :id="`t-${b.id}`"
                          v-model="edit.title"
                          class="mt-1 min-h-[44px] w-full px-4 text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                          :style="{
                            ...pill,
                            ...focusRing,
                            backgroundColor: surface,
                            border: `1px solid ${edit.errorTitle ? brand.accentColor : line}`,
                          }"
                        />
                        <p
                          v-if="edit.errorTitle"
                          role="alert"
                          class="mt-1 px-4 text-[12px]"
                          :style="{ color: brand.accentColor }"
                        >
                          {{ edit.errorTitle }}
                        </p>
                      </div>
                      <div>
                        <Label
                          :for="`a-${b.id}`"
                          class="block text-[12px]"
                          :style="{ color: brand.neutralColor }"
                          >Author</Label
                        >
                        <Input
                          :id="`a-${b.id}`"
                          v-model="edit.author"
                          class="mt-1 min-h-[44px] w-full px-4 text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                          :style="{
                            ...pill,
                            ...focusRing,
                            backgroundColor: surface,
                            border: `1px solid ${edit.errorAuthor ? brand.accentColor : line}`,
                          }"
                        />
                        <p
                          v-if="edit.errorAuthor"
                          role="alert"
                          class="mt-1 px-4 text-[12px]"
                          :style="{ color: brand.accentColor }"
                        >
                          {{ edit.errorAuthor }}
                        </p>
                      </div>
                      <div class="flex items-center gap-2 sm:col-span-2">
                        <Button
                          type="submit"
                          class="min-h-[44px] px-5 text-[14px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                          :style="{
                            ...pill,
                            ...focusRing,
                            backgroundColor: brand.accentColor,
                            color: '#ffffff',
                          }"
                        >
                          Save changes
                        </Button>
                        <Button
                          type="button"
                          class="min-h-[44px] px-4 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                          :style="{
                            ...pill,
                            ...focusRing,
                            backgroundColor: 'transparent',
                            color: brand.neutralColor,
                            border: `1px solid ${line}`,
                          }"
                          @click="closePanel"
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>

                    <form
                      v-else-if="panel.mode === 'move'"
                      class="flex flex-wrap items-end gap-3"
                      @submit.prevent="confirmMove(b)"
                    >
                      <div class="min-w-[240px] flex-1">
                        <Label
                          :for="`m-${b.id}`"
                          class="block text-[12px]"
                          :style="{ color: brand.neutralColor }"
                        >
                          Move “{{ b.title }}” to shelf
                        </Label>
                        <Select
                          :id="`m-${b.id}`"
                          v-model="move.target"
                          :options="moveOptions"
                          class="mt-1 min-h-[44px] w-full px-4 text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                          :style="{
                            ...pill,
                            ...focusRing,
                            backgroundColor: surface,
                            border: `1px solid ${move.error ? brand.accentColor : line}`,
                          }"
                        />
                      </div>
                      <Button
                        type="submit"
                        class="min-h-[44px] px-5 text-[14px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                        :style="{
                          ...pill,
                          ...focusRing,
                          backgroundColor: brand.accentColor,
                          color: '#ffffff',
                        }"
                      >
                        Move book
                      </Button>
                      <Button
                        type="button"
                        class="min-h-[44px] px-4 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                        :style="{
                          ...pill,
                          ...focusRing,
                          backgroundColor: 'transparent',
                          color: brand.neutralColor,
                          border: `1px solid ${line}`,
                        }"
                        @click="closePanel"
                      >
                        Cancel
                      </Button>
                      <p
                        v-if="move.error"
                        role="alert"
                        class="flex w-full items-start gap-2 text-[13px]"
                        :style="{ color: brand.accentColor }"
                      >
                        <IconAlertCircle class="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                        {{ move.error }}
                      </p>
                    </form>

                    <div
                      v-else
                      role="alertdialog"
                      :aria-label="`Remove ${b.title}`"
                      class="flex flex-wrap items-center justify-between gap-3"
                    >
                      <p class="text-[14px]">
                        Remove “{{ b.title }}” from {{ shelf.name }}? You can put it back straight
                        after.
                      </p>
                      <span class="flex items-center gap-2">
                        <Button
                          class="min-h-[44px] px-4 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50"
                          :style="{
                            ...pill,
                            ...focusRing,
                            backgroundColor: 'transparent',
                            color: brand.neutralColor,
                            border: `1px solid ${line}`,
                          }"
                          :disabled="removingId === b.id"
                          @click="closePanel"
                        >
                          Keep it
                        </Button>
                        <Button
                          class="min-h-[44px] px-5 text-[14px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50"
                          :style="{
                            ...pill,
                            ...focusRing,
                            backgroundColor: brand.primaryColor,
                            color: '#ffffff',
                          }"
                          :disabled="removingId === b.id"
                          @click="removeBook(b)"
                        >
                          <IconTrash class="mr-2 inline h-4 w-4" aria-hidden="true" />{{
                            removingId === b.id ? "Removing..." : "Remove book"
                          }}
                        </Button>
                      </span>
                      <p
                        v-if="removeErrors[b.id]"
                        role="alert"
                        class="flex w-full items-start gap-2 text-[13px]"
                        :style="{ color: brand.accentColor }"
                      >
                        <IconAlertCircle class="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                        {{ removeErrors[b.id] }}
                      </p>
                    </div>
                  </div>
                </Transition>
              </li>
            </TransitionGroup>
          </div>
        </section>

        <aside class="space-y-5">
          <section aria-labelledby="add-heading" class="p-5" :style="card">
            <h2 id="add-heading" class="text-[17px] font-semibold">Add a book</h2>
            <p class="mt-1 text-[13px]" :style="{ color: brand.neutralColor }">
              Both the title and the author are needed. New books go to the top of the shelf.
            </p>

            <p
              v-if="isFull"
              role="alert"
              class="mt-3 flex items-start gap-2 p-4 text-[13px]"
              :style="{
                borderRadius: '16px',
                backgroundColor: rgba(brand.accentColor, 0.1),
                color: brand.primaryColor,
              }"
            >
              <IconAlertCircle
                class="mt-[2px] h-4 w-4 shrink-0"
                :style="{ color: brand.accentColor }"
                aria-hidden="true"
              />
              This shelf is full. It holds {{ MAX_BOOKS_PER_SHELF }} of
              {{ MAX_BOOKS_PER_SHELF }} books. Move or remove one before you add another.
            </p>

            <form class="mt-3 space-y-3" @submit.prevent="addBook">
              <div>
                <div class="flex items-baseline justify-between">
                  <Label for="book-title" class="text-[12px]" :style="{ color: brand.neutralColor }"
                    >Title</Label
                  >
                  <span
                    class="text-[11px]"
                    :style="{ color: brand.neutralColor, fontVariantNumeric: 'tabular-nums' }"
                  >
                    {{ form.title.length }}/255
                  </span>
                </div>
                <Input
                  id="book-title"
                  v-model="form.title"
                  placeholder="Long Island Compromise"
                  :disabled="isFull"
                  class="mt-1 min-h-[44px] w-full px-4 text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50"
                  :style="{
                    ...pill,
                    ...focusRing,
                    backgroundColor: surface,
                    border: `1px solid ${form.errorTitle ? brand.accentColor : line}`,
                    color: brand.primaryColor,
                  }"
                />
                <p
                  v-if="form.errorTitle"
                  role="alert"
                  class="mt-1 px-4 text-[12px]"
                  :style="{ color: brand.accentColor }"
                >
                  {{ form.errorTitle }}
                </p>
              </div>
              <div>
                <div class="flex items-baseline justify-between">
                  <Label
                    for="book-author"
                    class="text-[12px]"
                    :style="{ color: brand.neutralColor }"
                    >Author</Label
                  >
                  <span
                    class="text-[11px]"
                    :style="{ color: brand.neutralColor, fontVariantNumeric: 'tabular-nums' }"
                  >
                    {{ form.author.length }}/255
                  </span>
                </div>
                <Input
                  id="book-author"
                  v-model="form.author"
                  placeholder="Taffy Brodesser-Akner"
                  :disabled="isFull"
                  class="mt-1 min-h-[44px] w-full px-4 text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50"
                  :style="{
                    ...pill,
                    ...focusRing,
                    backgroundColor: surface,
                    border: `1px solid ${form.errorAuthor ? brand.accentColor : line}`,
                    color: brand.primaryColor,
                  }"
                />
                <p
                  v-if="form.errorAuthor"
                  role="alert"
                  class="mt-1 px-4 text-[12px]"
                  :style="{ color: brand.accentColor }"
                >
                  {{ form.errorAuthor }}
                </p>
              </div>
              <Button
                type="submit"
                :disabled="isFull"
                class="flex min-h-[48px] w-full items-center justify-center gap-2 text-[15px] font-semibold transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 motion-safe:active:scale-[0.98] disabled:opacity-50"
                :style="{
                  ...pill,
                  ...focusRing,
                  backgroundColor: brand.accentColor,
                  color: '#ffffff',
                }"
              >
                <IconPlus class="h-4 w-4" aria-hidden="true" />
                Add to {{ shelf.name }}
              </Button>
            </form>
          </section>

          <section aria-labelledby="shelves-heading" class="p-5" :style="card">
            <h2 id="shelves-heading" class="text-[17px] font-semibold">Your other shelves</h2>
            <ul class="mt-3 space-y-2">
              <li
                v-for="s in otherShelves"
                :key="s.id"
                class="flex items-center justify-between gap-3 px-4 py-2 text-[13px]"
                :style="{ ...pill, border: `1px solid ${line}` }"
              >
                <span class="truncate">{{ s.name }}</span>
                <span
                  class="shrink-0 text-[12px]"
                  :style="{
                    color:
                      s.book_count >= MAX_BOOKS_PER_SHELF ? brand.accentColor : brand.neutralColor,
                    fontVariantNumeric: 'tabular-nums',
                  }"
                >
                  {{ s.book_count >= MAX_BOOKS_PER_SHELF ? "Full, 50" : s.book_count + " books" }}
                </span>
              </li>
            </ul>
          </section>
        </aside>
      </div>

      <footer class="mt-5 px-5 py-4 text-[12px]" :style="{ color: brand.neutralColor }">
        Shelves and books in book vue nestjs are private to the account that created them. Nobody
        else can open this shelf.
      </footer>
    </div>
  </div>
</template>
