"use client";

import React, { useState } from "react";
import { Check, Lock, Plus, Users, X } from "lucide-react";
import { resolveModelRoute } from "@/lib/models";
import type { ApiKeys, ChatRoom, ModelDefinition } from "@/lib/types";

interface GroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingRoom?: ChatRoom | null;
  allModels: ModelDefinition[];
  keys: ApiKeys;
  onSaveRoom: (room: ChatRoom) => Promise<void>;
  onAddCustomModel: (model: ModelDefinition) => void;
}

const EMOJI_OPTIONS = ["🧠", "💻", "⚡", "🚀", "🎨", "🔬", "📊", "🛡️", "💬"];

export default function GroupModal({
  isOpen,
  onClose,
  existingRoom,
  allModels,
  keys,
  onSaveRoom,
  onAddCustomModel,
}: GroupModalProps) {
  const [name, setName] = useState(existingRoom?.name || "");
  const [emoji, setEmoji] = useState(existingRoom?.emoji || "🧠");
  const [description, setDescription] = useState(
    existingRoom?.description || ""
  );
  const [memberIds, setMemberIds] = useState<string[]>(
    existingRoom?.memberIds || ["claude-sonnet-4", "gemini-2.5-pro", "gpt-4o"]
  );
  const [modelRoles, setModelRoles] = useState<Record<string, string>>(
    existingRoom?.modelRoles || {}
  );
  const [contextLimit, setContextLimit] = useState<number>(
    existingRoom?.contextLimit ?? 20
  );
  const [debateRounds, setDebateRounds] = useState<number>(
    existingRoom?.debateRounds ?? 1
  );

  // Custom OpenRouter model state
  const [customSlug, setCustomSlug] = useState("");
  const [customName, setCustomName] = useState("");
  const [customHandle, setCustomHandle] = useState("");

  if (!isOpen) return null;

  const toggleMember = (id: string) => {
    setMemberIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddCustom = () => {
    const slug = customSlug.trim();
    if (!slug) return;
    const short =
      customName.trim() || slug.split("/").pop() || "Custom Model";
    const handle = (
      customHandle.trim() ||
      short.toLowerCase().replace(/[^a-z0-9_-]/g, "")
    ).slice(0, 20);

    const newModel: ModelDefinition = {
      id: `custom-${slug.replace(/[^a-zA-Z0-9_-]/g, "-")}`,
      handle: handle || "custom",
      name: short,
      shortName: short.slice(0, 12),
      nativeProvider: "openai",
      openRouterModelId: slug,
      color: "#a855f7",
      avatarBg: "bg-purple-500/20 text-purple-400 border-purple-500/30",
      tagline: `Custom OpenRouter model (${slug})`,
      defaultRole: "Helpful group chat participant.",
      inputPricePer1M: 1.0,
      outputPricePer1M: 3.0,
      isCustom: true,
    };

    onAddCustomModel(newModel);
    setMemberIds((prev) => [...prev, newModel.id]);
    setCustomSlug("");
    setCustomName("");
    setCustomHandle("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || memberIds.length === 0) return;

    const now = Date.now();
    const room: ChatRoom = {
      id: existingRoom?.id || `room-${now}`,
      name: name.trim(),
      emoji,
      description: description.trim() || `${memberIds.length} AI models`,
      memberIds,
      modelRoles,
      contextLimit,
      contextSummary: existingRoom?.contextSummary,
      debateRounds,
      totalTokens: existingRoom?.totalTokens || 0,
      totalCost: existingRoom?.totalCost || 0,
      createdAt: existingRoom?.createdAt || now,
      updatedAt: now,
    };

    await onSaveRoom(room);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--wa-border)] bg-[var(--wa-sidebar)] text-[var(--wa-text)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--wa-border)] bg-[var(--wa-header)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--wa-accent)]/15 text-[var(--wa-accent)]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold">
                {existingRoom ? "Group Settings & Personas" : "Create AI Group"}
              </h2>
              <p className="text-xs text-[var(--wa-muted)]">
                Choose AI models, assign roles, and tune context window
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Group Name + Emoji */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium">Group Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Startup Brainstorm"
                className="w-full rounded-lg border border-[var(--wa-border)] bg-[var(--wa-header)]/50 px-3 py-2 text-sm outline-none focus:border-[var(--wa-accent)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Icon</label>
              <div className="flex flex-wrap gap-1">
                {EMOJI_OPTIONS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    className={`h-8 w-8 rounded-lg border text-sm transition ${
                      emoji === em
                        ? "border-[var(--wa-accent)] bg-[var(--wa-accent)]/20"
                        : "border-[var(--wa-border)] hover:bg-black/5 dark:hover:bg-white/5"
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this group for?"
              className="w-full rounded-lg border border-[var(--wa-border)] bg-[var(--wa-header)]/50 px-3 py-2 text-xs outline-none focus:border-[var(--wa-accent)]"
            />
          </div>

          {/* Context & Debate settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[var(--wa-border)] bg-[var(--wa-header)]/40 p-3">
              <label className="mb-1 block text-xs font-semibold">
                Smart Context Window
              </label>
              <select
                value={contextLimit}
                onChange={(e) => setContextLimit(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-2.5 py-1.5 text-xs outline-none"
              >
                <option value={10}>Last 10 messages (Fastest & Cheapest)</option>
                <option value={20}>Last 20 messages (Balanced)</option>
                <option value={40}>Last 40 messages (Deep Context)</option>
                <option value={0}>All messages (Full History)</option>
              </select>
            </div>
            <div className="rounded-xl border border-[var(--wa-border)] bg-[var(--wa-header)]/40 p-3">
              <label className="mb-1 block text-xs font-semibold">
                Discuss / Debate Rounds
              </label>
              <select
                value={debateRounds}
                onChange={(e) => setDebateRounds(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-2.5 py-1.5 text-xs outline-none"
              >
                <option value={1}>1 Round (Each model replies once)</option>
                <option value={2}>2 Rounds (Models react to each other)</option>
                <option value={3}>3 Rounds (Extended debate)</option>
              </select>
            </div>
          </div>

          {/* Model Selection & Personas */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold">
                Group Members ({memberIds.length} selected)
              </label>
              <span className="text-[11px] text-[var(--wa-muted)]">
                Customize each model&apos;s persona below
              </span>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {allModels.map((model) => {
                const selected = memberIds.includes(model.id);
                const route = resolveModelRoute(model, keys);
                return (
                  <div
                    key={model.id}
                    className={`rounded-xl border p-3 transition ${
                      selected
                        ? "border-[var(--wa-accent)]/60 bg-[var(--wa-accent)]/5"
                        : "border-[var(--wa-border)] bg-[var(--wa-header)]/30"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleMember(model.id)}
                        className="flex items-center gap-2.5 text-left"
                      >
                        <div
                          className={`flex h-5 w-5 items-center justify-center rounded border ${
                            selected
                              ? "border-[var(--wa-accent)] bg-[var(--wa-accent)] text-white"
                              : "border-[var(--wa-muted)]"
                          }`}
                        >
                          {selected && <Check className="h-3.5 w-3.5" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            <span style={{ color: model.color }}>
                              {model.name}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--wa-muted)]">
                              @{model.handle}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--wa-muted)]">
                            {model.tagline}
                          </div>
                        </div>
                      </button>

                      {!route.available && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-400">
                          <Lock className="h-2.5 w-2.5" /> Needs key
                        </span>
                      )}
                    </div>

                    {selected && (
                      <div className="mt-2.5 pl-7">
                        <input
                          type="text"
                          value={
                            modelRoles[model.id] ?? model.defaultRole
                          }
                          onChange={(e) =>
                            setModelRoles((prev) => ({
                              ...prev,
                              [model.id]: e.target.value,
                            }))
                          }
                          placeholder="System persona for this model..."
                          className="w-full rounded-lg border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-2.5 py-1.5 text-[11px] text-[var(--wa-text)] outline-none focus:border-[var(--wa-accent)]"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add Custom OpenRouter Model */}
          <div className="rounded-xl border border-dashed border-[var(--wa-border)] p-3">
            <div className="mb-2 text-xs font-semibold">
              Add Any OpenRouter Model
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={customSlug}
                onChange={(e) => setCustomSlug(e.target.value)}
                placeholder="e.g. qwen/qwen-2.5-72b-instruct"
                className="rounded-lg border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-2.5 py-1.5 text-xs outline-none"
              />
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Display name (e.g. Qwen 72B)"
                className="rounded-lg border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-2.5 py-1.5 text-xs outline-none"
              />
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={customHandle}
                  onChange={(e) => setCustomHandle(e.target.value)}
                  placeholder="@handle"
                  className="w-full rounded-lg border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-2.5 py-1.5 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCustom}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--wa-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
            </div>
          </div>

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
              disabled={!name.trim() || memberIds.length === 0}
              className="rounded-lg bg-[var(--wa-accent)] px-5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {existingRoom ? "Save Changes" : "Create Group"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
