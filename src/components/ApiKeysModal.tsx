"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { PROVIDER_META, resolveModelRoute } from "@/lib/models";
import type { ApiKeys, ModelDefinition, ProviderId } from "@/lib/types";

interface ApiKeysModalProps {
  isOpen: boolean;
  onClose: () => void;
  keys: ApiKeys;
  onSave: (nextKeys: ApiKeys) => void;
  onClearAllData: () => Promise<void>;
  allModels: ModelDefinition[];
}

const PROVIDER_ORDER: ProviderId[] = [
  "openrouter",
  "google",
  "anthropic",
  "openai",
  "deepseek",
];

type TestState =
  | { status: "idle" }
  | { status: "testing" }
  | { status: "ok"; text: string }
  | { status: "error"; text: string };

export default function ApiKeysModal({
  isOpen,
  onClose,
  keys,
  onSave,
  onClearAllData,
  allModels,
}: ApiKeysModalProps) {
  const [draft, setDraft] = useState<ApiKeys>(keys);
  const [revealed, setRevealed] = useState<Record<ProviderId, boolean>>({
    openrouter: false,
    openai: false,
    anthropic: false,
    google: false,
    deepseek: false,
  });
  const [testStates, setTestStates] = useState<Record<ProviderId, TestState>>({
    openrouter: { status: "idle" },
    openai: { status: "idle" },
    anthropic: { status: "idle" },
    google: { status: "idle" },
    deepseek: { status: "idle" },
  });
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  const unlockedCount = allModels.filter(
    (m) => resolveModelRoute(m, draft).available
  ).length;

  const handleTestKey = async (provider: ProviderId) => {
    const keyVal = draft[provider].trim();
    if (!keyVal) return;

    setTestStates((prev) => ({ ...prev, [provider]: { status: "testing" } }));
    try {
      const res = await fetch("/api/test-key", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-provider-key": keyVal,
        },
        body: JSON.stringify({ provider }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (data.ok) {
        setTestStates((prev) => ({
          ...prev,
          [provider]: { status: "ok", text: data.message || "Verified" },
        }));
      } else {
        setTestStates((prev) => ({
          ...prev,
          [provider]: {
            status: "error",
            text: data.error || "Invalid key",
          },
        }));
      }
    } catch {
      setTestStates((prev) => ({
        ...prev,
        [provider]: { status: "error", text: "Connection failed" },
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      openrouter: draft.openrouter.trim(),
      openai: draft.openai.trim(),
      anthropic: draft.anthropic.trim(),
      google: draft.google.trim(),
      deepseek: draft.deepseek.trim(),
      routingPreference: draft.routingPreference,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--wa-border)] bg-[var(--wa-sidebar)] text-[var(--wa-text)] shadow-2xl"
      >
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--wa-border)] bg-[var(--wa-header)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--wa-accent)]/15 text-[var(--wa-accent)]">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">API Keys</h2>
              <p className="text-[11px] text-[var(--wa-muted)]">
                {unlockedCount}/{allModels.length} models unlocked · Stored locally in browser
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[var(--wa-muted)] hover:bg-[var(--wa-active)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Inputs */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center gap-2 rounded-lg bg-[var(--wa-accent)]/10 px-3 py-2 text-[11px] text-[var(--wa-text)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--wa-accent)]" />
            <span>
              Keys stay only in your browser. Other users cannot see your keys or chats.
            </span>
          </div>

          {PROVIDER_ORDER.map((provider) => {
            const meta = PROVIDER_META[provider];
            const value = draft[provider];
            const trimmed = value.trim();
            const isSet = trimmed.length > 0;
            const prefixMismatch =
              isSet && !trimmed.startsWith(meta.expectedPrefix);
            const tState = testStates[provider];

            return (
              <div key={provider} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-medium">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: meta.badgeColor }}
                    />
                    <span>{meta.label}</span>
                    {isSet && !prefixMismatch && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--wa-accent)]" />
                    )}
                  </div>
                  <div className="flex items-center gap-2.5">
                    {isSet && (
                      <button
                        type="button"
                        onClick={() => handleTestKey(provider)}
                        disabled={tState.status === "testing"}
                        className="rounded bg-[var(--wa-active)] px-2 py-0.5 text-[10.5px] font-medium hover:bg-[var(--wa-accent)] hover:text-white transition"
                      >
                        {tState.status === "testing" ? (
                          <Loader2 className="inline h-3 w-3 animate-spin" />
                        ) : (
                          "Test"
                        )}
                      </button>
                    )}
                    <a
                      href={meta.docsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[var(--wa-accent)] hover:underline"
                    >
                      Get key <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                <div className="relative">
                  <input
                    type={revealed[provider] ? "text" : "password"}
                    value={value}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        [provider]: val,
                      }));
                      setTestStates((prev) => ({
                        ...prev,
                        [provider]: { status: "idle" },
                      }));
                    }}
                    placeholder={meta.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full rounded-lg border border-[var(--wa-border)] bg-[var(--wa-header)] px-3 py-2 pr-9 text-xs font-mono text-[var(--wa-text)] outline-none focus:border-[var(--wa-accent)]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setRevealed((r) => ({ ...r, [provider]: !r[provider] }))
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--wa-muted)] hover:text-[var(--wa-text)]"
                  >
                    {revealed[provider] ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {prefixMismatch && (
                  <div className="flex items-center gap-1.5 text-[11px] text-amber-400">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    <span>
                      {meta.label} keys usually start with{" "}
                      <code>{meta.expectedPrefix}</code>
                    </span>
                  </div>
                )}

                {tState.status === "ok" && (
                  <div className="text-[11px] text-emerald-400">
                    ✓ {tState.text}
                  </div>
                )}
                {tState.status === "error" && (
                  <div className="text-[11px] text-red-400">
                    ✗ {tState.text}
                  </div>
                )}
              </div>
            );
          })}

          {/* Compact routing toggle */}
          <div className="flex items-center justify-between rounded-lg border border-[var(--wa-border)] bg-[var(--wa-header)]/50 px-3 py-2 text-xs">
            <span className="text-[var(--wa-muted)]">Routing Priority</span>
            <div className="flex rounded-md bg-[var(--wa-sidebar)] p-0.5 border border-[var(--wa-border)]">
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({ ...p, routingPreference: "direct_first" }))
                }
                className={`rounded px-2.5 py-1 text-[11px] transition ${
                  draft.routingPreference === "direct_first"
                    ? "bg-[var(--wa-accent)] text-white font-medium"
                    : "text-[var(--wa-muted)]"
                }`}
              >
                Direct First
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    routingPreference: "openrouter_first",
                  }))
                }
                className={`rounded px-2.5 py-1 text-[11px] transition ${
                  draft.routingPreference === "openrouter_first"
                    ? "bg-[var(--wa-accent)] text-white font-medium"
                    : "text-[var(--wa-muted)]"
                }`}
              >
                OpenRouter First
              </button>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 items-center justify-between border-t border-[var(--wa-border)] bg-[var(--wa-header)] px-5 py-3">
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
            >
              <Trash2 className="h-3.5 w-3.5" /> Wipe local data
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                await onClearAllData();
                setConfirmClear(false);
                onClose();
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
            >
              Confirm Wipe
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3.5 py-1.5 text-xs font-medium text-[var(--wa-muted)] hover:bg-[var(--wa-active)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--wa-accent)] px-5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
            >
              OK
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
