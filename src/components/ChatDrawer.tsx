import React, { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X, Send, Trash2, Copy, Check, Loader2, Volume2 } from "lucide-react";
import { QUICK_PROMPT_SUGGESTIONS } from "../config/assistantConfig";

export interface DrawerMessage {
  id: string;
  sender: "user" | "anya";
  text: string;
}

interface ChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  messages: DrawerMessage[];
  isProcessing: boolean;
  onSendMessage: (text: string) => void;
  onClearChat: () => void;
  onSpeakMessage?: (text: string) => void;
  activeLanguageLabel: string;
}

export default function ChatDrawer({
  isOpen,
  onClose,
  messages,
  isProcessing,
  onSendMessage,
  onClearChat,
  onSpeakMessage,
  activeLanguageLabel,
}: ChatDrawerProps) {
  const [draft, setDraft] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    } else {
      setConfirmClear(false);
    }
  }, [isOpen, messages.length, isProcessing]);

  useEffect(() => {
    if (isOpen && window.innerWidth >= 640) {
      setTimeout(() => inputRef.current?.focus(), 180);
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || isProcessing) return;
    onSendMessage(cleaned);
    setDraft("");
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/40 dark:bg-black/60 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          {/* Slide-over panel (bottom sheet on mobile, right drawer on desktop) */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Conversation with Siya"
            initial={{ opacity: 0, y: 24, x: 0 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: 24, x: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-0 right-0 z-50 flex flex-col w-full h-[82dvh] sm:h-full sm:w-[420px] rounded-t-3xl sm:rounded-none sm:rounded-l-2xl bg-white/95 dark:bg-slate-950/95 text-slate-900 dark:text-slate-100 border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-slate-800 backdrop-blur-xl shadow-2xl"
          >
            {/* Mobile drag handle indicator */}
            <div className="sm:hidden w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-2.5 shrink-0" />

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="min-w-0">
                <h2 className="text-base font-semibold tracking-tight leading-tight">
                  Conversation
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  Siya · {activeLanguageLabel}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {messages.length > 0 && !confirmClear && (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-500"
                    title="Clear conversation"
                    aria-label="Clear conversation"
                  >
                    <Trash2 size={17} />
                  </button>
                )}

                {confirmClear && (
                  <div className="flex items-center gap-1 mr-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClearChat();
                        setConfirmClear(false);
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-rose-600 hover:bg-rose-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-500"
                  title="Close conversation"
                  aria-label="Close conversation"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            {/* Messages list */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    No messages yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[240px]">
                    Start talking with Siya or type a message below in any language.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.sender === "user";
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                    >
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1 px-1">
                        {isUser ? "You" : "Siya"}
                      </span>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap break-words ${
                          isUser
                            ? "bg-slate-900 text-white dark:bg-cyan-600 dark:text-white rounded-br-sm"
                            : "bg-slate-100 text-slate-900 dark:bg-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-bl-sm"
                        }`}
                      >
                        {msg.text}
                      </div>

                      {!isUser && (
                        <div className="flex items-center gap-1 mt-1 px-1">
                          {onSpeakMessage && (
                            <button
                              type="button"
                              onClick={() => onSpeakMessage(msg.text)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-cyan-300 rounded transition-colors cursor-pointer"
                              title="Play voice"
                              aria-label="Play voice"
                            >
                              <Volume2 size={12} />
                              <span>Listen</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.text)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-cyan-300 rounded transition-colors cursor-pointer"
                            title="Copy reply"
                            aria-label="Copy reply"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check size={12} />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {isProcessing && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-cyan-400 px-1 py-1">
                  <Loader2 size={14} className="animate-spin" />
                  <span>Siya is replying...</span>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Quick suggestions */}
            <div className="px-5 pt-2.5 pb-1 flex items-center gap-1.5 overflow-x-auto scrollbar-hide shrink-0 border-t border-slate-100 dark:border-slate-900">
              {QUICK_PROMPT_SUGGESTIONS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => onSendMessage(item.prompt)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-cyan-500/50 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Text input composer */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type in Hindi, Bhojpuri, English..."
                className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-cyan-500 dark:focus:border-cyan-400 text-[15px]"
              />
              <button
                type="submit"
                disabled={!draft.trim() || isProcessing}
                className="h-11 w-11 shrink-0 flex items-center justify-center rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
                title="Send message"
                aria-label="Send message"
              >
                <Send size={17} />
              </button>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
