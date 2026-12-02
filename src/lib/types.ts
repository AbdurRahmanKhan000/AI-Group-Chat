export type ProviderId =
  | "free_no_key"
  | "openrouter"
  | "openai"
  | "anthropic"
  | "google"
  | "deepseek";

export type RoutingPreference = "direct_first" | "openrouter_first";

export interface ApiKeys {
  openrouter: string;
  openai: string;
  anthropic: string;
  google: string;
  deepseek: string;
  routingPreference: RoutingPreference;
}

export interface ModelDefinition {
  id: string; // canonical internal id e.g. "claude-sonnet-4"
  handle: string; // @mention handle e.g. "claude"
  name: string; // display name e.g. "Claude Sonnet 4"
  shortName: string;
  nativeProvider: Exclude<ProviderId, "openrouter">;
  directModelId?: string;
  openRouterModelId: string;
  color: string; // hex color for WhatsApp group sender name & badge
  avatarBg: string;
  tagline: string;
  defaultRole: string;
  inputPricePer1M: number; // USD per 1M tokens (fallback estimate)
  outputPricePer1M: number;
  supportsReasoning?: boolean;
  isCustom?: boolean;
}

export interface ChatRoom {
  id: string;
  name: string;
  emoji: string;
  description: string;
  memberIds: string[]; // array of ModelDefinition.id
  modelRoles: Record<string, string>; // modelId -> custom persona/system prompt
  contextLimit: number; // number of recent messages to include (0 = all)
  contextSummary?: string; // summarized older conversation
  debateRounds: number; // default rounds for Discuss Mode
  lastMessagePreview?: string;
  lastSenderName?: string;
  totalTokens: number;
  totalCost: number;
  createdAt: number;
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderType: "user" | "ai" | "system";
  senderId: string; // "user" | "system" | modelId
  senderName: string;
  senderColor?: string;
  content: string;
  reasoning?: string;
  replyToId?: string;
  replyToSender?: string;
  replyToPreview?: string;
  inputTokens?: number;
  outputTokens?: number;
  cost?: number;
  routeUsed?: ProviderId;
  status: "streaming" | "done" | "error";
  errorMessage?: string;
  createdAt: number;
}
