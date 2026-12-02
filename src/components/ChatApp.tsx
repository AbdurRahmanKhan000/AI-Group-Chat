"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  KeyRound,
  Lock,
  MessageSquarePlus,
  Moon,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Square,
  Sun,
  Swords,
  Trash2,
  X,
} from "lucide-react";
import {
  APP_NAME,
  BUILTIN_MODELS,
  formatCost,
  resolveModelRoute,
} from "@/lib/models";
import {
  buildContextForModel,
  parseMentionTargets,
  streamModelResponse,
} from "@/lib/chat-engine";
import {
  clearAllUserData,
  clearRoomMessages,
  DEFAULT_API_KEYS,
  deleteRoom,
  hasAnyApiKey,
  initializeAndLoadRooms,
  loadApiKeys,
  loadCustomModels,
  loadRoomMessages,
  loadTheme,
  saveApiKeys,
  saveCustomModels,
  saveMessage,
  saveRoom,
  saveTheme,
} from "@/lib/storage";
import type { ApiKeys, ChatMessage, ChatRoom, ModelDefinition } from "@/lib/types";
import ApiKeysModal from "./ApiKeysModal";
import GroupModal from "./GroupModal";
import MessageBubble from "./MessageBubble";
import PrivacyModal from "./PrivacyModal";

