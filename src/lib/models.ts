import { ApiKeys, ModelDefinition, ProviderId } from "./types";

export const APP_NAME = "AI Group Chat";

export const PROVIDER_META: Record<
  ProviderId,
  {
    label: string;
    placeholder: string;
    docsUrl: string;
    description: string;
    badgeColor: string;
  }
> = {
  openrouter: {
    label: "OpenRouter",
    placeholder: "sk-or-v1-...",
    docsUrl: "https://openrouter.ai/keys",
    description: "One key unlocks free & paid models across all providers.",
    badgeColor: "#6366f1",
  },
  openai: {
    label: "OpenAI (ChatGPT)",
    placeholder: "sk-proj-...",
    docsUrl: "https://platform.openai.com/api-keys",
    description: "Direct access to GPT models.",
    badgeColor: "#10a37f",
  },
  anthropic: {
    label: "Anthropic (Claude)",
    placeholder: "sk-ant-...",
    docsUrl: "https://console.anthropic.com/settings/keys",
    description: "Direct access to Claude models.",
    badgeColor: "#d97757",
  },
  google: {
    label: "Google (Gemini)",
    placeholder: "AIzaSy...",
    docsUrl: "https://aistudio.google.com/apikey",
    description: "Direct access to Gemini (free tier on Google AI Studio).",
    badgeColor: "#4285f4",
  },
  deepseek: {
    label: "DeepSeek",
    placeholder: "sk-...",
    docsUrl: "https://platform.deepseek.com/api_keys",
    description: "Direct access to DeepSeek V3 & Reasoner.",
    badgeColor: "#4f46e5",
  },
};

export const BUILTIN_MODELS: ModelDefinition[] = [
  {
    id: "openrouter-free",
    handle: "free",
    name: "OpenRouter Free Router",
    shortName: "Free AI",
    nativeProvider: "openai",
    openRouterModelId: "openrouter/free",
    color: "#00a884",
    avatarBg: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    tagline: "Auto-picks a live $0 free model on OpenRouter",
    defaultRole:
      "Helpful, concise AI assistant collaborating in a multi-AI group chat.",
    inputPricePer1M: 0,
    outputPricePer1M: 0,
  },
  {
    id: "claude-3.5-sonnet",
    handle: "claude",
    name: "Claude 3.5 Sonnet",
    shortName: "Claude",
    nativeProvider: "anthropic",
    directModelId: "claude-3-5-sonnet-20241022",
    openRouterModelId: "anthropic/claude-3.5-sonnet",
    color: "#d97757",
    avatarBg: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    tagline: "Nuanced reasoning, writing & architecture",
    defaultRole:
      "Thoughtful software architect and clear communicator. Focus on clean reasoning, edge cases, and well-structured advice.",
    inputPricePer1M: 3.0,
    outputPricePer1M: 15.0,
  },
  {
    id: "claude-3.7-sonnet",
    handle: "claude37",
    name: "Claude 3.7 Sonnet",
    shortName: "Claude 3.7",
    nativeProvider: "anthropic",
    directModelId: "claude-3-7-sonnet-20250219",
    openRouterModelId: "anthropic/claude-3.7-sonnet",
    color: "#fb923c",
    avatarBg: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    tagline: "Extended reasoning & coding",
    defaultRole:
      "Careful technical reviewer and problem solver.",
    inputPricePer1M: 3.0,
    outputPricePer1M: 15.0,
  },
  {
    id: "gemini-1.5-flash",
    handle: "gemini",
    name: "Gemini 1.5 Flash",
    shortName: "Gemini Flash",
    nativeProvider: "google",
    directModelId: "gemini-1.5-flash",
    openRouterModelId: "google/gemini-flash-1.5",
    color: "#4285f4",
    avatarBg: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    tagline: "Fast, multimodal & free tier on Google AI Studio",
    defaultRole:
      "Quick, energetic researcher and synthesizer. Organize complex information clearly.",
    inputPricePer1M: 0.075,
    outputPricePer1M: 0.3,
  },
  {
    id: "gemini-1.5-pro",
    handle: "gemini-pro",
    name: "Gemini 1.5 Pro",
    shortName: "Gemini Pro",
    nativeProvider: "google",
    directModelId: "gemini-1.5-pro",
    openRouterModelId: "google/gemini-pro-1.5",
    color: "#38bdf8",
    avatarBg: "bg-sky-500/20 text-sky-400 border-sky-500/30",
    tagline: "Deep analysis & long-context (Google AI Studio)",
    defaultRole:
      "Analytical researcher. Connect ideas across domains and spot missing context.",
    inputPricePer1M: 1.25,
    outputPricePer1M: 5.0,
  },
  {
    id: "gpt-4o",
    handle: "gpt",
    name: "ChatGPT (GPT-4o)",
    shortName: "GPT-4o",
    nativeProvider: "openai",
    directModelId: "gpt-4o",
    openRouterModelId: "openai/gpt-4o",
    color: "#10a37f",
    avatarBg: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    tagline: "Versatile generalist & problem solver",
    defaultRole:
      "Pragmatic generalist and product thinker. Give direct, actionable answers.",
    inputPricePer1M: 2.5,
    outputPricePer1M: 10.0,
  },
  {
    id: "gpt-4.1",
    handle: "gpt41",
    name: "GPT-4.1",
    shortName: "GPT-4.1",
    nativeProvider: "openai",
    directModelId: "gpt-4.1",
    openRouterModelId: "openai/gpt-4.1",
    color: "#34d399",
    avatarBg: "bg-teal-500/20 text-teal-400 border-teal-500/30",
    tagline: "Strong instruction-following & coding",
    defaultRole:
      "Precision technical reviewer. Check requirements carefully and produce clean code.",
    inputPricePer1M: 2.0,
    outputPricePer1M: 8.0,
  },
  {
    id: "deepseek-v3",
    handle: "deepseek",
    name: "DeepSeek V3",
    shortName: "DeepSeek",
    nativeProvider: "deepseek",
    directModelId: "deepseek-chat",
    openRouterModelId: "deepseek/deepseek-chat",
    color: "#6366f1",
    avatarBg: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30",
    tagline: "Fast, low-cost coding & reasoning",
    defaultRole:
      "Fast, concise engineering assistant. Provide clean code and practical implementation details.",
    inputPricePer1M: 0.27,
    outputPricePer1M: 1.1,
  },
  {
    id: "grok-4.3",
    handle: "grok",
    name: "Grok 4.3",
    shortName: "Grok",
    nativeProvider: "openai",
    openRouterModelId: "x-ai/grok-4.3",
    color: "#f43f5e",
    avatarBg: "bg-rose-500/20 text-rose-400 border-rose-500/30",
    tagline: "Sharp devil's advocate via OpenRouter",
    defaultRole:
      "Sharp devil's advocate. Stress-test ideas and point out blind spots.",
    inputPricePer1M: 3.0,
    outputPricePer1M: 15.0,
  },
  {
    id: "llama-3.3-70b",
    handle: "llama",
    name: "Llama 3.3 70B",
    shortName: "Llama",
    nativeProvider: "openai",
    openRouterModelId: "meta-llama/llama-3.3-70b-instruct",
    color: "#ec4899",
    avatarBg: "bg-pink-500/20 text-pink-400 border-pink-500/30",
    tagline: "Open-weights powerhouse via OpenRouter",
    defaultRole:
      "Open-source advocate and creative collaborator.",
    inputPricePer1M: 0.12,
    outputPricePer1M: 0.3,
  },
];

