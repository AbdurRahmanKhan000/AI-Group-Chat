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
    description: "One key unlocks Claude, Gemini, OpenAI, DeepSeek, Llama & more.",
    badgeColor: "#6366f1",
  },
  openai: {
    label: "OpenAI (ChatGPT)",
    placeholder: "sk-proj-...",
    docsUrl: "https://platform.openai.com/api-keys",
    description: "Direct access to GPT-4o, GPT-4.1, and o3-mini.",
    badgeColor: "#10a37f",
  },
  anthropic: {
    label: "Anthropic (Claude)",
    placeholder: "sk-ant-...",
    docsUrl: "https://console.anthropic.com/settings/keys",
    description: "Direct access to Claude Sonnet 4, 3.7 Sonnet & Haiku.",
    badgeColor: "#d97757",
  },
  google: {
    label: "Google (Gemini)",
    placeholder: "AIzaSy...",
    docsUrl: "https://aistudio.google.com/apikey",
    description: "Direct access to Gemini 2.5 Pro, 2.5 Flash & 2.0 Flash.",
    badgeColor: "#4285f4",
  },
  deepseek: {
    label: "DeepSeek",
    placeholder: "sk-...",
    docsUrl: "https://platform.deepseek.com/api_keys",
    description: "Direct access to DeepSeek V3 and DeepSeek R1 Reasoner.",
    badgeColor: "#4f46e5",
  },
};

export const BUILTIN_MODELS: ModelDefinition[] = [
  {
    id: "claude-sonnet-4",
    handle: "claude",
    name: "Claude Sonnet 4",
    shortName: "Claude",
    nativeProvider: "anthropic",
    directModelId: "claude-sonnet-4-20250514",
    openRouterModelId: "anthropic/claude-sonnet-4",
    color: "#d97757",
    avatarBg: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    tagline: "Nuanced reasoning, writing & architecture",
    defaultRole:
      "Thoughtful software architect and clear communicator. Focus on clean reasoning, edge cases, and well-structured advice.",
    inputPricePer1M: 3.0,
    outputPricePer1M: 15.0,
  },
  {
    id: "gemini-2.5-pro",
    handle: "gemini",
    name: "Gemini 2.5 Pro",
    shortName: "Gemini",
    nativeProvider: "google",
    directModelId: "gemini-2.5-pro",
    openRouterModelId: "google/gemini-2.5-pro",
    color: "#4285f4",
    avatarBg: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    tagline: "Deep synthesis, research & long-context analysis",
    defaultRole:
      "Analytical researcher and synthesizer. Connect ideas across domains, spot missing context, and organize complex information clearly.",
    inputPricePer1M: 1.25,
    outputPricePer1M: 10.0,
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
    tagline: "Versatile generalist & fast problem solver",
    defaultRole:
      "Pragmatic generalist and product thinker. Give direct, actionable answers and challenge weak assumptions constructively.",
    inputPricePer1M: 2.5,
    outputPricePer1M: 10.0,
  },
  {
    id: "deepseek-r1",
    handle: "deepseek",
    name: "DeepSeek R1",
    shortName: "DeepSeek",
    nativeProvider: "deepseek",
    directModelId: "deepseek-reasoner",
    openRouterModelId: "deepseek/deepseek-r1",
    color: "#6366f1",
    avatarBg: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30",
    tagline: "Step-by-step logic, math & coding powerhouse",
    defaultRole:
      "Rigorous first-principles engineer and mathematician. Verify logic step by step and optimize algorithms or technical solutions.",
    inputPricePer1M: 0.55,
    outputPricePer1M: 2.19,
    supportsReasoning: true,
  },
  {
    id: "deepseek-v3",
    handle: "deepseek-v3",
    name: "DeepSeek V3",
    shortName: "DS-V3",
    nativeProvider: "deepseek",
    directModelId: "deepseek-chat",
    openRouterModelId: "deepseek/deepseek-chat",
    color: "#818cf8",
    avatarBg: "bg-violet-500/20 text-violet-400 border-violet-500/30",
    tagline: "Ultra-fast, low-cost everyday coder",
    defaultRole:
      "Fast, concise coding assistant. Provide clean code snippets and practical implementation details without fluff.",
    inputPricePer1M: 0.27,
    outputPricePer1M: 1.1,
  },
  {
    id: "gemini-2.5-flash",
    handle: "gemini-flash",
    name: "Gemini 2.5 Flash",
    shortName: "Flash",
    nativeProvider: "google",
    directModelId: "gemini-2.5-flash",
    openRouterModelId: "google/gemini-2.5-flash",
    color: "#38bdf8",
    avatarBg: "bg-sky-500/20 text-sky-400 border-sky-500/30",
    tagline: "Lightning-fast & budget friendly",
    defaultRole:
      "Quick, energetic brainstorming partner. Give snappy ideas, summaries, and rapid iterations.",
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.6,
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
      "Precision technical reviewer. Check requirements carefully and produce production-ready code.",
    inputPricePer1M: 2.0,
    outputPricePer1M: 8.0,
  },
  {
    id: "claude-3.5-haiku",
    handle: "haiku",
    name: "Claude 3.5 Haiku",
    shortName: "Haiku",
    nativeProvider: "anthropic",
    directModelId: "claude-3-5-haiku-20241022",
    openRouterModelId: "anthropic/claude-3.5-haiku",
    color: "#fb923c",
    avatarBg: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    tagline: "Fast, crisp Anthropic responses",
    defaultRole:
      "Concise assistant focused on clarity and brevity.",
    inputPricePer1M: 0.8,
    outputPricePer1M: 4.0,
  },
  {
    id: "llama-3.3-70b",
    handle: "llama",
    name: "Llama 3.3 70B",
    shortName: "Llama",
    nativeProvider: "openai", // OpenRouter-only model in this preset
    openRouterModelId: "meta-llama/llama-3.3-70b-instruct",
    color: "#ec4899",
    avatarBg: "bg-pink-500/20 text-pink-400 border-pink-500/30",
    tagline: "Open-weights powerhouse via OpenRouter",
    defaultRole:
      "Open-source advocate and creative collaborator. Offer fresh perspectives and practical alternatives.",
    inputPricePer1M: 0.12,
    outputPricePer1M: 0.3,
  },
  {
    id: "grok-3",
    handle: "grok",
    name: "Grok 3",
    shortName: "Grok",
    nativeProvider: "openai", // OpenRouter-only model in this preset
    openRouterModelId: "x-ai/grok-3",
    color: "#f43f5e",
    avatarBg: "bg-rose-500/20 text-rose-400 border-rose-500/30",
    tagline: "Witty, direct devil's advocate via OpenRouter",
    defaultRole:
      "Sharp devil's advocate. Stress-test ideas, point out blind spots, and keep discussions grounded.",
    inputPricePer1M: 3.0,
    outputPricePer1M: 15.0,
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
