// =========================================================
// Guestbook — Adapter pattern (Day 1: localStorage)
//
// When ready for Supabase:
// 1. Create table `guestbook` with columns:
//      id (uuid default gen_random_uuid() primary key),
//      name (text not null),
//      message (text not null),
//      created_at (timestamptz default now())
// 2. Enable Row-Level Security (RLS) with public SELECT & INSERT policies
//    (and length checks on `name` / `message`).
// 3. Replace list() and add() inside `guestbookStore` with supabase.from('guestbook').
// =========================================================
const STORAGE_KEY = "ayush_guestbook_v1";

const SEED_ENTRIES = [
  {
    id: "seed-1",
    name: "Ayush",
    message:
      "First local entry. Backend moves to Supabase once the site layout feels right.",
    created_at: "2026-12-28T12:30:00.000Z",
    localSeed: true,
  },
  {
    id: "seed-2",
    name: "Bench Reminder",
    message: "Always check continuity before connecting the 3S LiPo.",
    created_at: "2026-10-04T03:15:00.000Z",
    localSeed: true,
  },
];

const readLocal = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...SEED_ENTRIES];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...SEED_ENTRIES];
  } catch {
    return [...SEED_ENTRIES];
  }
};

const writeLocal = (entries) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Storage quota or private browsing blocked — ignore gracefully.
  }
};

// Swap ONLY this object when migrating to Supabase.
const guestbookStore = {
  async list() {
    return readLocal().sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );
  },

  async add({ name, message }) {
    const entries = readLocal();
    const entry = {
      id: String(Date.now()),
      name,
      message,
      created_at: new Date().toISOString(),
    };
    entries.unshift(entry);
    writeLocal(entries);
    return entry;
  },

  async resetLocal() {
    writeLocal([...SEED_ENTRIES]);
  },
};

/* ---------- UI Binding ---------- */
const form = document.getElementById("gb-form");
const nameInput = document.getElementById("gb-name");
const msgInput = document.getElementById("gb-message");
const countEl = document.getElementById("gb-count");
const errorEl = document.getElementById("gb-error");
const totalEl = document.getElementById("gb-total");
const listEl = document.getElementById("gb-list");
const resetBtn = document.getElementById("gb-reset");

const formatDate = (iso) => {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
};

// Build nodes with textContent only (prevents stored XSS).
const createEntryNode = (entry) => {
  const li = document.createElement("li");
  li.className = "gb-entry";

  const top = document.createElement("div");
  top.className = "gb-entry-top";

  const nameSpan = document.createElement("span");
  nameSpan.className = "gb-entry-name";
  nameSpan.textContent = entry.name;

  if (entry.localSeed) {
    const badge = document.createElement("span");
    badge.className = "gb-badge";
    badge.textContent = "sample";
    nameSpan.appendChild(badge);
  }

  const dateSpan = document.createElement("span");
  dateSpan.className = "gb-entry-date";
  dateSpan.textContent = formatDate(entry.created_at);

  top.append(nameSpan, dateSpan);

  const msgP = document.createElement("p");
  msgP.className = "gb-entry-msg";
  msgP.textContent = entry.message;

  li.append(top, msgP);
  return li;
};

const render = async () => {
  const entries = await guestbookStore.list();
  listEl.replaceChildren(...entries.map(createEntryNode));
  totalEl.textContent = `${entries.length} ${
    entries.length === 1 ? "entry" : "entries"
  }`;
};

msgInput.addEventListener("input", () => {
  countEl.textContent = `${msgInput.value.length} / 240`;
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  const message = msgInput.value.trim();

  if (!name || !message) {
    errorEl.textContent = "Both name and message are required.";
    return;
  }

  errorEl.textContent = "";
  await guestbookStore.add({ name, message });
  form.reset();
  countEl.textContent = "0 / 240";
  await render();
});

resetBtn.addEventListener("click", async () => {
  await guestbookStore.resetLocal();
  await render();
});

render();