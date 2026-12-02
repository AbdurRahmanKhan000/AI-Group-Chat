import { BUILTIN_MODELS } from "./models";
import type { ApiKeys, ChatMessage, ChatRoom, ModelDefinition } from "./types";

const DB_NAME = "ai_group_chat_db";
const DB_VERSION = 1;
const ROOMS_STORE = "rooms";
const MESSAGES_STORE = "messages";

const KEYS_STORAGE = "ai_group_chat_keys_v1";
const THEME_STORAGE = "ai_group_chat_theme_v1";
const CUSTOM_MODELS_STORAGE = "ai_group_chat_custom_models_v1";

export const DEFAULT_API_KEYS: ApiKeys = {
  openrouter: "",
  openai: "",
  anthropic: "",
  google: "",
  deepseek: "",
  routingPreference: "direct_first",
};

export function loadApiKeys(): ApiKeys {
  if (typeof window === "undefined") return { ...DEFAULT_API_KEYS };
  try {
    const raw = window.localStorage.getItem(KEYS_STORAGE);
    if (!raw) return { ...DEFAULT_API_KEYS };
    const parsed = JSON.parse(raw) as Partial<ApiKeys>;
    return {
      openrouter: parsed.openrouter || "",
      openai: parsed.openai || "",
      anthropic: parsed.anthropic || "",
      google: parsed.google || "",
      deepseek: parsed.deepseek || "",
      routingPreference:
        parsed.routingPreference === "openrouter_first"
          ? "openrouter_first"
          : "direct_first",
    };
  } catch {
    return { ...DEFAULT_API_KEYS };
  }
}

export function saveApiKeys(keys: ApiKeys): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEYS_STORAGE, JSON.stringify(keys));
}

export function loadTheme(): "dark" | "light" {
  if (typeof window === "undefined") return "dark";
  const stored = window.localStorage.getItem(THEME_STORAGE);
  return stored === "light" ? "light" : "dark";
}

export function saveTheme(theme: "dark" | "light"): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(THEME_STORAGE, theme);
}

export function loadCustomModels(): ModelDefinition[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_MODELS_STORAGE);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomModels(models: ModelDefinition[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CUSTOM_MODELS_STORAGE, JSON.stringify(models));
}

