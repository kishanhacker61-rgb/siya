import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sun,
  Moon,
  Clock,
  Laptop,
  X,
  Check,
  Sunrise,
  Sunset,
  Sparkles,
  Info,
  Calendar,
  Layers,
} from "lucide-react";
import {
  themeScheduler,
  ThemeMode,
  ThemeStateInfo,
} from "../services/themeService";

interface ThemeSchedulerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ThemeSchedulerModal({
  isOpen,
  onClose,
}: ThemeSchedulerModalProps) {
  const [themeState, setThemeState] = useState<ThemeStateInfo>(
    themeScheduler.getStateInfo()
  );
  const [dayStartInput, setDayStartInput] = useState(themeState.dayStartTime);
  const [nightStartInput, setNightStartInput] = useState(themeState.nightStartTime);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  useEffect(() => {
    const unsub = themeScheduler.subscribe((state) => {
      setThemeState(state);
      setDayStartInput(state.dayStartTime);
      setNightStartInput(state.nightStartTime);
    });
    return unsub;
  }, []);

  const handleSelectMode = (mode: ThemeMode) => {
    themeScheduler.setMode(mode);
    const label =
      mode === "auto"
        ? "Automatic Local Time Scheduler"
        : mode === "system"
        ? "System / OS Sync"
        : mode === "dark"
        ? "Dark Theme"
        : "Light Theme";
    setSaveToast(`Theme set to ${label}`);
    setTimeout(() => setSaveToast(null), 3000);
  };

  const handleSaveTimes = () => {
    themeScheduler.setScheduleTimes(dayStartInput, nightStartInput);
    setSaveToast("Custom sunrise/sunset schedule saved!");
    setTimeout(() => setSaveToast(null), 3000);
  };

  if (!isOpen) return null;

  const isDark = themeState.effectiveTheme === "dark";

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className={`relative w-full max-w-lg rounded-3xl p-6 sm:p-7 shadow-2xl border transition-colors duration-300 z-10 overflow-hidden ${
            isDark
              ? "bg-slate-900/95 border-slate-700/80 text-white"
              : "bg-white/95 border-slate-200 text-slate-900"
          } backdrop-blur-xl`}
        >
          {/* Ambient Glow */}
          <div
            className={`absolute -top-24 -right-24 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-20 ${
              isDark ? "bg-cyan-500" : "bg-amber-400"
            }`}
          />

          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div
                className={`p-2.5 rounded-2xl ${
                  isDark
                    ? "bg-violet-500/20 text-violet-400 border border-violet-500/30"
                    : "bg-amber-500/15 text-amber-600 border border-amber-500/20"
                }`}
              >
                {themeState.mode === "auto" ? (
                  <Clock className="w-5 h-5" />
                ) : themeState.mode === "system" ? (
                  <Laptop className="w-5 h-5" />
                ) : isDark ? (
                  <Moon className="w-5 h-5" />
                ) : (
                  <Sun className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold tracking-wide">
                  Automatic Theme Scheduler
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <span>Local Time:</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                    {themeState.formattedLocalTime}
                  </span>
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors text-slate-500 hover:text-slate-800 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Live Status Banner */}
          <div
            className={`mt-4 p-3.5 rounded-2xl border flex items-center justify-between text-xs transition-all ${
              isDark
                ? "bg-slate-800/80 border-slate-700 text-slate-200"
                : "bg-slate-100/90 border-slate-200 text-slate-800"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`w-2.5 h-2.5 rounded-full animate-pulse ${
                  isDark ? "bg-indigo-400 shadow-[0_0_8px_#818cf8]" : "bg-amber-500 shadow-[0_0_8px_#f59e0b]"
                }`}
              />
              <div>
                <div className="font-semibold text-xs flex items-center gap-1.5">
                  <span>Active Theme:</span>
                  <span
                    className={`uppercase tracking-wider px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      isDark
                        ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                        : "bg-amber-500/20 text-amber-700 border border-amber-500/30"
                    }`}
                  >
                    {themeState.effectiveTheme} Mode
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {themeState.nextTransitionText}
                </div>
              </div>
            </div>
          </div>

          {/* Mode Selector Cards */}
          <div className="mt-5 space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Schedule & Mode Selection
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Option 1: Auto Local Time Scheduler */}
              <button
                onClick={() => handleSelectMode("auto")}
                className={`p-3 rounded-2xl border text-left flex items-start gap-3 transition-all relative ${
                  themeState.mode === "auto"
                    ? isDark
                      ? "bg-violet-600/20 border-violet-500 ring-2 ring-violet-500/40 text-white"
                      : "bg-violet-50 border-violet-500 ring-2 ring-violet-500/30 text-violet-950"
                    : isDark
                    ? "bg-slate-800/40 border-slate-700/60 hover:bg-slate-800 text-slate-300"
                    : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
                }`}
              >
                <div
                  className={`p-2 rounded-xl mt-0.5 ${
                    themeState.mode === "auto"
                      ? "bg-violet-500 text-white"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Clock className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs">Auto Schedule</span>
                    {themeState.mode === "auto" && (
                      <Check className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                    )}
                  </div>
                  <p className="text-[11px] opacity-75 mt-0.5 leading-snug">
                    Daylight = Light, Sunset = Dark based on local clock
                  </p>
                </div>
              </button>

              {/* Option 2: System / OS */}
              <button
                onClick={() => handleSelectMode("system")}
                className={`p-3 rounded-2xl border text-left flex items-start gap-3 transition-all relative ${
                  themeState.mode === "system"
                    ? isDark
                      ? "bg-blue-600/20 border-blue-500 ring-2 ring-blue-500/40 text-white"
                      : "bg-blue-50 border-blue-500 ring-2 ring-blue-500/30 text-blue-950"
                    : isDark
                    ? "bg-slate-800/40 border-slate-700/60 hover:bg-slate-800 text-slate-300"
                    : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
                }`}
              >
                <div
                  className={`p-2 rounded-xl mt-0.5 ${
                    themeState.mode === "system"
                      ? "bg-blue-500 text-white"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Laptop className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs">System / OS</span>
                    {themeState.mode === "system" && (
                      <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                  <p className="text-[11px] opacity-75 mt-0.5 leading-snug">
                    Matches your device dark/light OS appearance
                  </p>
                </div>
              </button>

              {/* Option 3: Manual Light */}
              <button
                onClick={() => handleSelectMode("light")}
                className={`p-3 rounded-2xl border text-left flex items-start gap-3 transition-all relative ${
                  themeState.mode === "light"
                    ? "bg-amber-50 border-amber-500 ring-2 ring-amber-500/30 text-amber-950"
                    : isDark
                    ? "bg-slate-800/40 border-slate-700/60 hover:bg-slate-800 text-slate-300"
                    : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
                }`}
              >
                <div
                  className={`p-2 rounded-xl mt-0.5 ${
                    themeState.mode === "light"
                      ? "bg-amber-500 text-white"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Sun className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs">Always Light</span>
                    {themeState.mode === "light" && (
                      <Check className="w-3.5 h-3.5 text-amber-600" />
                    )}
                  </div>
                  <p className="text-[11px] opacity-75 mt-0.5 leading-snug">
                    Crisp daytime palette at all hours
                  </p>
                </div>
              </button>

              {/* Option 4: Manual Dark */}
              <button
                onClick={() => handleSelectMode("dark")}
                className={`p-3 rounded-2xl border text-left flex items-start gap-3 transition-all relative ${
                  themeState.mode === "dark"
                    ? "bg-indigo-600/20 border-indigo-500 ring-2 ring-indigo-500/40 text-white"
                    : isDark
                    ? "bg-slate-800/40 border-slate-700/60 hover:bg-slate-800 text-slate-300"
                    : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
                }`}
              >
                <div
                  className={`p-2 rounded-xl mt-0.5 ${
                    themeState.mode === "dark"
                      ? "bg-indigo-500 text-white"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Moon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs">Always Dark</span>
                    {themeState.mode === "dark" && (
                      <Check className="w-3.5 h-3.5 text-indigo-400" />
                    )}
                  </div>
                  <p className="text-[11px] opacity-75 mt-0.5 leading-snug">
                    Cyber dark space theme at all hours
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Schedule Time Customizer (Active especially in Auto Mode) */}
          <div
            className={`mt-5 p-4 rounded-2xl border transition-all ${
              themeState.mode === "auto"
                ? isDark
                  ? "bg-slate-800/60 border-slate-700"
                  : "bg-slate-50 border-slate-200"
                : "opacity-60 bg-slate-500/5 border-dashed border-slate-300 dark:border-slate-800"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs font-bold">
                <Calendar className="w-4 h-4 text-violet-500" />
                <span>Solar Transition Times (24-Hour)</span>
              </div>
              {themeState.mode !== "auto" && (
                <span className="text-[10px] text-amber-500 font-semibold bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                  Enable Auto Mode to activate
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Sunrise / Day start */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-400 flex items-center gap-1.5 mb-1.5">
                  <Sunrise className="w-3.5 h-3.5 text-amber-500" />
                  <span>Sunrise / Light (AM)</span>
                </label>
                <input
                  type="time"
                  value={dayStartInput}
                  onChange={(e) => setDayStartInput(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-mono font-medium border outline-none transition-colors ${
                    isDark
                      ? "bg-slate-900 border-slate-700 text-white focus:border-violet-500"
                      : "bg-white border-slate-300 text-slate-900 focus:border-violet-600"
                  }`}
                />
              </div>

              {/* Sunset / Night start */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-400 flex items-center gap-1.5 mb-1.5">
                  <Sunset className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Sunset / Dark (PM)</span>
                </label>
                <input
                  type="time"
                  value={nightStartInput}
                  onChange={(e) => setNightStartInput(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-mono font-medium border outline-none transition-colors ${
                    isDark
                      ? "bg-slate-900 border-slate-700 text-white focus:border-violet-500"
                      : "bg-white border-slate-300 text-slate-900 focus:border-violet-600"
                  }`}
                />
              </div>
            </div>

            {/* Quick Preset Buttons & Save */}
            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-700/60">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDayStartInput("06:00");
                    setNightStartInput("18:00");
                  }}
                  className="px-2 py-1 text-[10px] font-medium rounded-lg bg-slate-200/70 dark:bg-slate-700/70 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                >
                  6 AM - 6 PM
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDayStartInput("07:00");
                    setNightStartInput("19:00");
                  }}
                  className="px-2 py-1 text-[10px] font-medium rounded-lg bg-slate-200/70 dark:bg-slate-700/70 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                >
                  7 AM - 7 PM
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveTimes}
                className="px-3.5 py-1 text-xs font-semibold rounded-xl bg-violet-600 hover:bg-violet-700 text-white transition-colors shadow-sm"
              >
                Apply Schedule
              </button>
            </div>
          </div>

          {/* Toast Notification */}
          <AnimatePresence>
            {saveToast && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-4 left-6 right-6 py-2 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold text-center shadow-lg flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>{saveToast}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
