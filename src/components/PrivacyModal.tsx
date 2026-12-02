"use client";

import React from "react";
import { EyeOff, Lock, ServerOff, ShieldCheck, X } from "lucide-react";

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PrivacyModal({ isOpen, onClose }: PrivacyModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[var(--wa-border)] bg-[var(--wa-sidebar)] text-[var(--wa-text)] shadow-2xl">
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--wa-border)] bg-[var(--wa-header)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--wa-accent)]/15 text-[var(--wa-accent)]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold">Privacy &amp; Security</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[var(--wa-muted)] hover:bg-[var(--wa-active)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Concise Scannable Points */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 text-xs leading-relaxed">
          <div className="flex items-start gap-3 rounded-xl bg-[var(--wa-header)]/60 p-3">
            <EyeOff className="h-4 w-4 shrink-0 text-[var(--wa-accent)] mt-0.5" />
            <div>
              <div className="font-semibold">Browser-Only Isolation</div>
              <div className="text-[var(--wa-muted)]">
                Chats and API keys stay in your own browser (IndexedDB &amp; localStorage). Other users on this link cannot see your data.
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-[var(--wa-header)]/60 p-3">
            <ServerOff className="h-4 w-4 shrink-0 text-sky-400 mt-0.5" />
            <div>
              <div className="font-semibold">Stateless Edge Proxy</div>
              <div className="text-[var(--wa-muted)]">
                Requests stream directly through <code>/api/chat</code> with{" "}
                <code>no-store</code> headers and zero server database or logging.
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-[var(--wa-header)]/60 p-3">
            <Lock className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
            <div>
              <div className="font-semibold">Instant Wipe Anytime</div>
              <div className="text-[var(--wa-muted)]">
                Use <strong>Wipe local data</strong> in API Keys to erase all keys and chats from this device immediately.
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 justify-end border-t border-[var(--wa-border)] bg-[var(--wa-header)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--wa-accent)] px-5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
