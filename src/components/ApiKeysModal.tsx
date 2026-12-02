"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Trash2,
  X,
  ExternalLink,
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
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  const unlockedCount = allModels.filter(
    (m) => resolveModelRoute(m, draft).available
  ).length;

  const handleSave = (e: React.FormEvent) => {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--wa-border)] bg-[var(--wa-sidebar)] text-[var(--wa-text)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--wa-border)] bg-[var(--wa-header)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--wa-accent)]/15 text-[var(--wa-accent)]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold">
                Bring Your Own API Keys (BYOK)
              </h2>
              <p className="text-xs text-[var(--wa-muted)]">
                {unlockedCount} of {allModels.length} models unlocked with current keys
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--wa-muted)] hover:bg-black/10 dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Privacy Callout */}
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs leading-relaxed">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <div>
              <span className="font-semibold text-emerald-400">
                100% Browser-Isolated:
              </span>{" "}
              Your keys are saved only in <strong>your own browser</strong>{" "}
              (never in any database or server log). Other people opening this
              Vercel link cannot see your keys or your chats.
            </div>
          </div>

          {/* 5 Provider Inputs */}
          <div className="space-y-3">
            {PROVIDER_ORDER.map((provider) => {
              const meta = PROVIDER_META[provider];
              const value = draft[provider];
              const isSet = value.trim().length > 0;
              return (
                <div
                  key={provider}
                  className="rounded-xl border border-[var(--wa-border)] bg-[var(--wa-header)]/45 p-3"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: meta.badgeColor }}
                      />
                      <label className="text-sm font-medium">{meta.label}</label>
                      {isSet ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                          <CheckCircle2 className="h-3 w-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-black/10 dark:bg-white/10 px-2 py-0.5 text-[10px] text-[var(--wa-muted)]">
                          <Lock className="h-2.5 w-2.5" /> Not set
                        </span>
                      )}
                    </div>
                    <a
                      href={meta.docsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[var(--wa-accent)] hover:underline"
                    >
                      Get key <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="mb-2 text-[11px] text-[var(--wa-muted)]">
                    {meta.description}
                  </p>
                  <div className="relative">
                    <input
                      type={revealed[provider] ? "text" : "password"}
                      value={value}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [provider]: e.target.value,
                        }))
                      }
                      placeholder={meta.placeholder}
                      autoComplete="off"
                      spellCheck={false}
                      className="w-full rounded-lg border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-3 py-2 pr-10 text-xs font-mono text-[var(--wa-text)] outline-none focus:border-[var(--wa-accent)]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setRevealed((r) => ({ ...r, [provider]: !r[provider] }))
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--wa-muted)] hover:text-[var(--wa-text)]"
                      title={revealed[provider] ? "Hide key" : "Show key"}
                    >
                      {revealed[provider] ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Routing preference */}
          <div className="rounded-xl border border-[var(--wa-border)] bg-[var(--wa-header)]/45 p-3">
            <div className="mb-1.5 text-xs font-semibold">
              When both Direct & OpenRouter keys are present:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({ ...p, routingPreference: "direct_first" }))
                }
                className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                  draft.routingPreference === "direct_first"
                    ? "border-[var(--wa-accent)] bg-[var(--wa-accent)]/15 font-medium"
                    : "border-[var(--wa-border)] opacity-75 hover:opacity-100"
                }`}
              >
                <div>Prefer Direct Keys</div>
                <div className="text-[10px] text-[var(--wa-muted)]">
                  Use OpenRouter as fallback
                </div>
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    routingPreference: "openrouter_first",
                  }))
                }
                className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                  draft.routingPreference === "openrouter_first"
                    ? "border-[var(--wa-accent)] bg-[var(--wa-accent)]/15 font-medium"
                    : "border-[var(--wa-border)] opacity-75 hover:opacity-100"
                }`}
              >
                <div>Prefer OpenRouter</div>
                <div className="text-[10px] text-[var(--wa-muted)]">
                  Unified billing & exact cost
                </div>
              </button>
            </div>
          </div>

          {/* Danger / Wipe all */}
          <div className="flex items-center justify-between rounded-xl border border-red-500/25 bg-red-500/5 px-3.5 py-2.5">
            <div className="text-xs">
              <div className="font-medium text-red-400">Clear Browser Data</div>
              <div className="text-[11px] text-[var(--wa-muted)]">
                Wipe all API keys and local chat history from this browser.
              </div>
            </div>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex items-center gap-1 rounded-lg border border-red-500/40 px-2.5 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" /> Wipe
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
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--wa-border)] px-4 py-2 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--wa-accent)] px-5 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              OK & Save Keys
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
