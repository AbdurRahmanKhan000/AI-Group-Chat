import { estimateCostUsd } from "./models";
import type {
  ChatMessage,
  ChatRoom,
  ModelDefinition,
  ProviderId,
} from "./types";

/**
 * Parses @mentions from user input against the current room's member models.
 * Supports @all and @<handle> (case-insensitive).
 */
export function parseMentionTargets(
  text: string,
  roomModels: ModelDefinition[],
  fallbackSelectedIds: string[]
): { targets: ModelDefinition[]; usedExplicitMention: boolean } {
  const mentionRegex = /@([a-zA-Z0-9._-]+)/g;
  const foundTokens: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = mentionRegex.exec(text)) !== null) {
    foundTokens.push(match[1].toLowerCase());
  }

  if (foundTokens.includes("all") || foundTokens.includes("everyone")) {
    return { targets: roomModels, usedExplicitMention: true };
  }

  const matchedModels: ModelDefinition[] = [];
  for (const token of foundTokens) {
    const model = roomModels.find(
      (m) =>
        m.handle.toLowerCase() === token ||
        m.shortName.toLowerCase() === token ||
        m.id.toLowerCase() === token
    );
    if (model && !matchedModels.some((x) => x.id === model.id)) {
      matchedModels.push(model);
    }
  }

  if (matchedModels.length > 0) {
    return { targets: matchedModels, usedExplicitMention: true };
  }

  // Fallback to quick-selected pill targets, or all room models if none selected
  const fallback = roomModels.filter((m) => fallbackSelectedIds.includes(m.id));
  return {
    targets: fallback.length > 0 ? fallback : roomModels,
    usedExplicitMention: false,
  };
}

/**
 * Builds the provider-ready system prompt + conversation transcript
 * tailored to a specific AI participant in the group chat.
 */
export function buildContextForModel(
  targetModel: ModelDefinition,
  room: ChatRoom,
  allMessages: ChatMessage[],
  roomModels: ModelDefinition[],
  extraInstruction?: string
): {
  systemPrompt: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
} {
  const otherNames = roomModels
    .filter((m) => m.id !== targetModel.id)
    .map((m) => `${m.name} (@${m.handle})`)
    .join(", ");

  const customPersona =
    room.modelRoles[targetModel.id]?.trim() || targetModel.defaultRole;

  const systemParts = [
    `You are ${targetModel.name} (@${targetModel.handle}), participating in a WhatsApp-style multi-AI group chat named "${room.name}".`,
    otherNames
      ? `Other AI participants in this group: ${otherNames}. The human user is named "User".`
      : `You are chatting with the human user ("User").`,
    `Your assigned role in this group: ${customPersona}`,
    `Group chat guidelines:
- Messages from other participants are prefixed with [Name]: so you can see who said what.
- Never prefix your own reply with your own name or brackets like [${targetModel.name}]:. Just reply naturally.
- Feel free to agree, build upon, or constructively disagree with other AI models in the room.
- Keep responses well-formatted (Markdown), clear, and appropriately concise for a group chat.`,
  ];

  if (room.contextSummary?.trim()) {
    systemParts.push(
      `Summary of earlier conversation (for background context):\n${room.contextSummary.trim()}`
    );
  }

  if (extraInstruction) {
    systemParts.push(extraInstruction);
  }

  const chatMessages = allMessages.filter(
    (m) =>
      m.senderType !== "system" &&
      m.status !== "error" &&
      m.content.trim().length > 0
  );

  const windowed =
    room.contextLimit > 0
      ? chatMessages.slice(-room.contextLimit)
      : chatMessages;

  const formatted: Array<{ role: "user" | "assistant"; content: string }> =
    windowed.map((msg) => {
      if (msg.senderType === "ai" && msg.senderId === targetModel.id) {
        return {
          role: "assistant",
          content: msg.content,
        };
      }

      const speaker = msg.senderType === "user" ? "User" : msg.senderName;
      const replyPrefix =
        msg.replyToSender && msg.replyToPreview
          ? `[Replying to ${msg.replyToSender}: "${msg.replyToPreview}"]\n`
          : "";

      return {
        role: "user",
        content: `[${speaker}]: ${replyPrefix}${msg.content}`,
      };
    });

  return {
    systemPrompt: systemParts.join("\n\n"),
    messages: formatted,
  };
}

export interface StreamCallbacks {
  onDelta: (text: string) => void;
  onReasoning: (text: string) => void;
  onUsage: (inputTokens: number, outputTokens: number, cost: number) => void;
  onError: (message: string) => void;
  onDone: () => void;
}

export async function streamModelResponse(params: {
  provider: ProviderId;
  apiKey: string;
  upstreamModelId: string;
  modelDef: ModelDefinition;
  systemPrompt: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  signal: AbortSignal;
  callbacks: StreamCallbacks;
}): Promise<void> {
  const {
    provider,
    apiKey,
    upstreamModelId,
    modelDef,
    systemPrompt,
    messages,
    signal,
    callbacks,
  } = params;

  const res = await fetch("/api/chat", {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      "x-provider-key": apiKey,
    },
    body: JSON.stringify({
      provider,
      model: upstreamModelId,
      systemPrompt,
      messages,
    }),
  });

  if (!res.ok || !res.body) {
    let errText = `Request failed (${res.status})`;
    try {
      const json = await res.json();
      if (json?.error) errText = String(json.error);
    } catch {
      // ignore
    }
    callbacks.onError(errText);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let gotDone = false;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const block = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);

      for (const rawLine of block.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        const dataStr = line.slice(5).trim();
        if (!dataStr) continue;

        try {
          const evt = JSON.parse(dataStr);
          if (evt.type === "delta" && typeof evt.text === "string") {
            callbacks.onDelta(evt.text);
          } else if (evt.type === "reasoning" && typeof evt.text === "string") {
            callbacks.onReasoning(evt.text);
          } else if (evt.type === "usage") {
            const inTok = Number(evt.inputTokens) || 0;
            const outTok = Number(evt.outputTokens) || 0;
            const cost =
              typeof evt.cost === "number"
                ? evt.cost
                : estimateCostUsd(modelDef, inTok, outTok);
            callbacks.onUsage(inTok, outTok, cost);
          } else if (evt.type === "error") {
            callbacks.onError(String(evt.message || "Stream error"));
            return;
          } else if (evt.type === "done") {
            gotDone = true;
            callbacks.onDone();
          }
        } catch {
          // ignore malformed event
        }
      }

      boundary = buffer.indexOf("\n\n");
    }
  }

  if (!gotDone) {
    callbacks.onDone();
  }
}