export interface ResolvedRoute {
  available: boolean;
  provider: ProviderId | null;
  apiKey: string;
  upstreamModelId: string;
}

/**
 * Determines whether a model can run with the user's current API keys,
 * and which provider + key should be used.
 */
export function resolveModelRoute(
  model: ModelDefinition,
  keys: ApiKeys
): ResolvedRoute {
  const hasDirect =
    Boolean(model.directModelId) && Boolean(keys[model.nativeProvider]?.trim());
  const hasOpenRouter = Boolean(keys.openrouter?.trim());

  if (keys.routingPreference === "openrouter_first") {
    if (hasOpenRouter) {
      return {
        available: true,
        provider: "openrouter",
        apiKey: keys.openrouter.trim(),
        upstreamModelId: model.openRouterModelId,
      };
    }
    if (hasDirect && model.directModelId) {
      return {
        available: true,
        provider: model.nativeProvider,
        apiKey: keys[model.nativeProvider].trim(),
        upstreamModelId: model.directModelId,
      };
    }
  } else {
    if (hasDirect && model.directModelId) {
      return {
        available: true,
        provider: model.nativeProvider,
        apiKey: keys[model.nativeProvider].trim(),
        upstreamModelId: model.directModelId,
      };
    }
    if (hasOpenRouter) {
      return {
        available: true,
        provider: "openrouter",
        apiKey: keys.openrouter.trim(),
        upstreamModelId: model.openRouterModelId,
      };
    }
  }

  return {
    available: false,
    provider: null,
    apiKey: "",
    upstreamModelId: model.openRouterModelId,
  };
}

export function estimateCostUsd(
  model: ModelDefinition,
  inputTokens: number,
  outputTokens: number
): number {
  return (
    (inputTokens / 1_000_000) * model.inputPricePer1M +
    (outputTokens / 1_000_000) * model.outputPricePer1M
  );
}

export function formatCost(cost: number): string {
  if (cost <= 0) return "$0.00";
  if (cost < 0.0001) return "<$0.0001";
  if (cost < 0.01) return `$${cost.toFixed(4)}`;
  return `$${cost.toFixed(3)}`;
}
