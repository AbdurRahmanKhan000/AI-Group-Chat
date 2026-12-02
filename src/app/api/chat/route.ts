import { NextRequest } from "next/server";
import type { ProviderId } from "@/lib/types";

export const runtime = "edge";

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  provider: ProviderId;
  model: string;
  systemPrompt?: string;
  messages: IncomingMessage[];
}

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
};

function sseLine(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`);
}

function mergeAlternatingMessages(
  messages: IncomingMessage[]
): IncomingMessage[] {
  const cleaned = messages
    .filter((m) => m.content.trim().length > 0)
    .map((m) => ({ role: m.role, content: m.content }));

  if (cleaned.length === 0) {
    return [{ role: "user", content: "Hello" }];
  }

  const merged: IncomingMessage[] = [];
  for (const msg of cleaned) {
    const prev = merged[merged.length - 1];
    if (prev && prev.role === msg.role) {
      prev.content = `${prev.content}\n\n${msg.content}`;
    } else {
      merged.push({ ...msg });
    }
  }

  if (merged[0].role !== "user") {
    merged.unshift({ role: "user", content: "[Conversation continued]" });
  }
  return merged;
}

async function openUpstreamStream(
  provider: ProviderId,
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: IncomingMessage[],
  appOrigin: string,
  signal: AbortSignal
): Promise<Response> {
  if (provider === "free_no_key") {
    return fetch("https://text.pollinations.ai/openai", {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: model || "openai-fast",
        stream: true,
        messages: [
          ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
          ...messages,
        ],
      }),
    });
  }

  if (provider === "openrouter") {
    return fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": appOrigin || "https://ai-group-chat.vercel.app",
        "X-Title": "AI Group Chat",
      },
      body: JSON.stringify({
        model,
        stream: true,
        stream_options: { include_usage: true },
        messages: [
          ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
          ...messages,
        ],
      }),
    });
  }

  if (provider === "openai") {
    const isReasoningModel = /^o[134]/.test(model);
    return fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        stream: true,
        stream_options: { include_usage: true },
        messages: [
          ...(systemPrompt
            ? [
                {
                  role: isReasoningModel ? "developer" : "system",
                  content: systemPrompt,
                },
              ]
            : []),
          ...messages,
        ],
      }),
    });
  }

  if (provider === "deepseek") {
    return fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        stream: true,
        stream_options: { include_usage: true },
        messages: [
          ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
          ...messages,
        ],
      }),
    });
  }

  if (provider === "anthropic") {
    const alternating = mergeAlternatingMessages(messages);
    return fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal,
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        stream: true,
        ...(systemPrompt ? { system: systemPrompt } : {}),
        messages: alternating,
      }),
    });
  }

  // Google Gemini
  const alternating = mergeAlternatingMessages(messages);
  const callGemini = (targetModel: string) =>
    fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        targetModel
      )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(systemPrompt
            ? { systemInstruction: { parts: [{ text: systemPrompt }] } }
            : {}),
          contents: alternating.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          })),
        }),
      }
    );

  const firstRes = await callGemini(model);
  if (firstRes.status !== 404) {
    return firstRes;
  }

  // Auto-discover an active generateContent model for this Gemini key on 404
  try {
    const listRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
        apiKey
      )}`,
      { signal }
    );
    if (listRes.ok) {
      const listJson = (await listRes.json()) as {
        models?: Array<{
          name?: string;
          supportedGenerationMethods?: string[];
        }>;
      };
      const candidates = (listJson.models || []).filter(
        (m) =>
          m.name?.startsWith("models/gemini") &&
          m.supportedGenerationMethods?.includes("generateContent") &&
          !m.name.includes("embedding") &&
          !m.name.includes("imagen")
      );
      const wantPro = model.toLowerCase().includes("pro");
      const preferred =
        candidates.find((m) =>
          wantPro
            ? m.name!.includes("pro") || m.name!.includes("hydrogen")
            : m.name!.includes("flash")
        ) || candidates[0];

      if (preferred?.name) {
        const cleanId = preferred.name.replace(/^models\//, "");
        return callGemini(cleanId);
      }
    }
  } catch {
    // Fall through and return original 404 response
  }

  return firstRes;
}

