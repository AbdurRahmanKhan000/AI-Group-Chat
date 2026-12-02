import { NextRequest } from "next/server";
import type { ProviderId } from "@/lib/types";

export const runtime = "edge";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
};

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get("x-provider-key")?.trim() || "";
  if (!apiKey) {
    return Response.json(
      { ok: false, error: "Empty API key." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  let provider: ProviderId;
  try {
    const body = (await req.json()) as { provider?: ProviderId };
    if (!body.provider) throw new Error("Missing provider");
    provider = body.provider;
  } catch {
    return Response.json(
      { ok: false, error: "Invalid request." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    let res: Response;

    if (provider === "openrouter") {
      res = await fetch("https://openrouter.ai/api/v1/key", {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
    } else if (provider === "openai") {
      res = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
    } else if (provider === "anthropic") {
      res = await fetch("https://api.anthropic.com/v1/models", {
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
      });
    } else if (provider === "google") {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
          apiKey
        )}`
      );
    } else if (provider === "deepseek") {
      res = await fetch("https://api.deepseek.com/models", {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
    } else {
      return Response.json(
        { ok: false, error: "Unsupported provider." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (!res.ok) {
      let msg = `Invalid key (${res.status})`;
      try {
        const json = await res.json();
        msg = json?.error?.message || json?.message || msg;
      } catch {
        // keep status
      }
      return Response.json(
        { ok: false, error: msg },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    return Response.json(
      { ok: true, message: "Key verified" },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    return Response.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Network error",
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }
}
