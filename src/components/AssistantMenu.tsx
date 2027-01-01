import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  Globe,
  SlidersHorizontal,
  Sun,
  Moon,
  Clock,
  Laptop,
  Cpu,
  LogIn,
  LogOut,
  Trash2,
  Volume2,
  ChevronRight,
} from "lucide-react";
import {
  ASSISTANT_LANGUAGES,
  ASSISTANT_VOICES,
  AssistantLanguageId,
  AssistantVoiceId,
  getLanguageOption,
  getVoiceOption,
} from "../config/assistantConfig";
import { ThemeMode } from "../services/themeService";

interface LanguagePickerButtonProps {
  selectedLanguage: AssistantLanguageId;
  onSelectLanguage: (lang: AssistantLanguageId) => void;
}

export function LanguagePickerButton({
  selectedLanguage,
  onSelectLanguage,
}: LanguagePickerButtonProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const active = getLanguageOption(selectedLanguage);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        title="Switch language"
        className="min-h-[40px] px-2.5 sm:px-3 flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-slate-900/75 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 backdrop-blur-md transition-colors text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-500"
      >
        <Globe size={15} className="text-cyan-600 dark:text-cyan-400 shrink-0" />
        <span className="hidden sm:inline">{active.label}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label="Choose Siya's language"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 mt-2 w-60 max-h-[65dvh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-2xl p-1.5 z-50"
          >
            <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800/80 mb-1">
              Spoken language
            </div>
            {ASSISTANT_LANGUAGES.map((lang) => {
              const isSelected = lang.id === selectedLanguage;
              return (
                <button
                  key={lang.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelectLanguage(lang.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left text-sm transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-cyan-50 dark:bg-cyan-500/15 text-cyan-800 dark:text-cyan-200 font-medium"
                      : "hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="leading-tight truncate">{lang.label}</div>
                    {lang.nativeLabel !== lang.label && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {lang.nativeLabel}
                      </div>
                    )}
                  </div>
                  {isSelected && (
                    <Check size={15} className="text-cyan-600 dark:text-cyan-400 shrink-0 ml-2" />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface SettingsMenuButtonProps {
  selectedVoice: AssistantVoiceId;
  onSelectVoice: (voice: AssistantVoiceId) => void;
  onPreviewVoice: (voice: AssistantVoiceId) => void;
  themeMode: ThemeMode;
  onOpenThemeModal: () => void;
  onOpenDeviceHub: () => void;
  onClearChat: () => void;
  hasMessages: boolean;
  userLabel: string | null;
  onLoginClick: () => void;
  onLogoutClick: () => void;
}

export function SettingsMenuButton({
  selectedVoice,
  onSelectVoice,
  onPreviewVoice,
  themeMode,
  onOpenThemeModal,
  onOpenDeviceHub,
  onClearChat,
  hasMessages,
  userLabel,
  onLoginClick,
  onLogoutClick,
}: SettingsMenuButtonProps) {
  const [open, setOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setConfirmClear(false);
      return;
    }
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const ThemeIcon =
    themeMode === "light"
      ? Sun
      : themeMode === "dark"
      ? Moon
      : themeMode === "auto"
      ? Clock
      : Laptop;

  const themeLabel =
    themeMode === "light"
      ? "Light"
      : themeMode === "dark"
      ? "Dark"
      : themeMode === "auto"
      ? "Scheduled"
      : "System";

  const activeVoice = getVoiceOption(selectedVoice);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        title="Settings"
        aria-label="Settings"
        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-slate-900/75 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 backdrop-blur-md transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-500"
      >
        <SlidersHorizontal size={16} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="Siya settings"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 mt-2 w-72 max-h-[75dvh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-2xl p-2 z-50"
          >
            {/* Voice selector */}
            <div className="px-2 pt-1 pb-2 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center justify-between mb-1.5 px-0.5">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Voice
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {activeVoice.label}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {ASSISTANT_VOICES.map((voice) => {
                  const isSelected = voice.id === selectedVoice;
                  return (
                    <button
                      key={voice.id}
                      type="button"
                      onClick={() => {
                        onSelectVoice(voice.id);
                        onPreviewVoice(voice.id);
                      }}
                      className={`px-2.5 py-2 rounded-xl text-left transition-colors border cursor-pointer ${
                        isSelected
                          ? "border-cyan-500/60 bg-cyan-50 dark:bg-cyan-500/15 text-cyan-900 dark:text-cyan-100"
                          : "border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold">{voice.label}</span>
                        <Volume2
                          size={12}
                          className={isSelected ? "text-cyan-600 dark:text-cyan-400" : "text-slate-400"}
                        />
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {voice.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Navigation actions */}
            <div className="py-1.5 space-y-0.5 border-b border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onOpenThemeModal();
                }}
                className="w-full flex items-center justify-between px-2.5 py-2.5 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <ThemeIcon size={16} className="text-cyan-600 dark:text-cyan-400" />
                  <span>Theme schedule</span>
                </span>
                <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  {themeLabel}
                  <ChevronRight size={14} />
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onOpenDeviceHub();
                }}
                className="w-full flex items-center justify-between px-2.5 py-2.5 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Cpu size={16} className="text-cyan-600 dark:text-cyan-400" />
                  <span>Device & Visualizer</span>
                </span>
                <ChevronRight size={14} className="text-slate-400" />
              </button>

              {hasMessages && !confirmClear && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setConfirmClear(true)}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer"
                >
                  <Trash2 size={16} />
                  <span>Clear conversation</span>
                </button>
              )}

              {confirmClear && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10">
                  <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                    Clear all messages?
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClearChat();
                        setConfirmClear(false);
                        setOpen(false);
                      }}
                      className="px-2 py-1 text-xs font-medium rounded-md bg-rose-600 text-white hover:bg-rose-500 cursor-pointer"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-2 py-1 text-xs font-medium rounded-md bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Account */}
            <div className="pt-1.5">
              {userLabel ? (
                <div className="flex items-center justify-between gap-2 px-2.5 py-2">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Signed in
                    </div>
                    <div className="text-xs font-medium truncate">{userLabel}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onLogoutClick();
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
                  >
                    <LogOut size={14} />
                    <span>Log out</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onLoginClick();
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium bg-slate-900 dark:bg-cyan-600 hover:bg-slate-800 dark:hover:bg-cyan-500 text-white transition-colors cursor-pointer"
                >
                  <LogIn size={15} />
                  <span>Log in</span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