export default function ChatApp() {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [keys, setKeys] = useState<ApiKeys>(DEFAULT_API_KEYS);
  const [customModels, setCustomModels] = useState<ModelDefinition[]>([]);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileView, setMobileView] = useState<"sidebar" | "chat">("chat");

  // Composer & @mention state
  const [input, setInput] = useState("");
  const [selectedPillIds, setSelectedPillIds] = useState<string[]>([]);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);

  // Streaming / Debate state
  const [typingModels, setTypingModels] = useState<string[]>([]);
  const [isDebating, setIsDebating] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Modals
  const [showKeysModal, setShowKeysModal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<ChatRoom | null>(null);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const allModels = useMemo(
    () => [...BUILTIN_MODELS, ...customModels],
    [customModels]
  );

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) || null,
    [rooms, activeRoomId]
  );

  const roomModels = useMemo(() => {
    if (!activeRoom) return [];
    return activeRoom.memberIds
      .map((id) => allModels.find((m) => m.id === id))
      .filter((m): m is ModelDefinition => Boolean(m));
  }, [activeRoom, allModels]);

  // Initial load
  useEffect(() => {
    const savedTheme = loadTheme();
    setTheme(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme === "dark");

    setKeys(loadApiKeys());
    setCustomModels(loadCustomModels());

    initializeAndLoadRooms().then((loaded) => {
      setRooms(loaded);
      if (loaded.length > 0) {
        setActiveRoomId(loaded[0].id);
      }
    });
  }, []);

  // Load messages when active room changes
  useEffect(() => {
    if (!activeRoomId) return;
    loadRoomMessages(activeRoomId).then((msgs) => {
      setMessages(msgs);
    });
    setReplyTo(null);
    setSelectedPillIds([]);
  }, [activeRoomId]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, typingModels.length]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    saveTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  const handleSaveKeys = (nextKeys: ApiKeys) => {
    setKeys(nextKeys);
    saveApiKeys(nextKeys);
  };

  const handleAddCustomModel = (model: ModelDefinition) => {
    const next = [...customModels.filter((m) => m.id !== model.id), model];
    setCustomModels(next);
    saveCustomModels(next);
  };

  const handleClearAllData = async () => {
    abortControllerRef.current?.abort();
    await clearAllUserData();
    setKeys({ ...DEFAULT_API_KEYS });
    setCustomModels([]);
    const freshRooms = await initializeAndLoadRooms();
    setRooms(freshRooms);
    if (freshRooms.length > 0) {
      setActiveRoomId(freshRooms[0].id);
      const msgs = await loadRoomMessages(freshRooms[0].id);
      setMessages(msgs);
    }
  };

  const handleSaveRoom = async (room: ChatRoom) => {
    await saveRoom(room);
    setRooms((prev) => {
      const exists = prev.some((r) => r.id === room.id);
      const updated = exists
        ? prev.map((r) => (r.id === room.id ? room : r))
        : [room, ...prev];
      return updated.sort((a, b) => b.updatedAt - a.updatedAt);
    });
    setActiveRoomId(room.id);
    setMobileView("chat");
  };

  const handleDeleteRoom = async (roomId: string) => {
    await deleteRoom(roomId);
    const remaining = rooms.filter((r) => r.id !== roomId);
    setRooms(remaining);
    if (activeRoomId === roomId) {
      setActiveRoomId(remaining[0]?.id || "");
    }
  };

  const handleClearCurrentChat = async () => {
    if (!activeRoom) return;
    await clearRoomMessages(activeRoom.id);
    const updatedRoom: ChatRoom = {
      ...activeRoom,
      contextSummary: undefined,
      totalTokens: 0,
      totalCost: 0,
      updatedAt: Date.now(),
    };
    await saveRoom(updatedRoom);
    setRooms((prev) => prev.map((r) => (r.id === updatedRoom.id ? updatedRoom : r)));
    setMessages([]);
  };

  const handleExportMarkdown = () => {
    if (!activeRoom) return;
    const lines = [
      `# ${activeRoom.emoji} ${activeRoom.name}`,
      `> ${activeRoom.description}`,
      "",
      ...messages.map((m) => {
        const time = new Date(m.createdAt).toLocaleString();
        return `### ${m.senderName} (${time})\n\n${m.content}\n`;
      }),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeRoom.name.toLowerCase().replace(/\s+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stopGeneration = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setTypingModels([]);
    setIsDebating(false);
  };

  /**
   * Streams a single model reply and persists it to state + IndexedDB.
   */
  const runSingleModelTurn = useCallback(
    async (
      model: ModelDefinition,
      room: ChatRoom,
      historySnapshot: ChatMessage[],
      signal: AbortSignal,
      extraInstruction?: string,
      replyContext?: ChatMessage | null
    ): Promise<ChatMessage | null> => {
      const route = resolveModelRoute(model, keys);
      if (!route.available || !route.provider) {
        const errMsg: ChatMessage = {
          id: `msg-${Date.now()}-${model.id}`,
          roomId: room.id,
          senderType: "ai",
          senderId: model.id,
          senderName: model.name,
          senderColor: model.color,
          content: "",
          status: "error",
          errorMessage: `No API key found for ${model.name}. Add an OpenRouter or ${model.nativeProvider} key in Settings.`,
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, errMsg]);
        await saveMessage(errMsg);
        return errMsg;
      }

      const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const placeholder: ChatMessage = {
        id: msgId,
        roomId: room.id,
        senderType: "ai",
        senderId: model.id,
        senderName: model.name,
        senderColor: model.color,
        content: "",
        reasoning: "",
        replyToId: replyContext?.id,
        replyToSender: replyContext?.senderName,
        replyToPreview: replyContext?.content.slice(0, 120),
        routeUsed: route.provider,
        status: "streaming",
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, placeholder]);
      setTypingModels((prev) =>
        prev.includes(model.shortName) ? prev : [...prev, model.shortName]
      );

      const { systemPrompt, messages: payloadMessages } = buildContextForModel(
        model,
        room,
        historySnapshot,
        roomModels,
        extraInstruction
      );

      let accContent = "";
      let accReasoning = "";
      let finalInputTok = 0;
      let finalOutputTok = 0;
      let finalCost = 0;
      let errorMsg: string | undefined;

      try {
        await streamModelResponse({
          provider: route.provider,
          apiKey: route.apiKey,
          upstreamModelId: route.upstreamModelId,
          modelDef: model,
          systemPrompt,
          messages: payloadMessages,
          signal,
          callbacks: {
            onDelta: (text) => {
              accContent += text;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === msgId ? { ...m, content: accContent } : m
                )
              );
            },
            onReasoning: (text) => {
              accReasoning += text;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === msgId ? { ...m, reasoning: accReasoning } : m
                )
              );
            },
            onUsage: (inTok, outTok, cost) => {
              finalInputTok = inTok;
              finalOutputTok = outTok;
              finalCost = cost;
            },
            onError: (err) => {
              errorMsg = err;
            },
            onDone: () => {},
          },
        });
      } catch (err) {
        if (signal.aborted) {
          errorMsg = accContent ? undefined : "Stopped by user.";
        } else {
          errorMsg = err instanceof Error ? err.message : "Request failed.";
        }
      }

      const finalMessage: ChatMessage = {
        ...placeholder,
        content: accContent,
        reasoning: accReasoning || undefined,
        inputTokens: finalInputTok || undefined,
        outputTokens: finalOutputTok || undefined,
        cost: finalCost || undefined,
        status: errorMsg && !accContent ? "error" : "done",
        errorMessage: errorMsg,
      };

      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? finalMessage : m))
      );
      setTypingModels((prev) => prev.filter((n) => n !== model.shortName));
      await saveMessage(finalMessage);

      if (finalInputTok > 0 || finalOutputTok > 0 || finalCost > 0) {
        const tokDelta = finalInputTok + finalOutputTok;
        setRooms((prev) =>
          prev.map((r) => {
            if (r.id !== room.id) return r;
            const nextRoom = {
              ...r,
              totalTokens: r.totalTokens + tokDelta,
              totalCost: r.totalCost + finalCost,
              updatedAt: Date.now(),
            };
            saveRoom(nextRoom);
            return nextRoom;
          })
        );
      }

      return finalMessage;
    },
    [keys, roomModels]
  );

  const handleSend = async () => {
    if (!activeRoom || !input.trim() || typingModels.length > 0) return;

    if (!hasAnyApiKey(keys)) {
      setShowKeysModal(true);
      return;
    }

    const userText = input.trim();
    const { targets } = parseMentionTargets(
      userText,
      roomModels,
      selectedPillIds
    );

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}-user`,
      roomId: activeRoom.id,
      senderType: "user",
      senderId: "user",
      senderName: "You",
      content: userText,
      replyToId: replyTo?.id,
      replyToSender: replyTo?.senderName,
      replyToPreview: replyTo?.content.slice(0, 120),
      status: "done",
      createdAt: Date.now(),
    };

    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    setInput("");
    setReplyTo(null);
    setMentionQuery(null);
    await saveMessage(userMessage);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Stream all targeted models in parallel
    await Promise.all(
      targets.map((model) =>
        runSingleModelTurn(
          model,
          activeRoom,
          nextHistory,
          controller.signal,
          undefined,
          replyTo
        )
      )
    );

    abortControllerRef.current = null;
  };

  /**
   * Discuss / Debate Mode: models take turns reacting to each other's latest messages.
   */
  const handleDiscussMode = async () => {
    if (!activeRoom || typingModels.length > 0 || isDebating) return;
    if (!hasAnyApiKey(keys)) {
      setShowKeysModal(true);
      return;
    }

    const availableModels = roomModels.filter(
      (m) => resolveModelRoute(m, keys).available
    );
    if (availableModels.length < 2) {
      const warnMsg: ChatMessage = {
        id: `msg-${Date.now()}-warn`,
        roomId: activeRoom.id,
        senderType: "system",
        senderId: "system",
        senderName: "System",
        content:
          "Discuss Mode needs at least **2 unlocked models** in this group. Add your OpenRouter or provider keys in Settings.",
        status: "done",
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, warnMsg]);
      return;
    }

    setIsDebating(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let runningHistory = [...messages];
    const rounds = activeRoom.debateRounds || 1;

    try {
      for (let round = 1; round <= rounds; round++) {
        for (const model of availableModels) {
          if (controller.signal.aborted) break;
          const reply = await runSingleModelTurn(
            model,
            activeRoom,
            runningHistory,
            controller.signal,
            `[Discuss Mode — Round ${round} of ${rounds}]: Read the other AI participants' latest replies carefully. Directly respond to their points—agree where warranted, challenge weak spots, or add a fresh angle. Keep it concise.`
          );
          if (reply && reply.content) {
            runningHistory = [...runningHistory, reply];
          }
        }
        if (controller.signal.aborted) break;
      }
    } finally {
      setIsDebating(false);
      abortControllerRef.current = null;
    }
  };

  /**
   * Smart Context Summarize: condenses older messages using the first available model.
   */
  const handleSummarizeContext = async () => {
    if (!activeRoom || isSummarizing || messages.length < 6) return;
    const available = roomModels.find(
      (m) => resolveModelRoute(m, keys).available
    );
    if (!available) {
      setShowKeysModal(true);
      return;
    }
    const route = resolveModelRoute(available, keys);
    if (!route.provider) return;

    setIsSummarizing(true);
    const controller = new AbortController();

    const transcript = messages
      .filter((m) => m.senderType !== "system" && m.content.trim())
      .map((m) => `[${m.senderName}]: ${m.content}`)
      .join("\n\n");

    let summaryText = "";
    try {
      await streamModelResponse({
        provider: route.provider,
        apiKey: route.apiKey,
        upstreamModelId: route.upstreamModelId,
        modelDef: available,
        systemPrompt:
          "You are a concise conversation summarizer. Summarize the key decisions, code/technical facts, and open questions from this group chat transcript in bullet points under 250 words.",
        messages: [{ role: "user", content: transcript }],
        signal: controller.signal,
        callbacks: {
          onDelta: (t) => {
            summaryText += t;
          },
          onReasoning: () => {},
          onUsage: () => {},
          onError: () => {},
          onDone: () => {},
        },
      });

      if (summaryText.trim()) {
        const updatedRoom: ChatRoom = {
          ...activeRoom,
          contextSummary: summaryText.trim(),
          updatedAt: Date.now(),
        };
        await saveRoom(updatedRoom);
        setRooms((prev) =>
          prev.map((r) => (r.id === updatedRoom.id ? updatedRoom : r))
        );
        const sysMsg: ChatMessage = {
          id: `msg-${Date.now()}-summary`,
          roomId: activeRoom.id,
          senderType: "system",
          senderId: "system",
          senderName: "System",
          content: `**Context Summarized** (pinned for future replies):\n\n${summaryText.trim()}`,
          status: "done",
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, sysMsg]);
        await saveMessage(sysMsg);
      }
    } finally {
      setIsSummarizing(false);
    }
  };

  // @mention autocomplete candidates
  const mentionCandidates = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    const allEntry = {
      id: "all",
      handle: "all",
      name: "Everyone in Group",
      color: "#00a884",
    };
    const list = [
      allEntry,
      ...roomModels.map((m) => ({
        id: m.id,
        handle: m.handle,
        name: m.name,
        color: m.color,
      })),
    ];
    return list.filter(
      (item) =>
        item.handle.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q)
    );
  }, [mentionQuery, roomModels]);

  const handleInputChange = (val: string) => {
    setInput(val);
    const cursor = textareaRef.current?.selectionStart ?? val.length;
    const beforeCursor = val.slice(0, cursor);
    const match = beforeCursor.match(/(?:^|\s)@([a-zA-Z0-9._-]*)$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionIndex(0);
    } else {
      setMentionQuery(null);
    }
  };

  const insertMention = (handle: string) => {
    const cursor = textareaRef.current?.selectionStart ?? input.length;
    const before = input.slice(0, cursor);
    const after = input.slice(cursor);
    const replaced = before.replace(/@([a-zA-Z0-9._-]*)$/, `@${handle} `);
    setInput(replaced + after);
    setMentionQuery(null);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionQuery !== null && mentionCandidates.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setMentionIndex((i) => (i + 1) % mentionCandidates.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setMentionIndex(
          (i) => (i - 1 + mentionCandidates.length) % mentionCandidates.length
        );
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        insertMention(mentionCandidates[mentionIndex].handle);
        return;
      }
      if (e.key === "Escape") {
        setMentionQuery(null);
        return;
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const togglePill = (modelId: string) => {
    setSelectedPillIds((prev) =>
      prev.includes(modelId)
        ? prev.filter((x) => x !== modelId)
        : [...prev, modelId]
    );
  };

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
    );
  }, [rooms, searchQuery]);

  const unlockedModelsCount = useMemo(
    () => allModels.filter((m) => resolveModelRoute(m, keys).available).length,
    [allModels, keys]
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--wa-bg)] text-[var(--wa-text)]">
      {/* LEFT SIDEBAR (WhatsApp Chat List) */}
      <aside
        className={`${
          mobileView === "sidebar" ? "flex" : "hidden"
        } md:flex w-full md:w-[340px] lg:w-[370px] shrink-0 flex-col border-r border-[var(--wa-border)] bg-[var(--wa-sidebar)]`}
      >
        {/* Sidebar Top Bar */}
        <div className="flex items-center justify-between bg-[var(--wa-header)] px-4 py-3 border-b border-[var(--wa-border)]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--wa-accent)] text-white font-bold shadow-sm">
              AI
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight">{APP_NAME}</h1>
              <p className="text-[11px] text-[var(--wa-muted)]">
                {unlockedModelsCount} models active
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowKeysModal(true)}
              className={`rounded-lg p-2 transition ${
                unlockedModelsCount === 0
                  ? "bg-amber-500/20 text-amber-400 animate-pulse"
                  : "text-[var(--wa-muted)] hover:bg-black/10 dark:hover:bg-white/10"
              }`}
              title="API Keys (BYOK)"
            >
              <KeyRound className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingRoom(null);
                setShowGroupModal(true);
              }}
              className="rounded-lg p-2 text-[var(--wa-muted)] hover:bg-black/10 dark:hover:bg-white/10"
              title="New AI Group"
            >
              <MessageSquarePlus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowPrivacyModal(true)}
              className="rounded-lg p-2 text-[var(--wa-muted)] hover:bg-black/10 dark:hover:bg-white/10"
              title="Security & Privacy Policy"
            >
              <ShieldCheck className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg p-2 text-[var(--wa-muted)] hover:bg-black/10 dark:hover:bg-white/10"
              title="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Search bar */}
        <div className="p-2.5 border-b border-[var(--wa-border)]">
          <div className="flex items-center gap-2 rounded-lg bg-[var(--wa-header)] px-3 py-1.5">
            <Search className="h-4 w-4 text-[var(--wa-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search groups..."
              className="w-full bg-transparent text-xs outline-none placeholder:text-[var(--wa-muted)]"
            />
          </div>
        </div>

        {/* Room List */}
        <div className="flex-1 overflow-y-auto">
          {filteredRooms.map((room) => {
            const isActive = room.id === activeRoomId;
            return (
              <div
                key={room.id}
                onClick={() => {
                  setActiveRoomId(room.id);
                  setMobileView("chat");
                }}
                className={`group flex cursor-pointer items-center gap-3 border-b border-[var(--wa-border)]/60 px-3.5 py-3 transition ${
                  isActive
                    ? "bg-[var(--wa-header)]"
                    : "hover:bg-[var(--wa-header)]/50"
                }`}
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--wa-accent)]/15 text-xl">
                  {room.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">
                      {room.name}
                    </span>
                    <span className="shrink-0 text-[10px] text-[var(--wa-muted)] tabular-nums">
                      {room.totalCost > 0 ? formatCost(room.totalCost) : ""}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[var(--wa-muted)]">
                    {room.description}
                  </p>
                  <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[var(--wa-muted)]">
                    <span>{room.memberIds.length} AIs</span>
                    {room.totalTokens > 0 && (
                      <span>· {room.totalTokens.toLocaleString()} tok</span>
                    )}
                  </div>
                </div>
                {rooms.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteRoom(room.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 rounded p-1 text-[var(--wa-muted)] hover:text-red-400"
                    title="Delete group"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Privacy Status */}
        <div className="border-t border-[var(--wa-border)] bg-[var(--wa-header)]/40 px-3.5 py-2 text-[11px] text-[var(--wa-muted)] flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Lock className="h-3 w-3 text-emerald-400" />
            Local browser storage only
          </span>
          <button
            type="button"
            onClick={() => setShowPrivacyModal(true)}
            className="text-[var(--wa-accent)] hover:underline"
          >
            Privacy
          </button>
        </div>
      </aside>

      {/* RIGHT PANE (Active Group Chat) */}
      <main
        className={`${
          mobileView === "chat" ? "flex" : "hidden"
        } md:flex flex-1 flex-col min-w-0 wa-wallpaper`}
      >
        {activeRoom ? (
          <>
            {/* Chat Header */}
            <header className="flex items-center justify-between gap-2 border-b border-[var(--wa-border)] bg-[var(--wa-header)] px-3 sm:px-5 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileView("sidebar")}
                  className="md:hidden rounded-lg p-1.5 text-[var(--wa-muted)] hover:bg-black/10"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--wa-accent)]/15 text-lg">
                  {activeRoom.emoji}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-sm font-semibold">
                      {activeRoom.name}
                    </h2>
                    {activeRoom.totalTokens > 0 && (
                      <span className="hidden sm:inline-block rounded-full bg-black/10 dark:bg-white/10 px-2 py-0.5 text-[10px] text-[var(--wa-muted)] tabular-nums">
                        {activeRoom.totalTokens.toLocaleString()} tok ·{" "}
                        {formatCost(activeRoom.totalCost)}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-[var(--wa-muted)]">
                    {typingModels.length > 0 ? (
                      <span className="font-medium text-[var(--wa-accent)]">
                        {typingModels.join(", ")} typing…
                      </span>
                    ) : (
                      roomModels.map((m) => `@${m.handle}`).join(", ")
                    )}
                  </p>
                </div>
              </div>

              {/* Header Action Buttons */}
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                {typingModels.length > 0 || isDebating ? (
                  <button
                    type="button"
                    onClick={stopGeneration}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/20 px-2.5 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/30"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    Stop
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDiscussMode}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wa-accent)]/40 bg-[var(--wa-accent)]/10 px-2.5 py-1.5 text-xs font-medium text-[var(--wa-accent)] hover:bg-[var(--wa-accent)]/20"
                    title="Let models reply to each other automatically"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Discuss</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSummarizeContext}
                  disabled={isSummarizing || messages.length < 6}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--wa-border)] px-2.5 py-1.5 text-xs text-[var(--wa-muted)] hover:text-[var(--wa-text)] disabled:opacity-40"
                  title="Summarize older messages into pinned context"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">
                    {isSummarizing ? "Summarizing..." : "Summarize"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="rounded-lg p-2 text-[var(--wa-muted)] hover:bg-black/10 dark:hover:bg-white/10"
                  title="Export chat as Markdown"
                >
                  <Download className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingRoom(activeRoom);
                    setShowGroupModal(true);
                  }}
                  className="rounded-lg p-2 text-[var(--wa-muted)] hover:bg-black/10 dark:hover:bg-white/10"
                  title="Group settings & personas"
                >
                  <Settings2 className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleClearCurrentChat}
                  className="rounded-lg p-2 text-[var(--wa-muted)] hover:text-red-400"
                  title="Clear messages in this group"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Missing API keys callout banner */}
            {!hasAnyApiKey(keys) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs">
                <span>
                  <strong>Setup required:</strong> Add your OpenRouter or direct
                  (Gemini / Claude / OpenAI / DeepSeek) API keys to start chatting.
                </span>
                <button
                  type="button"
                  onClick={() => setShowKeysModal(true)}
                  className="rounded-lg bg-amber-500 px-3 py-1 font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Add API Keys
                </button>
              </div>
            )}

            {/* Message Feed */}
            <div className="flex-1 overflow-y-auto py-3">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  onReply={(m) => {
                    setReplyTo(m);
                    textareaRef.current?.focus();
                  }}
                />
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Bottom Composer Area */}
            <div className="relative border-t border-[var(--wa-border)] bg-[var(--wa-header)] px-3 sm:px-5 py-2.5">
              {/* @mention Autocomplete Popup */}
              {mentionQuery !== null && mentionCandidates.length > 0 && (
                <div className="absolute bottom-full left-4 mb-2 w-72 overflow-hidden rounded-xl border border-[var(--wa-border)] bg-[var(--wa-sidebar)] shadow-xl">
                  <div className="border-b border-[var(--wa-border)] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--wa-muted)]">
                    Mention AI Participant
                  </div>
                  {mentionCandidates.map((cand, idx) => (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() => insertMention(cand.handle)}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition ${
                        idx === mentionIndex
                          ? "bg-[var(--wa-accent)]/20"
                          : "hover:bg-black/5 dark:hover:bg-white/5"
                      }`}
                    >
                      <span className="font-medium" style={{ color: cand.color }}>
                        {cand.name}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--wa-muted)]">
                        @{cand.handle}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Reply-to preview bar */}
              {replyTo && (
                <div className="mb-2 flex items-center justify-between rounded-lg border-l-4 border-[var(--wa-accent)] bg-black/5 dark:bg-black/25 px-3 py-1.5 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--wa-accent)]">
                      Replying to {replyTo.senderName}
                    </div>
                    <div className="truncate text-[var(--wa-muted)]">
                      {replyTo.content}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="ml-2 p-1 text-[var(--wa-muted)] hover:text-[var(--wa-text)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Quick-select target pills */}
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-[var(--wa-muted)] mr-0.5">
                  Send to:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedPillIds([])}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition border ${
                    selectedPillIds.length === 0
                      ? "border-[var(--wa-accent)] bg-[var(--wa-accent)]/20 text-[var(--wa-accent)]"
                      : "border-[var(--wa-border)] text-[var(--wa-muted)] hover:text-[var(--wa-text)]"
                  }`}
                >
                  @all
                </button>
                {roomModels.map((model) => {
                  const route = resolveModelRoute(model, keys);
                  const active = selectedPillIds.includes(model.id);
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() =>
                        route.available
                          ? togglePill(model.id)
                          : setShowKeysModal(true)
                      }
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition border ${
                        active
                          ? "border-[var(--wa-accent)] bg-[var(--wa-accent)]/20 text-[var(--wa-text)]"
                          : "border-[var(--wa-border)] text-[var(--wa-muted)] hover:text-[var(--wa-text)]"
                      }`}
                      title={
                        route.available
                          ? `Toggle @${model.handle}`
                          : `Click to add key for ${model.name}`
                      }
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: model.color }}
                      />
                      @{model.handle}
                      {!route.available && <Lock className="h-2.5 w-2.5 opacity-70" />}
                    </button>
                  );
                })}
              </div>

              {/* Input Box & Send Button */}
              <div className="flex items-end gap-2">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message… use @claude @gemini @gpt @deepseek or @all"
                  className="max-h-36 min-h-[42px] flex-1 resize-none rounded-xl border border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--wa-accent)]"
                />
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!input.trim() || typingModels.length > 0}
                  className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[var(--wa-accent)] text-white transition hover:opacity-90 disabled:opacity-40"
                  title="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-[var(--wa-muted)]">
            <p className="text-sm">Select or create an AI Group to start chatting.</p>
          </div>
        )}
      </main>

      {/* Modals */}
      <ApiKeysModal
        key={showKeysModal ? "keys-open" : "keys-closed"}
        isOpen={showKeysModal}
        onClose={() => setShowKeysModal(false)}
        keys={keys}
        onSave={handleSaveKeys}
        onClearAllData={handleClearAllData}
        allModels={allModels}
      />

      <GroupModal
        key={showGroupModal ? editingRoom?.id || "new-room" : "closed-room"}
        isOpen={showGroupModal}
        onClose={() => setShowGroupModal(false)}
        existingRoom={editingRoom}
        allModels={allModels}
        keys={keys}
        onSaveRoom={handleSaveRoom}
        onAddCustomModel={handleAddCustomModel}
      />

      <PrivacyModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />
    </div>
  );
}