export function hasAnyApiKey(keys: ApiKeys): boolean {
  return Boolean(
    keys.openrouter.trim() ||
      keys.openai.trim() ||
      keys.anthropic.trim() ||
      keys.google.trim() ||
      keys.deepseek.trim()
  );
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(ROOMS_STORE)) {
        db.createObjectStore(ROOMS_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(MESSAGES_STORE)) {
        const msgStore = db.createObjectStore(MESSAGES_STORE, {
          keyPath: "id",
        });
        msgStore.createIndex("roomId", "roomId", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function createStarterData(): { rooms: ChatRoom[]; messages: ChatMessage[] } {
  const now = Date.now();
  const roleMap = (ids: string[], overrides?: Record<string, string>) => {
    const out: Record<string, string> = {};
    for (const id of ids) {
      const m = BUILTIN_MODELS.find((x) => x.id === id);
      if (m) out[id] = overrides?.[id] || m.defaultRole;
    }
    return out;
  };

  const freeMembers = [
    "free-gpt-luna",
    "openrouter-free",
    "nemotron-3.5-super-free",
    "nemotron-3-ultra-free",
    "nemotron-3-nano-free",
    "liquid-lfm-3-free",
  ];
  const flagshipMembers = [
    "claude-sonnet-5.5",
    "gemini-4-hydrogen",
    "gpt-6.2-sol",
    "deepseek-v4.1-flash",
    "grok-4.3",
  ];
  const codeMembers = [
    "claude-sonnet-5.5",
    "deepseek-v4.1-flash",
    "free-gpt-luna",
  ];

  const rooms: ChatRoom[] = [
    {
      id: "room-free-squad",
      name: "Free AI Squad ($0)",
      emoji: "🆓",
      description: "GPT Free, Free Router, Nemotron & LiquidAI",
      memberIds: freeMembers,
      modelRoles: roleMap(freeMembers),
      contextLimit: 20,
      debateRounds: 1,
      lastMessagePreview: "Works free ($0)! Try @gpt-free or @all",
      totalTokens: 0,
      totalCost: 0,
      createdAt: now - 3000,
      updatedAt: now,
    },
    {
      id: "room-all-star",
      name: "Flagship AI Council",
      emoji: "🧠",
      description: "Claude 5.5, Gemini 4, GPT-6.2, DeepSeek V4.1 & Grok 4.3",
      memberIds: flagshipMembers,
      modelRoles: roleMap(flagshipMembers),
      contextLimit: 20,
      debateRounds: 1,
      lastMessagePreview: "Mention @claude, @gemini, @gpt, @deepseek, @grok or @all",
      totalTokens: 0,
      totalCost: 0,
      createdAt: now - 2000,
      updatedAt: now - 1000,
    },
    {
      id: "room-code-squad",
      name: "Code & Architecture",
      emoji: "💻",
      description: "Claude 5.5, DeepSeek V4.1 & GPT-6 Luna",
      memberIds: codeMembers,
      modelRoles: roleMap(codeMembers, {
        "claude-sonnet-5.5":
          "Senior systems architect. Focus on clean abstractions, security, and maintainability.",
        "deepseek-v4.1-flash":
          "Speedy full-stack engineer. Provide clean, copy-pasteable implementation code.",
        "free-gpt-luna":
          "Strict code reviewer. Spot subtle bugs, edge cases, and performance bottlenecks.",
      }),
      contextLimit: 24,
      debateRounds: 1,
      lastMessagePreview: "Ready for code reviews & system design",
      totalTokens: 0,
      totalCost: 0,
      createdAt: now - 1000,
      updatedAt: now - 2000,
    },
  ];

  const messages: ChatMessage[] = [];

  return { rooms, messages };
}

const DEPRECATED_MODEL_MAP: Record<string, string> = {
  "claude-sonnet-4": "claude-sonnet-5.5",
  "claude-3.5-sonnet": "claude-sonnet-5.5",
  "claude-3.7-sonnet": "claude-sonnet-5.5",
  "claude-3.5-haiku": "claude-sonnet-5.5",
  "claude-haiku-5.5": "claude-sonnet-5.5",
  "gemini-2.5-pro": "gemini-4-hydrogen",
  "gemini-2.5-flash": "gemini-4-hydrogen",
  "gemini-1.5-pro": "gemini-4-hydrogen",
  "gemini-1.5-flash": "gemini-4-hydrogen",
  "gemma-4-31b-free": "nemotron-3.5-super-free",
  "gemma-4-26b-free": "nemotron-3-nano-free",
  "ernie-5.5-flash-free": "liquid-lfm-3-free",
  "scaledown-toolcall-free": "openrouter-free",
  "recursive-flint-free": "openrouter-free",
  "nemotron-3.5-lightning-free": "nemotron-3.5-super-free",
  "gpt-4o": "gpt-6.2-sol",
  "gpt-4.1": "gpt-6.2-sol",
  "gpt-6-luna": "free-gpt-luna",
  "deepseek-r1": "deepseek-v4.1-flash",
  "deepseek-v3": "deepseek-v4.1-flash",
  "grok-3": "grok-4.3",
};

export async function initializeAndLoadRooms(): Promise<ChatRoom[]> {
  const db = await openDb();
  const rooms = await new Promise<ChatRoom[]>((resolve, reject) => {
    const tx = db.transaction(ROOMS_STORE, "readonly");
    const req = tx.objectStore(ROOMS_STORE).getAll();
    req.onsuccess = () => resolve((req.result as ChatRoom[]) || []);
    req.onerror = () => reject(req.error);
  });

  if (rooms.length === 0) {
    const starter = createStarterData();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([ROOMS_STORE, MESSAGES_STORE], "readwrite");
      const rStore = tx.objectStore(ROOMS_STORE);
      const mStore = tx.objectStore(MESSAGES_STORE);
      for (const r of starter.rooms) rStore.put(r);
      for (const m of starter.messages) mStore.put(m);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return starter.rooms.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  // Migrate any deprecated model IDs in existing rooms automatically
  const migratedRooms: ChatRoom[] = [];
  for (const room of rooms) {
    let changed = false;
    const nextMembers: string[] = [];
    for (const id of room.memberIds) {
      const mapped = DEPRECATED_MODEL_MAP[id] || id;
      if (mapped !== id) changed = true;
      if (!nextMembers.includes(mapped)) nextMembers.push(mapped);
    }
    if (changed) {
      const updated = { ...room, memberIds: nextMembers };
      await saveRoom(updated);
      migratedRooms.push(updated);
    } else {
      migratedRooms.push(room);
    }
  }

  // Ensure Free AI Squad ($0) exists even for returning users
  if (!migratedRooms.some((r) => r.id === "room-free-squad")) {
    const starterFree = createStarterData().rooms.find(
      (r) => r.id === "room-free-squad"
    );
    if (starterFree) {
      await saveRoom(starterFree);
      migratedRooms.unshift(starterFree);
    }
  }

  return migratedRooms.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveRoom(room: ChatRoom): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ROOMS_STORE, "readwrite");
    tx.objectStore(ROOMS_STORE).put(room);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteRoom(roomId: string): Promise<void> {
  const db = await openDb();
  const msgs = await loadRoomMessages(roomId);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([ROOMS_STORE, MESSAGES_STORE], "readwrite");
    tx.objectStore(ROOMS_STORE).delete(roomId);
    const mStore = tx.objectStore(MESSAGES_STORE);
    for (const m of msgs) mStore.delete(m.id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadRoomMessages(roomId: string): Promise<ChatMessage[]> {
  const db = await openDb();
  const msgs = await new Promise<ChatMessage[]>((resolve, reject) => {
    const tx = db.transaction(MESSAGES_STORE, "readonly");
    const index = tx.objectStore(MESSAGES_STORE).index("roomId");
    const req = index.getAll(roomId);
    req.onsuccess = () => resolve((req.result as ChatMessage[]) || []);
    req.onerror = () => reject(req.error);
  });
  return msgs.sort((a, b) => a.createdAt - b.createdAt);
}

export async function saveMessage(msg: ChatMessage): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(MESSAGES_STORE, "readwrite");
    tx.objectStore(MESSAGES_STORE).put(msg);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteMessage(messageId: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(MESSAGES_STORE, "readwrite");
    tx.objectStore(MESSAGES_STORE).delete(messageId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearRoomMessages(roomId: string): Promise<void> {
  const db = await openDb();
  const msgs = await loadRoomMessages(roomId);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(MESSAGES_STORE, "readwrite");
    const store = tx.objectStore(MESSAGES_STORE);
    for (const m of msgs) store.delete(m.id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllUserData(): Promise<void> {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEYS_STORAGE);
  window.localStorage.removeItem(CUSTOM_MODELS_STORAGE);
  await new Promise<void>((resolve) => {
    const req = window.indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}
