"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  KeyRound,
  Lock,
  MessageSquare,
  MessageSquarePlus,
  Moon,
  MoreVertical,
  PanelLeftClose,
  PanelLeftOpen,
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
  deleteMessage,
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
import Logo from "./Logo";
import MessageBubble from "./MessageBubble";
import PrivacyModal from "./PrivacyModal";

function formatShortDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function formatDateDivider(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (d.toDateString() === now.toDateString()) return "TODAY";
  if (d.toDateString() === yesterday.toDateString()) return "YESTERDAY";
  return d.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ChatApp() {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [keys, setKeys] = useState<ApiKeys>(DEFAULT_API_KEYS);
  const [customModels, setCustomModels] = useState<ModelDefinition[]>([]);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  // Layout & Search
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileView, setMobileView] = useState<"sidebar" | "chat">("chat");
  const [searchQuery, setSearchQuery] = useState("");
  const [showInChatSearch, setShowInChatSearch] = useState(false);
  const [inChatSearch, setInChatSearch] = useState("");
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);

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
    setShowInChatSearch(false);
    setInChatSearch("");
    setShowHeaderMenu(false);
  }, [activeRoomId]);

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
      lastMessagePreview: undefined,
      lastSenderName: undefined,
      totalTokens: 0,
      totalCost: 0,
      updatedAt: Date.now(),
    };
    await saveRoom(updatedRoom);
    setRooms((prev) =>
      prev.map((r) => (r.id === updatedRoom.id ? updatedRoom : r))
    );
    setMessages([]);
    setShowHeaderMenu(false);
  };

  const handleExportMarkdown = () => {
    if (!activeRoom) return;
    const lines = [
      `# ${activeRoom.emoji} ${activeRoom.name}`,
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
    setShowHeaderMenu(false);
  };

  const stopGeneration = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setTypingModels([]);
    setIsDebating(false);
  };

  const updateRoomPreview = useCallback(
    (
      roomId: string,
      preview: string,
      senderName: string,
      tokDelta = 0,
      costDelta = 0
    ) => {
      setRooms((prev) =>
        prev
          .map((r) => {
            if (r.id !== roomId) return r;
            const next: ChatRoom = {
              ...r,
              lastMessagePreview: preview.slice(0, 80),
              lastSenderName: senderName,
              totalTokens: r.totalTokens + tokDelta,
              totalCost: r.totalCost + costDelta,
              updatedAt: Date.now(),
            };
            saveRoom(next);
            return next;
          })
          .sort((a, b) => b.updatedAt - a.updatedAt)
      );
    },
    []
  );

  const runSingleModelTurn = useCallback(
    async (
      model: ModelDefinition,
      room: ChatRoom,
      historySnapshot: ChatMessage[],
      signal: AbortSignal,
      extraInstruction?: string,
      replyContext?: ChatMessage | null,
      replaceMessageId?: string
    ): Promise<ChatMessage | null> => {
      const route = resolveModelRoute(model, keys);
      if (!route.available || !route.provider) {
        const errMsg: ChatMessage = {
          id: replaceMessageId || `msg-${Date.now()}-${model.id}`,
          roomId: room.id,
          senderType: "ai",
          senderId: model.id,
          senderName: model.name,
          senderColor: model.color,
          content: "",
          status: "error",
          errorMessage: `Missing API key for ${model.name}.`,
          createdAt: Date.now(),
        };
        setMessages((prev) =>
          replaceMessageId
            ? prev.map((m) => (m.id === replaceMessageId ? errMsg : m))
            : [...prev, errMsg]
        );
        await saveMessage(errMsg);
        return errMsg;
      }

      const msgId =
        replaceMessageId ||
        `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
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

      setMessages((prev) =>
        replaceMessageId
          ? prev.map((m) => (m.id === replaceMessageId ? placeholder : m))
          : [...prev, placeholder]
      );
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
          errorMsg = accContent ? undefined : "Stopped.";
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

      if (accContent) {
        updateRoomPreview(
          room.id,
          accContent.replace(/[#*`]/g, ""),
          model.shortName,
          finalInputTok + finalOutputTok,
          finalCost
        );
      }

      return finalMessage;
    },
    [keys, roomModels, updateRoomPreview]
  );

  const handleSend = async () => {
    if (!activeRoom || !input.trim() || typingModels.length > 0) return;

    const userText = input.trim();
    const { targets } = parseMentionTargets(
      userText,
      roomModels,
      selectedPillIds
    );

    const anyTargetReady = targets.some(
      (m) => resolveModelRoute(m, keys).available
    );
    if (!anyTargetReady) {
      setShowKeysModal(true);
      return;
    }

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
    updateRoomPreview(activeRoom.id, userText, "You");

    const controller = new AbortController();
    abortControllerRef.current = controller;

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

  const handleDeleteMessage = async (msg: ChatMessage) => {
    await deleteMessage(msg.id);
    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
  };

  const handleRetryMessage = async (failedMsg: ChatMessage) => {
    if (!activeRoom) return;
    const model = allModels.find((m) => m.id === failedMsg.senderId);
    if (!model) return;
    const idx = messages.findIndex((m) => m.id === failedMsg.id);
    const historyBefore = idx > -1 ? messages.slice(0, idx) : messages;
    const controller = new AbortController();
    abortControllerRef.current = controller;
    await runSingleModelTurn(
      model,
      activeRoom,
      historyBefore,
      controller.signal,
      undefined,
      null,
      failedMsg.id
    );
    abortControllerRef.current = null;
  };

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
          "Discuss Mode requires at least **2 unlocked models**. Add API keys in Settings.",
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
            `[Discuss Mode — Round ${round}/${rounds}]: Respond directly to the other AIs' latest messages—agree, challenge, or refine.`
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

  const handleSummarizeContext = async () => {
    setShowHeaderMenu(false);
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
          "Summarize key decisions, facts, and open questions from this group chat in concise bullet points under 220 words.",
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
          content: `**Pinned Summary:**\n\n${summaryText.trim()}`,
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

  // @mention autocomplete
  const mentionCandidates = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    const allEntry = {
      id: "all",
      handle: "all",
      name: "All group models",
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

  const visibleMessages = useMemo(() => {
    const q = inChatSearch.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.content.toLowerCase().includes(q) ||
        m.senderName.toLowerCase().includes(q)
    );
  }, [messages, inChatSearch]);

  const unlockedModelsCount = useMemo(
    () => allModels.filter((m) => resolveModelRoute(m, keys).available).length,
    [allModels, keys]
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--wa-bg)] text-[var(--wa-text)]">
      {/* FAR-LEFT WHATSAPP WEB NAVIGATION RAIL (desktop) */}
      <nav className="hidden md:flex w-[58px] shrink-0 flex-col items-center justify-between border-r border-[var(--wa-border)] bg-[var(--wa-rail)] py-3">
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="rounded-xl p-1 hover:bg-[var(--wa-active)] transition"
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <Logo size={32} />
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--wa-muted)] hover:bg-[var(--wa-active)] hover:text-[var(--wa-text)]"
            title={sidebarCollapsed ? "Expand chats" : "Collapse chats"}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-5 w-5" />
            ) : (
              <PanelLeftClose className="h-5 w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setSidebarCollapsed(false);
              setMobileView("sidebar");
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--wa-active)] text-[var(--wa-text)]"
            title="Chats"
          >
            <MessageSquare className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingRoom(null);
              setShowGroupModal(true);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--wa-muted)] hover:bg-[var(--wa-active)] hover:text-[var(--wa-text)]"
            title="New Group"
          >
            <MessageSquarePlus className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setShowKeysModal(true)}
            className={`relative flex h-10 w-10 items-center justify-center rounded-full transition ${
              unlockedModelsCount === 0
                ? "bg-amber-500/20 text-amber-400"
                : "text-[var(--wa-muted)] hover:bg-[var(--wa-active)] hover:text-[var(--wa-text)]"
            }`}
            title="API Keys"
          >
            <KeyRound className="h-5 w-5" />
            {unlockedModelsCount === 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowPrivacyModal(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--wa-muted)] hover:bg-[var(--wa-active)] hover:text-[var(--wa-text)]"
            title="Privacy & Security"
          >
            <ShieldCheck className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--wa-muted)] hover:bg-[var(--wa-active)] hover:text-[var(--wa-text)]"
            title="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>
        </div>
      </nav>

      {/* COLLAPSIBLE WHATSAPP CHAT LIST SIDEBAR */}
      {!sidebarCollapsed && (
        <aside
          className={`${
            mobileView === "sidebar" ? "flex" : "hidden"
          } md:flex w-full md:w-[320px] lg:w-[350px] shrink-0 flex-col border-r border-[var(--wa-border)] bg-[var(--wa-sidebar)]`}
        >
          {/* Sidebar Header */}
          <div className="flex h-[58px] items-center justify-between px-4 border-b border-[var(--wa-border)] bg-[var(--wa-sidebar)]">
            <div className="flex items-center gap-2.5">
              <div className="md:hidden">
                <Logo size={28} />
              </div>
              <h1 className="text-lg font-bold tracking-tight">{APP_NAME}</h1>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setEditingRoom(null);
                  setShowGroupModal(true);
                }}
                className="rounded-full p-2 text-[var(--wa-muted)] hover:bg-[var(--wa-hover)] hover:text-[var(--wa-text)]"
                title="New Group"
              >
                <MessageSquarePlus className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setShowKeysModal(true)}
                className="md:hidden rounded-full p-2 text-[var(--wa-muted)] hover:bg-[var(--wa-hover)]"
                title="API Keys"
              >
                <KeyRound className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                className="hidden md:flex rounded-full p-2 text-[var(--wa-muted)] hover:bg-[var(--wa-hover)] hover:text-[var(--wa-text)]"
                title="Collapse sidebar"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* WhatsApp Search Input */}
          <div className="px-3 py-2 border-b border-[var(--wa-border)]/60">
            <div className="flex items-center gap-2.5 rounded-lg bg-[var(--wa-header)] px-3 py-1.5">
              <Search className="h-4 w-4 text-[var(--wa-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search or start new group"
                className="w-full bg-transparent text-xs outline-none placeholder:text-[var(--wa-muted)]"
              />
            </div>
          </div>

          {/* Chat List Rows */}
          <div className="flex-1 overflow-y-auto">
            {filteredRooms.map((room) => {
              const isActive = room.id === activeRoomId;
              const previewText = room.lastMessagePreview
                ? room.lastSenderName
                  ? `${room.lastSenderName}: ${room.lastMessagePreview}`
                  : room.lastMessagePreview
                : room.description;

              return (
                <div
                  key={room.id}
                  onClick={() => {
                    setActiveRoomId(room.id);
                    setMobileView("chat");
                  }}
                  className={`group flex cursor-pointer items-center gap-3 px-3.5 py-3 border-b border-[var(--wa-border)]/40 transition ${
                    isActive
                      ? "bg-[var(--wa-active)]"
                      : "hover:bg-[var(--wa-hover)]"
                  }`}
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--wa-header)] text-xl">
                    {room.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[14.5px] font-medium">
                        {room.name}
                      </span>
                      <span className="shrink-0 text-[11px] text-[var(--wa-muted)] tabular-nums">
                        {formatShortDate(room.updatedAt)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p className="truncate text-[12.5px] text-[var(--wa-muted)]">
                        {previewText}
                      </p>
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
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      )}

      {/* RIGHT PANE (WhatsApp Active Chat) */}
      <main
        className={`${
          mobileView === "chat" ? "flex" : "hidden"
        } md:flex flex-1 flex-col min-w-0 wa-wallpaper`}
      >
        {activeRoom ? (
          <>
            {/* WhatsApp Chat Header */}
            <header className="relative flex h-[58px] items-center justify-between gap-2 border-b border-[var(--wa-border)] bg-[var(--wa-header)] px-3 sm:px-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileView("sidebar")}
                  className="md:hidden rounded-full p-1.5 text-[var(--wa-muted)] hover:bg-[var(--wa-active)]"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>

                {sidebarCollapsed && (
                  <button
                    type="button"
                    onClick={() => setSidebarCollapsed(false)}
                    className="hidden md:flex rounded-full p-1.5 text-[var(--wa-muted)] hover:bg-[var(--wa-active)] hover:text-[var(--wa-text)]"
                    title="Expand sidebar"
                  >
                    <PanelLeftOpen className="h-5 w-5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setEditingRoom(activeRoom);
                    setShowGroupModal(true);
                  }}
                  className="flex items-center gap-2.5 min-w-0 text-left"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--wa-sidebar)] text-lg">
                    {activeRoom.emoji}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-[15px] font-semibold">
                        {activeRoom.name}
                      </h2>
                      {activeRoom.totalCost > 0 && (
                        <span className="hidden sm:inline-block rounded-full bg-black/15 px-2 py-0.5 text-[10px] text-[var(--wa-muted)] tabular-nums">
                          {formatCost(activeRoom.totalCost)}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[12px] text-[var(--wa-muted)]">
                      {typingModels.length > 0 ? (
                        <span className="font-medium text-[var(--wa-accent)]">
                          {typingModels.join(", ")} typing...
                        </span>
                      ) : (
                        roomModels.map((m) => m.shortName).join(", ")
                      )}
                    </p>
                  </div>
                </button>
              </div>

              {/* Clean Header Controls */}
              <div className="flex items-center gap-1 shrink-0">
                {typingModels.length > 0 || isDebating ? (
                  <button
                    type="button"
                    onClick={stopGeneration}
                    className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/30"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    Stop
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDiscussMode}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--wa-accent)]/15 px-3 py-1.5 text-xs font-medium text-[var(--wa-accent)] hover:bg-[var(--wa-accent)]/25"
                    title="Let models discuss together"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Discuss</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowInChatSearch((v) => !v)}
                  className="rounded-full p-2 text-[var(--wa-muted)] hover:bg-[var(--wa-active)] hover:text-[var(--wa-text)]"
                  title="Search messages"
                >
                  <Search className="h-4.5 w-4.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowKeysModal(true)}
                  className={`rounded-full p-2 transition ${
                    unlockedModelsCount === 0
                      ? "bg-amber-500/20 text-amber-400"
                      : "text-[var(--wa-muted)] hover:bg-[var(--wa-active)] hover:text-[var(--wa-text)]"
                  }`}
                  title="API Keys"
                >
                  <KeyRound className="h-4.5 w-4.5" />
                </button>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowHeaderMenu((v) => !v)}
                    className="rounded-full p-2 text-[var(--wa-muted)] hover:bg-[var(--wa-active)] hover:text-[var(--wa-text)]"
                    title="More options"
                  >
                    <MoreVertical className="h-4.5 w-4.5" />
                  </button>

                  {showHeaderMenu && (
                    <div className="absolute right-0 top-11 z-30 w-48 overflow-hidden rounded-xl border border-[var(--wa-border)] bg-[var(--wa-header)] py-1 shadow-xl text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRoom(activeRoom);
                          setShowGroupModal(true);
                          setShowHeaderMenu(false);
                        }}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left hover:bg-[var(--wa-active)]"
                      >
                        <Settings2 className="h-4 w-4 text-[var(--wa-muted)]" />
                        Group info
                      </button>
                      <button
                        type="button"
                        onClick={handleSummarizeContext}
                        disabled={isSummarizing || messages.length < 6}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left hover:bg-[var(--wa-active)] disabled:opacity-40"
                      >
                        <Sparkles className="h-4 w-4 text-[var(--wa-muted)]" />
                        {isSummarizing ? "Summarizing..." : "Summarize chat"}
                      </button>
                      <button
                        type="button"
                        onClick={handleExportMarkdown}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left hover:bg-[var(--wa-active)]"
                      >
                        <Download className="h-4 w-4 text-[var(--wa-muted)]" />
                        Export Markdown
                      </button>
                      <button
                        type="button"
                        onClick={handleClearCurrentChat}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-red-400 hover:bg-[var(--wa-active)]"
                      >
                        <Trash2 className="h-4 w-4" />
                        Clear messages
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </header>

            {/* In-chat Search Bar */}
            {showInChatSearch && (
              <div className="flex items-center gap-2 border-b border-[var(--wa-border)] bg-[var(--wa-sidebar)] px-4 py-2">
                <Search className="h-4 w-4 text-[var(--wa-muted)]" />
                <input
                  type="text"
                  autoFocus
                  value={inChatSearch}
                  onChange={(e) => setInChatSearch(e.target.value)}
                  placeholder="Search messages in this group..."
                  className="flex-1 bg-transparent text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setInChatSearch("");
                    setShowInChatSearch(false);
                  }}
                  className="text-[var(--wa-muted)] hover:text-[var(--wa-text)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Message Feed */}
            <div className="flex-1 overflow-y-auto py-3">
              {/* WhatsApp-style compact encryption/privacy pill */}
              <div className="my-2 flex justify-center px-4">
                <button
                  type="button"
                  onClick={() => setShowPrivacyModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--wa-header)]/95 px-3 py-1.5 text-[11px] text-[var(--wa-muted)] shadow-xs hover:text-[var(--wa-text)]"
                >
                  <Lock className="h-3 w-3 text-[var(--wa-accent)]" />
                  Keys &amp; chats are private to your browser
                </button>
              </div>

              {/* Compact Setup Prompt when no keys exist */}
              {!hasAnyApiKey(keys) && (
                <div className="my-3 flex justify-center px-4">
                  <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-[var(--wa-border)] bg-[var(--wa-header)] px-4 py-2.5 text-xs shadow-sm">
                    <span>
                      <strong>GPT Free</strong> works with no key! Add an OpenRouter or provider key to unlock more.
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowKeysModal(true)}
                      className="rounded-lg bg-[var(--wa-accent)] px-3 py-1 font-semibold text-white hover:opacity-90"
                    >
                      Add Keys
                    </button>
                  </div>
                </div>
              )}

              {visibleMessages.map((msg, idx) => {
                const prevMsg = idx > 0 ? visibleMessages[idx - 1] : null;
                const currentDay = new Date(msg.createdAt).toDateString();
                const prevDay = prevMsg
                  ? new Date(prevMsg.createdAt).toDateString()
                  : null;
                const showDate = currentDay !== prevDay;
                const showTail =
                  !prevMsg ||
                  prevMsg.senderId !== msg.senderId ||
                  showDate;

                return (
                  <React.Fragment key={msg.id}>
                    {showDate && (
                      <div className="my-2.5 flex justify-center">
                        <span className="rounded-lg bg-[var(--wa-header)] px-3 py-1 text-[11px] font-medium text-[var(--wa-muted)] shadow-xs">
                          {formatDateDivider(msg.createdAt)}
                        </span>
                      </div>
                    )}
                    <MessageBubble
                      message={msg}
                      showTail={showTail}
                      onReply={(m) => {
                        setReplyTo(m);
                        textareaRef.current?.focus();
                      }}
                      onRetry={handleRetryMessage}
                      onDelete={handleDeleteMessage}
                    />
                  </React.Fragment>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Bottom WhatsApp Composer */}
            <div className="relative border-t border-[var(--wa-border)] bg-[var(--wa-header)] px-3 sm:px-4 py-2.5">
              {/* @mention Autocomplete Popup */}
              {mentionQuery !== null && mentionCandidates.length > 0 && (
                <div className="absolute bottom-full left-4 mb-2 w-68 overflow-hidden rounded-xl border border-[var(--wa-border)] bg-[var(--wa-sidebar)] shadow-xl">
                  {mentionCandidates.map((cand, idx) => (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() => insertMention(cand.handle)}
                      className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-xs transition ${
                        idx === mentionIndex
                          ? "bg-[var(--wa-active)]"
                          : "hover:bg-[var(--wa-hover)]"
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

              {/* Quote-reply banner */}
              {replyTo && (
                <div className="mb-2 flex items-center justify-between rounded-lg border-l-4 border-[var(--wa-accent)] bg-black/15 px-3 py-1.5 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--wa-accent)]">
                      {replyTo.senderName}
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

              {/* Compact Horizontal Model Target Pills */}
              <div className="mb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedPillIds([])}
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                    selectedPillIds.length === 0
                      ? "bg-[var(--wa-accent)] text-white"
                      : "bg-[var(--wa-sidebar)] text-[var(--wa-muted)] hover:text-[var(--wa-text)]"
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
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                        active
                          ? "bg-[var(--wa-accent)] text-white"
                          : "bg-[var(--wa-sidebar)] text-[var(--wa-muted)] hover:text-[var(--wa-text)]"
                      }`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: active ? "#ffffff" : model.color,
                        }}
                      />
                      @{model.handle}
                      {!route.available && <Lock className="h-2.5 w-2.5 opacity-60" />}
                    </button>
                  );
                })}
              </div>

              {/* WhatsApp Rounded Input + Circular Send */}
              <div className="flex items-end gap-2">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message (@claude, @gemini, @gpt, @deepseek, @all)"
                  className="max-h-36 min-h-[42px] flex-1 resize-none rounded-lg bg-[var(--wa-input)] px-3.5 py-2.5 text-[14px] outline-none placeholder:text-[var(--wa-muted)]"
                />
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!input.trim() || typingModels.length > 0}
                  className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[var(--wa-accent)] text-white transition hover:opacity-90 disabled:opacity-40"
                  title="Send"
                >
                  <Send className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-[var(--wa-muted)]">
            <Logo size={56} />
            <p className="text-sm">Select or create a group to start chatting</p>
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
