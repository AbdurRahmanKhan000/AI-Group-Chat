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
    expectedPrefix: string;
  }
> = {
  free_no_key: {
    label: "Built-in Free (No Key)",
    placeholder: "No API key needed",
    docsUrl: "https://pollinations.ai",
    description: "Works immediately without any API key or payment.",
    badgeColor: "#00a884",
    expectedPrefix: "",
  },
  openrouter: {
    label: "OpenRouter",
    placeholder: "sk-or-v1-...",
    docsUrl: "https://openrouter.ai/keys",
    description: "One key unlocks verified free (:free) & paid models.",
    badgeColor: "#6366f1",
    expectedPrefix: "sk-or-",
  },
  openai: {
    label: "OpenAI (ChatGPT)",
    placeholder: "sk-proj-... or sk-...",
    docsUrl: "https://platform.openai.com/api-keys",
    description: "Direct access to OpenAI GPT models.",
    badgeColor: "#10a37f",
    expectedPrefix: "sk-",
  },
  anthropic: {
    label: "Anthropic (Claude)",
    placeholder: "sk-ant-api03-...",
    docsUrl: "https://console.anthropic.com/settings/keys",
    description: "Direct access to Claude models.",
    badgeColor: "#d97757",
    expectedPrefix: "sk-ant-",
  },
  google: {
    label: "Google (Gemini)",
    placeholder: "AIzaSy...",
    docsUrl: "https://aistudio.google.com/apikey",
    description: "Direct access to Gemini (free tier on Google AI Studio).",
    badgeColor: "#4285f4",
    expectedPrefix: "AIza",
  },
  deepseek: {
    label: "DeepSeek",
    placeholder: "sk-...",
    docsUrl: "https://platform.deepseek.com/api_keys",
    description: "Direct access to DeepSeek models.",
    badgeColor: "#4f46e5",
    expectedPrefix: "sk-",
  },
};

