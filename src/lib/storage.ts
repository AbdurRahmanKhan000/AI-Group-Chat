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

  const squadMembers = ["claude-sonnet-4", "gemini-2.5-pro", "gpt-4o", "deepseek-r1"];
  const codeMembers = ["claude-sonnet-4", "deepseek-v3", "gpt-4.1"];
  const debateMembers = ["claude-sonnet-4", "gemini-2.5-pro", "gpt-4o", "deepseek-r1"];

  const rooms: ChatRoom[] = [
    {
      id: "room-all-star",
      name: "All-Star AI Council",
      emoji: "🧠",
      description: "Claude, Gemini, ChatGPT & DeepSeek together in one room",
      memberIds: squadMembers,
      modelRoles: roleMap(squadMembers),
      contextLimit: 20,
      debateRounds: 1,
      totalTokens: 0,
      totalCost: 0,
      createdAt: now - 3000,
      updatedAt: now,
    },
    {
      id: "room-code-squad",
      name: "Code & Architecture",
      emoji: "💻",
      description: "Fast coding, code reviews & system design",
      memberIds: codeMembers,
      modelRoles: roleMap(codeMembers, {
        "claude-sonnet-4": "Senior systems architect. Focus on clean abstractions, security, and maintainability.",
        "deepseek-v3": "Speedy full-stack engineer. Provide clean, copy-pasteable implementation code.",
        "gpt-4.1": "Strict code reviewer. Spot subtle bugs, edge cases, and performance bottlenecks.",
      }),
      contextLimit: 24,
      debateRounds: 1,
      totalTokens: 0,
      totalCost: 0,
      createdAt: now - 2000,
      updatedAt: now - 1000,
    },
    {
      id: "room-debate-club",
      name: "Debate Arena",
      emoji: "⚡",
      description: "Pit models against each other with Discuss Mode",
      memberIds: debateMembers,
      modelRoles: roleMap(debateMembers, {
        "claude-sonnet-4": "Careful ethicist & nuance finder. Highlight trade-offs and human impact.",
        "gemini-2.5-pro": "Evidence-driven synthesizer. Compare frameworks and look for broader patterns.",
        "gpt-4o": "Bold pragmatist & devil's advocate. Challenge consensus and push for concrete decisions.",
        "deepseek-r1": "First-principles logician. Test arguments for logical consistency and hidden assumptions.",
      }),
      contextLimit: 16,
      debateRounds: 2,
      totalTokens: 0,
      totalCost: 0,
      createdAt: now - 1000,
      updatedAt: now - 2000,
    },
  ];

  const messages: ChatMessage[] = [
    {
      id: "msg-welcome-1",
      roomId: "room-all-star",
      senderType: "system",
      senderId: "system",
      senderName: "System",
      content:
        "Welcome to your private AI Group Chat! Add your API keys (OpenRouter or direct Gemini / Claude / OpenAI / DeepSeek keys) in Settings, then type `@claude`, `@gemini`, `@gpt`, `@deepseek`, or `@all` to start chatting. All keys and chats stay 100% in your browser.",
      status: "done",
      createdAt: now,
    },
    {
      id: "msg-welcome-2",
      roomId: "room-code-squad",
      senderType: "system",
      senderId: "system",
      senderName: "System",
      content:
        "Tip: Hover over any AI reply and click Reply to quote-reply to that specific model, or use Summarize Older Chat in the top bar to keep long coding sessions fast and cheap.",
      status: "done",
      createdAt: now - 1000,
    },
    {
      id: "msg-welcome-3",
      roomId: "room-debate-club",
      senderType: "system",
      senderId: "system",
      senderName: "System",
      content:
        "Send a topic with `@all` and then click **Discuss** in the header to watch the models debate and respond to each other automatically!",
      status: "done",
      createdAt: now - 2000,
    },
  ];

  return { rooms, messages };
}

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

  return rooms.sort((a, b) => b.updatedAt - a.updatedAt);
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
