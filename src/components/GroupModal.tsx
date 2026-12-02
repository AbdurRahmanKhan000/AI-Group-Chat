"use client";

import React, { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  Users,
  X,
} from "lucide-react";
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
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [memberIds, setMemberIds] = useState<string[]>(
    existingRoom?.memberIds || [
      "claude-sonnet-4",
      "gemini-2.5-pro",
      "gpt-4o",
      "deepseek-r1",
    ]
  );
  const [modelRoles, setModelRoles] = useState<Record<string, string>>(
    existingRoom?.modelRoles || {}
  );
  const [editingPersonaId, setEditingPersonaId] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [contextLimit, setContextLimit] = useState<number>(
    existingRoom?.contextLimit ?? 20
  );
  const [debateRounds, setDebateRounds] = useState<number>(
    existingRoom?.debateRounds ?? 1
  );

  // Custom OpenRouter model
  const [customSlug, setCustomSlug] = useState("");
  const [customName, setCustomName] = useState("");

  if (!isOpen) return null;

  const toggleMember = (id: string) => {
    setMemberIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddCustom = () => {
    const slug = customSlug.trim();
    if (!slug) return;
    const short = customName.trim() || slug.split("/").pop() || "Custom";
    const handle = short
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 20);

    const newModel: ModelDefinition = {
      id: `custom-${slug.replace(/[^a-zA-Z0-9_-]/g, "-")}`,
      handle: handle || "custom",
      name: short,
      shortName: short.slice(0, 12),
      nativeProvider: "openai",
      openRouterModelId: slug,
      color: "#a855f7",
      avatarBg: "bg-purple-500/20 text-purple-400 border-purple-500/30",
      tagline: `OpenRouter (${slug})`,
      defaultRole: "Helpful group chat participant.",
      inputPricePer1M: 1.0,
      outputPricePer1M: 3.0,
      isCustom: true,
    };

    onAddCustomModel(newModel);
    setMemberIds((prev) => [...prev, newModel.id]);
    setCustomSlug("");
    setCustomName("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (memberIds.length === 0) return;

    const finalName = name.trim() || "New AI Group";
    const selectedNames = memberIds
      .map((id) => allModels.find((m) => m.id === id)?.shortName)
      .filter(Boolean)
      .join(", ");

    const now = Date.now();
    const room: ChatRoom = {
      id: existingRoom?.id || `room-${now}`,
      name: finalName,
      emoji,
      description: selectedNames || `${memberIds.length} AI models`,
      memberIds,
      modelRoles,
      contextLimit,
      contextSummary: existingRoom?.contextSummary,
      debateRounds,
      lastMessagePreview: existingRoom?.lastMessagePreview,
      lastSenderName: existingRoom?.lastSenderName,
      totalTokens: existingRoom?.totalTokens || 0,
      totalCost: existingRoom?.totalCost || 0,
      createdAt: existingRoom?.createdAt || now,
      updatedAt: now,
    };

    await onSaveRoom(room);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--wa-border)] bg-[var(--wa-sidebar)] text-[var(--wa-text)] shadow-2xl"
      >
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--wa-border)] bg-[var(--wa-header)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--wa-accent)]/15 text-[var(--wa-accent)]">
              <Users className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold">
              {existingRoom ? "Group Info" : "New Group"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[var(--wa-muted)] hover:bg-[var(--wa-active)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Emoji + Group Name on one clean WhatsApp row */}
          <div className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowEmojiPicker((v) => !v)}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--wa-border)] bg-[var(--wa-header)] text-2xl hover:border-[var(--wa-accent)]"
              title="Change group icon"
            >
              {emoji}
            </button>

            {showEmojiPicker && (
              <div className="absolute left-0 top-14 z-20 flex gap-1 rounded-xl border border-[var(--wa-border)] bg-[var(--wa-header)] p-2 shadow-xl">
                {EMOJI_OPTIONS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      setEmoji(em);
                      setShowEmojiPicker(false);
                    }}
                    className={`h-8 w-8 rounded-lg text-lg hover:bg-[var(--wa-active)] ${
                      emoji === em ? "bg-[var(--wa-accent)]/25" : ""
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Group subject (e.g. Coding Squad)"
              className="w-full border-b-2 border-[var(--wa-border)] bg-transparent py-2 text-sm font-medium outline-none focus:border-[var(--wa-accent)]"
            />
          </div>

          {/* Clean 2-column Member Selector */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--wa-muted)]">
                Participants ({memberIds.length} selected)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMemberIds(allModels.map((m) => m.id))}
                  className="text-[11px] text-[var(--wa-accent)] hover:underline"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={() => setMemberIds([])}
                  className="text-[11px] text-[var(--wa-muted)] hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {allModels.map((model) => {
                const selected = memberIds.includes(model.id);
                const route = resolveModelRoute(model, keys);
                return (
                  <div
                    key={model.id}
                    className={`rounded-xl border transition ${
                      selected
                        ? "border-[var(--wa-accent)] bg-[var(--wa-accent)]/10"
                        : "border-[var(--wa-border)] bg-[var(--wa-header)]/45 hover:bg-[var(--wa-hover)]"
                    }`}
                  >
                    <div className="flex items-center justify-between px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => toggleMember(model.id)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <div
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            selected
                              ? "border-[var(--wa-accent)] bg-[var(--wa-accent)] text-white"
                              : "border-[var(--wa-muted)]"
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: model.color }}
                            />
                            <span className="truncate">{model.name}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-[var(--wa-muted)]">
                            <span className="font-mono">@{model.handle}</span>
                            <span>·</span>
                            <span
                              className={
                                route.available
                                  ? "text-emerald-400"
                                  : "text-amber-400"
                              }
                            >
                              {route.available ? "Ready" : "Key needed"}
                            </span>
                          </div>
                        </div>
                      </button>

                      {selected && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingPersonaId((cur) =>
                              cur === model.id ? null : model.id
                            )
                          }
                          className="ml-1 rounded p-1 text-[var(--wa-muted)] hover:bg-[var(--wa-active)] hover:text-[var(--wa-text)]"
                          title="Edit AI role/persona"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {selected && editingPersonaId === model.id && (
                      <div className="border-t border-[var(--wa-border)] px-3 py-2">
                        <input
                          type="text"
                          value={modelRoles[model.id] ?? model.defaultRole}
                          onChange={(e) =>
                            setModelRoles((prev) => ({
                              ...prev,
                              [model.id]: e.target.value,
                            }))
                          }
                          placeholder="Custom persona..."
                          className="w-full rounded-md border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-2.5 py-1.5 text-[11px] outline-none focus:border-[var(--wa-accent)]"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Collapsible Advanced Settings */}
          <div className="rounded-xl border border-[var(--wa-border)] bg-[var(--wa-header)]/35">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-medium text-[var(--wa-muted)] hover:text-[var(--wa-text)]"
            >
              <span>Advanced (Context Window, Debate Rounds & Custom Models)</span>
              {showAdvanced ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>

            {showAdvanced && (
              <div className="border-t border-[var(--wa-border)] p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-[var(--wa-muted)]">
                      Context Window
                    </label>
                    <select
                      value={contextLimit}
                      onChange={(e) => setContextLimit(Number(e.target.value))}
                      className="w-full rounded-lg border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value={10}>Last 10 messages</option>
                      <option value={20}>Last 20 messages</option>
                      <option value={40}>Last 40 messages</option>
                      <option value={0}>All messages</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[var(--wa-muted)]">
                      Discuss Rounds
                    </label>
                    <select
                      value={debateRounds}
                      onChange={(e) => setDebateRounds(Number(e.target.value))}
                      className="w-full rounded-lg border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value={1}>1 Round</option>
                      <option value={2}>2 Rounds</option>
                      <option value={3}>3 Rounds</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--wa-muted)]">
                    Add OpenRouter Model
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customSlug}
                      onChange={(e) => setCustomSlug(e.target.value)}
                      placeholder="qwen/qwen-2.5-72b-instruct"
                      className="flex-1 rounded-lg border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-2.5 py-1.5 text-xs outline-none"
                    />
                    <input
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Name"
                      className="w-28 rounded-lg border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-2.5 py-1.5 text-xs outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustom}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--wa-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--wa-border)] bg-[var(--wa-header)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-1.5 text-xs font-medium text-[var(--wa-muted)] hover:bg-[var(--wa-active)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={memberIds.length === 0}
            className="rounded-lg bg-[var(--wa-accent)] px-5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
          >
            {existingRoom ? "Save" : "Create Group"}
          </button>
        </div>
      </form>
    </div>
  );
}
