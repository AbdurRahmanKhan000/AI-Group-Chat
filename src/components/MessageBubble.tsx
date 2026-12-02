"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Reply,
  AlertCircle,
  Brain,
} from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { formatCost, PROVIDER_META } from "@/lib/models";

interface MessageBubbleProps {
  message: ChatMessage;
  onReply: (msg: ChatMessage) => void;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function CodeBlock({
  children,
  className,
}: React.ComponentPropsWithoutRef<"code"> & { node?: unknown }) {
  const [copied, setCopied] = useState(false);

  const extractText = (node: React.ReactNode): string => {
    if (typeof node === "string") return node;
    if (typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(extractText).join("");
    if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
      return extractText(node.props.children);
    }
    return "";
  };

  const isInline = !className && !extractText(children).includes("\n");
  if (isInline) {
    return <code className={className}>{children}</code>;
  }

  const handleCopy = () => {
    const codeText = extractText(children);
    navigator.clipboard.writeText(codeText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div className="relative group/code my-2">
      <button
        type="button"
        onClick={handleCopy}
        className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded bg-slate-700/80 px-2 py-1 text-[11px] text-slate-200 opacity-0 transition group-hover/code:opacity-100 hover:bg-slate-600"
        title="Copy code"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-emerald-400" />
            Copied
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            Copy
          </>
        )}
      </button>
      <code className={className}>{children}</code>
    </div>
  );
}

export default function MessageBubble({
  message,
  onReply,
}: MessageBubbleProps) {
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [showReasoning, setShowReasoning] = useState(false);

  if (message.senderType === "system") {
    return (
      <div className="my-2 flex justify-center px-4">
        <div className="max-w-xl rounded-lg bg-[var(--wa-header)]/90 px-3.5 py-2 text-center text-xs leading-relaxed text-[var(--wa-muted)] shadow-sm border border-[var(--wa-border)]">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {message.content}
          </ReactMarkdown>
        </div>
      </div>
    );
  }

  const isUser = message.senderType === "user";
  const totalTokens =
    (message.inputTokens || 0) + (message.outputTokens || 0);

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(message.content).then(() => {
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 1500);
    });
  };

  return (
    <div
      className={`group flex w-full px-3 sm:px-6 py-1 ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      <div
        className={`relative max-w-[88%] sm:max-w-[75%] rounded-xl px-3.5 py-2 shadow-sm transition ${
          isUser
            ? "bg-[var(--wa-bubble-user)] text-[var(--wa-text)] rounded-tr-xs"
            : "bg-[var(--wa-bubble-ai)] text-[var(--wa-text)] rounded-tl-xs border border-[var(--wa-border)]/60"
        }`}
      >
        {/* Hover quick actions */}
        <div
          className={`absolute top-1.5 z-10 flex items-center gap-1 rounded-md bg-[var(--wa-header)]/95 px-1.5 py-0.5 shadow border border-[var(--wa-border)] opacity-0 transition group-hover:opacity-100 ${
            isUser ? "-left-16" : "-right-16"
          }`}
        >
          <button
            type="button"
            onClick={() => onReply(message)}
            className="p-1 text-[var(--wa-muted)] hover:text-[var(--wa-accent)]"
            title="Quote reply"
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopyMessage}
            className="p-1 text-[var(--wa-muted)] hover:text-[var(--wa-accent)]"
            title="Copy message"
          >
            {copiedMsg ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Sender header for AI messages */}
        {!isUser && (
          <div className="mb-1 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: message.senderColor || "#00a884" }}
              />
              <span
                className="text-xs font-semibold tracking-tight"
                style={{ color: message.senderColor || "#00a884" }}
              >
                {message.senderName}
              </span>
            </div>
            {message.routeUsed && (
              <span className="rounded bg-black/10 dark:bg-white/10 px-1.5 py-0.5 text-[10px] text-[var(--wa-muted)]">
                via {PROVIDER_META[message.routeUsed]?.label || message.routeUsed}
              </span>
            )}
          </div>
        )}

        {/* Quote-reply preview */}
        {message.replyToSender && message.replyToPreview && (
          <div className="mb-2 rounded-md border-l-4 border-[var(--wa-accent)] bg-black/5 dark:bg-black/25 px-2.5 py-1.5 text-xs">
            <div className="font-semibold text-[var(--wa-accent)]">
              {message.replyToSender}
            </div>
            <div className="line-clamp-2 text-[var(--wa-muted)]">
              {message.replyToPreview}
            </div>
          </div>
        )}

        {/* Collapsible reasoning block (DeepSeek R1, etc.) */}
        {message.reasoning && (
          <div className="mb-2 rounded-lg border border-[var(--wa-border)] bg-black/5 dark:bg-black/20">
            <button
              type="button"
              onClick={() => setShowReasoning((v) => !v)}
              className="flex w-full items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[var(--wa-muted)] hover:text-[var(--wa-text)]"
            >
              <Brain className="h-3.5 w-3.5 text-indigo-400" />
              <span>Thinking Process</span>
              {showReasoning ? (
                <ChevronDown className="ml-auto h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="ml-auto h-3.5 w-3.5" />
              )}
            </button>
            {showReasoning && (
              <div className="border-t border-[var(--wa-border)] px-2.5 py-2 text-xs whitespace-pre-wrap text-[var(--wa-muted)] max-h-60 overflow-y-auto">
                {message.reasoning}
              </div>
            )}
          </div>
        )}

        {/* Error state */}
        {message.status === "error" ? (
          <div className="flex items-start gap-2 rounded-md bg-red-500/10 border border-red-500/30 p-2 text-xs text-red-400">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Failed to respond</div>
              <div className="opacity-90">{message.errorMessage || "Unknown error"}</div>
            </div>
          </div>
        ) : (
          <div className="prose text-[14px] leading-relaxed break-words">
            {message.content ? (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
                components={{
                  code: CodeBlock,
                }}
              >
                {message.content}
              </ReactMarkdown>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-[var(--wa-muted)]">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--wa-accent)] [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--wa-accent)] [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--wa-accent)]" />
              </span>
            )}
          </div>
        )}

        {/* Footer: token & cost badge + timestamp */}
        <div className="mt-1 flex items-center justify-end gap-2 text-[10px] text-[var(--wa-muted)]">
          {!isUser && totalTokens > 0 && (
            <span className="rounded bg-black/5 dark:bg-white/5 px-1.5 py-0.5 tabular-nums">
              {totalTokens.toLocaleString()} tok · {formatCost(message.cost || 0)}
            </span>
          )}
          {message.status === "streaming" && (
            <span className="text-[var(--wa-accent)] font-medium">typing…</span>
          )}
          <span className="tabular-nums">{formatTime(message.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}
