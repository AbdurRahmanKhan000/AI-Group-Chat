"use client";

import React from "react";
import { ShieldCheck, Lock, ServerOff, EyeOff, X } from "lucide-react";

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PrivacyModal({ isOpen, onClose }: PrivacyModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--wa-border)] bg-[var(--wa-sidebar)] text-[var(--wa-text)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--wa-border)] bg-[var(--wa-header)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold">
                Security Rules & Privacy Policy
              </h2>
              <p className="text-xs text-[var(--wa-muted)]">
                Zero-knowledge client isolation for Vercel multi-user hosting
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

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs leading-relaxed">
          <div className="rounded-xl border border-[var(--wa-border)] bg-[var(--wa-header)]/45 p-3.5">
            <div className="mb-1 flex items-center gap-2 font-semibold text-sm">
              <EyeOff className="h-4 w-4 text-emerald-400" />
              1. Complete User Isolation
            </div>
            <p className="text-[var(--wa-muted)]">
              All group chats, message histories, personas, and API keys are stored
              exclusively inside <strong>your own browser</strong> (IndexedDB &amp;
              localStorage). Two people visiting the exact same Vercel URL have
              completely separate local storage and can never see each other&apos;s
              chats or keys.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--wa-border)] bg-[var(--wa-header)]/45 p-3.5">
            <div className="mb-1 flex items-center gap-2 font-semibold text-sm">
              <ServerOff className="h-4 w-4 text-sky-400" />
              2. Stateless Pass-Through Proxy
            </div>
            <p className="text-[var(--wa-muted)]">
              The Vercel Edge endpoint (<code>/api/chat</code>) only forwards your
              single request over HTTPS to your chosen AI provider (OpenRouter,
              OpenAI, Anthropic, Google, or DeepSeek) and streams the reply back.
              It does <strong>not</strong> write keys, prompts, or replies to any
              database, disk, cache (<code>Cache-Control: no-store</code>), or log.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--wa-border)] bg-[var(--wa-header)]/45 p-3.5">
            <div className="mb-1 flex items-center gap-2 font-semibold text-sm">
              <Lock className="h-4 w-4 text-amber-400" />
              3. Your Keys, Your Control
            </div>
            <p className="text-[var(--wa-muted)]">
              Only enter the provider keys you want to use. You can remove any key
              or click <strong>Clear Browser Data → Wipe</strong> inside the API
              Keys modal at any time to erase all keys and chat history from this
              device immediately.
            </p>
          </div>

          <div className="text-[11px] text-[var(--wa-muted)]">
            Note: Messages you send are processed by the third-party AI provider
            whose API key you supply, subject to that provider&apos;s own API data
            retention policy.
          </div>
        </div>

        <div className="border-t border-[var(--wa-border)] bg-[var(--wa-header)]/50 px-5 py-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--wa-accent)] px-5 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