export async function POST(req: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return Response.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const { provider, model, systemPrompt = "", messages = [] } = body;
  if (!provider || !model || !Array.isArray(messages)) {
    return Response.json(
      { error: "Missing required fields: provider, model, messages." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const validProviders: ProviderId[] = [
    "free_no_key",
    "openrouter",
    "openai",
    "anthropic",
    "google",
    "deepseek",
  ];
  if (!validProviders.includes(provider)) {
    return Response.json(
      { error: "Unsupported provider." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const apiKey = req.headers.get("x-provider-key")?.trim() || "";
  if (provider !== "free_no_key" && !apiKey) {
    return Response.json(
      { error: "Missing API key in x-provider-key header." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const appOrigin = req.headers.get("origin") || "";

  let upstream: Response;
  try {
    upstream = await openUpstreamStream(
      provider,
      apiKey,
      model,
      systemPrompt,
      messages,
      appOrigin,
      req.signal
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to connect to provider.";
    return Response.json(
      { error: message },
      { status: 502, headers: NO_STORE_HEADERS }
    );
  }

  if (!upstream.ok || !upstream.body) {
    let errorDetail = `Provider error (${upstream.status})`;
    try {
      const text = await upstream.text();
      const parsed = JSON.parse(text);
      errorDetail =
        parsed?.error?.message ||
        parsed?.message ||
        parsed?.error ||
        errorDetail;
    } catch {
      // keep generic status message
    }
    return Response.json(
      { error: errorDetail },
      { status: upstream.status || 502, headers: NO_STORE_HEADERS }
    );
  }

  // Handle non-SSE JSON responses (e.g. if free_no_key returns plain JSON)
  const contentType = upstream.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      const json = await upstream.json();
      const text = json?.choices?.[0]?.message?.content || "";
      const singleStream = new ReadableStream<Uint8Array>({
        start(controller) {
          if (text) controller.enqueue(sseLine({ type: "delta", text }));
          controller.enqueue(sseLine({ type: "done" }));
          controller.close();
        },
      });
      return new Response(singleStream, {
        headers: {
          ...NO_STORE_HEADERS,
          "Content-Type": "text/event-stream; charset=utf-8",
          Connection: "keep-alive",
        },
      });
    } catch {
      // fall through to stream reader
    }
  }

  const upstreamReader = upstream.body.getReader();
  const decoder = new TextDecoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      let inputTokens = 0;
      let outputTokens = 0;
      let explicitCost: number | undefined;

      const processEventBlock = (block: string) => {
        const lines = block.split(/\r?\n/);
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          const dataStr = line.slice(5).trim();
          if (!dataStr || dataStr === "[DONE]") continue;

          try {
            const json = JSON.parse(dataStr);

            if (provider === "anthropic") {
              if (json.type === "message_start" && json.message?.usage) {
                inputTokens = json.message.usage.input_tokens || inputTokens;
              } else if (
                json.type === "content_block_delta" &&
                json.delta?.type === "text_delta" &&
                typeof json.delta.text === "string"
              ) {
                controller.enqueue(
                  sseLine({ type: "delta", text: json.delta.text })
                );
              } else if (json.type === "message_delta" && json.usage) {
                outputTokens = json.usage.output_tokens || outputTokens;
              } else if (json.type === "error") {
                controller.enqueue(
                  sseLine({
                    type: "error",
                    message: json.error?.message || "Anthropic stream error",
                  })
                );
              }
              continue;
            }

            if (provider === "google") {
              const parts = json.candidates?.[0]?.content?.parts;
              if (Array.isArray(parts)) {
                for (const part of parts) {
                  if (typeof part?.text === "string" && part.text.length > 0) {
                    controller.enqueue(
                      sseLine({ type: "delta", text: part.text })
                    );
                  }
                }
              }
              if (json.usageMetadata) {
                inputTokens =
                  json.usageMetadata.promptTokenCount || inputTokens;
                outputTokens =
                  json.usageMetadata.candidatesTokenCount || outputTokens;
              }
              continue;
            }

            // OpenAI-compatible (OpenRouter, OpenAI, DeepSeek)
            if (json.error) {
              controller.enqueue(
                sseLine({
                  type: "error",
                  message: json.error.message || "Upstream stream error",
                })
              );
              continue;
            }

            const delta = json.choices?.[0]?.delta;
            if (delta) {
              const reasoning = delta.reasoning_content || delta.reasoning;
              if (typeof reasoning === "string" && reasoning.length > 0) {
                controller.enqueue(
                  sseLine({ type: "reasoning", text: reasoning })
                );
              }
              if (typeof delta.content === "string" && delta.content.length > 0) {
                controller.enqueue(
                  sseLine({ type: "delta", text: delta.content })
                );
              }
            }

            if (json.usage) {
              inputTokens = json.usage.prompt_tokens || inputTokens;
              outputTokens = json.usage.completion_tokens || outputTokens;
              if (typeof json.usage.cost === "number") {
                explicitCost = json.usage.cost;
              }
            }
          } catch {
            // Ignore malformed keepalive chunks
          }
        }
      };

      try {
        while (true) {
          const { value, done } = await upstreamReader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let boundary = buffer.indexOf("\n\n");
          while (boundary !== -1) {
            const block = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            processEventBlock(block);
            boundary = buffer.indexOf("\n\n");
          }
        }

        if (buffer.trim().length > 0) {
          processEventBlock(buffer);
        }

        if (inputTokens > 0 || outputTokens > 0 || explicitCost !== undefined) {
          controller.enqueue(
            sseLine({
              type: "usage",
              inputTokens,
              outputTokens,
              ...(explicitCost !== undefined ? { cost: explicitCost } : {}),
            })
          );
        }

        controller.enqueue(sseLine({ type: "done" }));
      } catch (err) {
        if (!req.signal.aborted) {
          controller.enqueue(
            sseLine({
              type: "error",
              message:
                err instanceof Error ? err.message : "Stream interrupted",
            })
          );
        }
      } finally {
        controller.close();
      }
    },
    cancel() {
      upstreamReader.cancel().catch(() => {});
    },
  });

  return new Response(stream, {
    headers: {
      ...NO_STORE_HEADERS,
      "Content-Type": "text/event-stream; charset=utf-8",
      Connection: "keep-alive",
    },
  });
}
