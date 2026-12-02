"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import {
  AlertCircle,
  Brain,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Copy,
  Reply,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { formatCost, PROVIDER_META } from "@/lib/models";

interface MessageBubbleProps {
  message: ChatMessage;
  onReply: (msg: ChatMessage) => void;
  onRetry?: (msg: ChatMessage) => void;
  onDelete?: (msg: ChatMessage) => void;
  showTail?: boolean;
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
        className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded bg-slate-700/90 px-2 py-1 text-[11px] text-slate-200 opacity-0 transition group-hover/code:opacity-100 hover:bg-slate-600"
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
  onRetry,
  onDelete,
  showTail = true,
}: MessageBubbleProps) {
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [showReasoning, setShowReasoning] = useState(false);

  if (message.senderType === "system") {
    return (
      <div className="my-2 flex justify-center px-4">
        <div className="max-w-md rounded-lg bg-[var(--wa-header)]/90 px-3 py-1.5 text-center text-[11.5px] leading-relaxed text-[var(--wa-muted)] shadow-xs">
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
      className={`group flex w-full px-3 sm:px-8 md:px-12 py-0.5 ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      <div
        className={`relative max-w-[88%] sm:max-w-[74%] rounded-lg px-3 py-1.5 shadow-xs ${
          isUser
            ? `bg-[var(--wa-bubble-user)] text-[var(--wa-text)] ${
                showTail ? "rounded-tr-none" : ""
              }`
            : `bg-[var(--wa-bubble-ai)] text-[var(--wa-text)] ${
                showTail ? "rounded-tl-none" : ""
              }`
        }`}
      >
        {/* Authentic WhatsApp top-corner speech tail */}
        {showTail && isUser && (
          <svg
            viewBox="0 0 8 13"
            width="8"
            height="13"
            className="absolute -right-[7px] top-0 text-[var(--wa-bubble-user)] fill-current"
          >
            <path d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z" />
          </svg>
        )}
        {showTail && !isUser && (
          <svg
            viewBox="0 0 8 13"
            width="8"
            height="13"
            className="absolute -left-[7px] top-0 text-[var(--wa-bubble-ai)] fill-current"
          >
            <path d="M1.533 3.568L8 12.193V1H2.812C1.042 1 .474 2.156 1.533 3.568z" />
          </svg>
        )}

        {/* Hover quick actions */}
        <div
          className={`absolute top-1 z-10 flex items-center gap-0.5 rounded-md bg-[var(--wa-header)]/95 px-1 py-0.5 shadow border border-[var(--wa-border)] opacity-0 transition group-hover:opacity-100 ${
            isUser ? "-left-20" : "-right-20"
          }`}
        >
          <button
            type="button"
            onClick={() => onReply(message)}
            className="p-1 text-[var(--wa-muted)] hover:text-[var(--wa-accent)]"
            title="Reply"
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopyMessage}
            className="p-1 text-[var(--wa-muted)] hover:text-[var(--wa-accent)]"
            title="Copy"
          >
            {copiedMsg ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(message)}
              className="p-1 text-[var(--wa-muted)] hover:text-red-400"
              title="Delete message"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Sender header for AI messages */}
        {!isUser && (
          <div className="mb-0.5 flex items-center justify-between gap-3">
            <span
              className="text-[12.5px] font-semibold leading-snug"
              style={{ color: message.senderColor || "#00a884" }}
            >
              {message.senderName}
            </span>
            {message.routeUsed && (
              <span className="text-[10px] text-[var(--wa-muted)]">
                {PROVIDER_META[message.routeUsed]?.label || message.routeUsed}
              </span>
            )}
          </div>
        )}

        {/* WhatsApp Quote-reply box */}
        {message.replyToSender && message.replyToPreview && (
          <div className="mb-1.5 rounded-md border-l-4 border-[var(--wa-accent)] bg-black/10 dark:bg-black/25 px-2.5 py-1 text-[11.5px]">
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
          <div className="mb-1.5 rounded-md border border-[var(--wa-border)] bg-black/10 dark:bg-black/20">
            <button
              type="button"
              onClick={() => setShowReasoning((v) => !v)}
              className="flex w-full items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[var(--wa-muted)] hover:text-[var(--wa-text)]"
            >
              <Brain className="h-3.5 w-3.5 text-indigo-400" />
              <span>Thought process</span>
              {showReasoning ? (
                <ChevronDown className="ml-auto h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="ml-auto h-3.5 w-3.5" />
              )}
            </button>
            {showReasoning && (
              <div className="border-t border-[var(--wa-border)] px-2.5 py-1.5 text-[11.5px] whitespace-pre-wrap text-[var(--wa-muted)] max-h-56 overflow-y-auto">
                {message.reasoning}
              </div>
            )}
          </div>
        )}

        {/* Error state with Retry button */}
        {message.status === "error" ? (
          <div className="flex items-start justify-between gap-2 rounded-md bg-red-500/10 border border-red-500/25 p-2 text-xs text-red-400">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{message.errorMessage || "Failed to respond"}</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={() => onRetry(message)}
                className="inline-flex shrink-0 items-center gap-1 rounded bg-red-500/20 px-2 py-0.5 text-[11px] font-medium text-red-300 hover:bg-red-500/30"
              >
                <RotateCcw className="h-3 w-3" /> Retry
              </button>
            )}
          </div>
        ) : (
          <div className="prose text-[14px] leading-[1.42] break-words">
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
              <span className="inline-flex items-center gap-1 py-1 text-xs text-[var(--wa-muted)]">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--wa-muted)] [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--wa-muted)] [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--wa-muted)]" />
              </span>
            )}
          </div>
        )}

        {/* Bottom-right metadata + WhatsApp double ticks */}
        <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[10.5px] text-[var(--wa-muted)]">
          {!isUser && totalTokens > 0 && (
            <span className="tabular-nums opacity-85">
              {totalTokens.toLocaleString()} tok · {formatCost(message.cost || 0)}
            </span>
          )}
          <span className="tabular-nums">{formatTime(message.createdAt)}</span>
          {isUser && (
            <CheckCheck className="h-3.5 w-3.5 text-[var(--wa-tick)]" />
          )}
        </div>
      </div>
    </div>
  );
}