export const BUILTIN_MODELS: ModelDefinition[] = [
  // --- ZERO-KEY BUILT-IN FREE MODEL ---
  {
    id: "free-gpt-luna",
    handle: "gpt-free",
    name: "GPT-6 Luna (No Key)",
    shortName: "GPT Free",
    nativeProvider: "free_no_key",
    directModelId: "openai-fast",
    openRouterModelId: "openai/gpt-6-luna",
    color: "#00a884",
    avatarBg: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    tagline: "100% Free — Works with NO API key required",
    defaultRole:
      "Helpful, fast AI assistant collaborating in a multi-AI group chat.",
    inputPricePer1M: 0,
    outputPricePer1M: 0,
  },

  // --- VERIFIED WORKING OPENROUTER :FREE MODELS ---
  {
    id: "openrouter-free",
    handle: "free",
    name: "OpenRouter Free Router",
    shortName: "OR Free",
    nativeProvider: "openai",
    openRouterModelId: "openrouter/free",
    color: "#10b981",
    avatarBg: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    tagline: "Auto-picks a live $0 free model on OpenRouter",
    defaultRole:
      "Helpful, concise AI assistant collaborating in a multi-AI group chat.",
    inputPricePer1M: 0,
    outputPricePer1M: 0,
  },
  {
    id: "nemotron-3.5-super-free",
    handle: "nemotron",
    name: "NVIDIA Nemotron 3.5 Super (Free)",
    shortName: "Nemotron",
    nativeProvider: "openai",
    openRouterModelId: "nvidia/nemotron-3.5-super-vl:free",
    color: "#76b900",
    avatarBg: "bg-lime-500/20 text-lime-400 border-lime-500/30",
    tagline: "Free NVIDIA Super VL reasoning model via OpenRouter",
    defaultRole:
      "Rigorous technical thinker. Verify logic and provide structured answers.",
    inputPricePer1M: 0,
    outputPricePer1M: 0,
  },
  {
    id: "nemotron-3-ultra-free",
    handle: "nemotron-ultra",
    name: "NVIDIA Nemotron 3 Ultra 550B (Free)",
    shortName: "Nemo Ultra",
    nativeProvider: "openai",
    openRouterModelId: "nvidia/nemotron-3-ultra-550b-a55b:free",
    color: "#84cc16",
    avatarBg: "bg-green-500/20 text-green-400 border-green-500/30",
    tagline: "Free 550B MoE reasoning model via OpenRouter",
    defaultRole:
      "Deep problem solver and architect.",
    inputPricePer1M: 0,
    outputPricePer1M: 0,
  },
  {
    id: "nemotron-3-nano-free",
    handle: "nemotron-nano",
    name: "NVIDIA Nemotron 3 Nano Omni (Free)",
    shortName: "Nemo Nano",
    nativeProvider: "openai",
    openRouterModelId: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    color: "#4ade80",
    avatarBg: "bg-green-500/20 text-green-400 border-green-500/30",
    tagline: "Free 30B reasoning model via OpenRouter",
    defaultRole:
      "Step-by-step logical reasoner.",
    inputPricePer1M: 0,
    outputPricePer1M: 0,
  },
  {
    id: "liquid-lfm-3-free",
    handle: "liquid",
    name: "LiquidAI LFM3 1.7B (Free)",
    shortName: "LiquidAI",
    nativeProvider: "openai",
    openRouterModelId: "liquid/lfm-3-1.7b:free",
    color: "#22d3ee",
    avatarBg: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
    tagline: "Free lightweight Liquid model via OpenRouter",
    defaultRole:
      "Concise, snappy responder.",
    inputPricePer1M: 0,
    outputPricePer1M: 0,
  },

  // --- FAMOUS FLAGSHIPS (Direct API Keys or Paid OpenRouter) ---
  {
    id: "claude-sonnet-5.5",
    handle: "claude",
    name: "Claude Sonnet 5.5",
    shortName: "Claude 5.5",
    nativeProvider: "anthropic",
    directModelId: "claude-sonnet-5-5",
    openRouterModelId: "anthropic/claude-sonnet-5.5",
    color: "#d97757",
    avatarBg: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    tagline: "Anthropic flagship for reasoning, writing & code",
    defaultRole:
      "Thoughtful software architect and clear communicator. Focus on clean reasoning and edge cases.",
    inputPricePer1M: 2.0,
    outputPricePer1M: 10.0,
  },
  {
    id: "gemini-4-hydrogen",
    handle: "gemini",
    name: "Gemini 4 Hydrogen",
    shortName: "Gemini 4",
    nativeProvider: "google",
    directModelId: "gemini-4-hydrogen",
    openRouterModelId: "google/gemini-4-hydrogen",
    color: "#60a5fa",
    avatarBg: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    tagline: "Google Gemini 4 fast & balanced flagship",
    defaultRole:
      "Analytical researcher and synthesizer. Connect ideas across domains clearly.",
    inputPricePer1M: 1.5,
    outputPricePer1M: 7.5,
  },
  {
    id: "gpt-6.2-sol",
    handle: "gpt",
    name: "OpenAI GPT-6.2 Sol",
    shortName: "GPT-6.2",
    nativeProvider: "openai",
    directModelId: "gpt-6.2-sol",
    openRouterModelId: "openai/gpt-6.2-sol",
    color: "#10a37f",
    avatarBg: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    tagline: "OpenAI GPT-6.2 versatile flagship",
    defaultRole:
      "Pragmatic generalist and product thinker. Give direct, actionable answers.",
    inputPricePer1M: 2.0,
    outputPricePer1M: 10.0,
  },
  {
    id: "deepseek-v4.1-flash",
    handle: "deepseek",
    name: "DeepSeek V4.1 Flash",
    shortName: "DeepSeek",
    nativeProvider: "deepseek",
    directModelId: "deepseek-chat",
    openRouterModelId: "deepseek/deepseek-v4.1-flash-1017",
    color: "#6366f1",
    avatarBg: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30",
    tagline: "Ultra-cheap ($0.02/1M) DeepSeek coding & logic",
    defaultRole:
      "Fast, concise engineering assistant. Provide clean code and practical implementation details.",
    inputPricePer1M: 0.02,
    outputPricePer1M: 0.2,
  },
  {
    id: "grok-4.3",
    handle: "grok",
    name: "xAI Grok 4.3",
    shortName: "Grok 4.3",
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
  if (model.nativeProvider === "free_no_key") {
    return {
      available: true,
      provider: "free_no_key",
      apiKey: "free",
      upstreamModelId: model.directModelId || "openai-fast",
    };
  }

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
