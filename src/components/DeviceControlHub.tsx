import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Smartphone,
  Zap,
  BatteryCharging,
  Battery,
  Volume2,
  VolumeX,
  Camera,
  Maximize2,
  Minimize2,
  MapPin,
  Clock,
  Wifi,
  X,
  Check,
  AlertCircle,
  Bell,
  Sliders,
  Sparkles,
  Palette,
  Eye,
  CheckCircle2,
  Layers,
  Sun,
  Moon,
  Laptop,
  Sunrise,
  Sunset,
  Calendar,
} from "lucide-react";
import { deviceService, BatteryInfo, DeviceInfo } from "../services/deviceService";
import { VisualizerStyle, VISUALIZER_STYLES } from "./Visualizer";
import { themeScheduler, ThemeMode, ThemeStateInfo } from "../services/themeService";

interface DeviceControlHubProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerAction?: (actionText: string) => void;
  currentVisualizerStyle?: VisualizerStyle;
  onSelectVisualizerStyle?: (style: VisualizerStyle) => void;
}

export default function DeviceControlHub({
  isOpen,
  onClose,
  onTriggerAction,
  currentVisualizerStyle = "crystal-orb",
  onSelectVisualizerStyle,
}: DeviceControlHubProps) {
  const [torchOn, setTorchOn] = useState(deviceService.isTorchOn);
  const [battery, setBattery] = useState<BatteryInfo | null>(null);
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>(deviceService.getDeviceInfo());
  const [brightness, setBrightness] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(!!document.fullscreenElement);
  const [location, setLocation] = useState<{ latitude: number; longitude: number; accuracy: number } | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraFacing, setCameraFacing] = useState<"user" | "environment">("environment");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  
  // Theme Scheduler state
  const [themeState, setThemeState] = useState<ThemeStateInfo>(themeScheduler.getStateInfo());
  const [hubDayStart, setHubDayStart] = useState(themeState.dayStartTime);
  const [hubNightStart, setHubNightStart] = useState(themeState.nightStartTime);

  useEffect(() => {
    const unsub = themeScheduler.subscribe((state) => {
      setThemeState(state);
      setHubDayStart(state.dayStartTime);
      setHubNightStart(state.nightStartTime);
    });
    return unsub;
  }, []);

  const handleSetThemeMode = (mode: ThemeMode) => {
    themeScheduler.setMode(mode);
    const modeName =
      mode === "auto"
        ? "Automatic Local Time Scheduler"
        : mode === "system"
        ? "System / OS Theme Sync"
        : mode === "dark"
        ? "Dark Theme"
        : "Light Theme";
    showStatus(`🌓 Theme set to ${modeName}`);
  };

  const handleSaveHubSchedule = () => {
    themeScheduler.setScheduleTimes(hubDayStart, hubNightStart);
    showStatus("✅ Custom solar schedule saved (Sunrise & Sunset)!");
  };

  // Timer state
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [timerInput, setTimerInput] = useState("30");

  useEffect(() => {
    if (isOpen) {
      // Update battery status
      deviceService.getBatteryInfo().then((info) => setBattery(info));
      setDeviceInfo(deviceService.getDeviceInfo());
      setTorchOn(deviceService.isTorchOn);
      setIsFullscreen(!!document.fullscreenElement);
    }
  }, [isOpen]);

  useEffect(() => {
    let interval: any;
    if (timerSeconds !== null && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => (prev !== null && prev > 1 ? prev - 1 : 0));
      }, 1000);
    } else if (timerSeconds === 0) {
      deviceService.playTestBeep();
      deviceService.triggerVibration([300, 200, 300, 200, 500]);
      setStatusMessage("⏰ Timer Finished! Siya alert alarm triggered.");
      setTimerSeconds(null);
    }
    return () => clearInterval(interval);
  }, [timerSeconds]);

  const showStatus = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleToggleTorch = async () => {
    const res = await deviceService.toggleTorch();
    setTorchOn(res.state);
    showStatus(res.message);
  };

  const handleVibrate = (pattern: number[]) => {
    const success = deviceService.triggerVibration(pattern);
    showStatus(success ? "Vibration haptic triggered!" : "Vibration API triggered");
  };

  const handleToggleFullscreen = async () => {
    const newState = await deviceService.toggleFullscreen();
    setIsFullscreen(newState);
    showStatus(newState ? "Entered Fullscreen Mode" : "Exited Fullscreen Mode");
  };

  const handleBrightnessChange = (val: number) => {
    setBrightness(val);
    deviceService.setBrightness(val);
  };

  const handleFetchLocation = async () => {
    setLoadingLocation(true);
    const loc = await deviceService.getCurrentLocation();
    setLoadingLocation(false);
    if (loc) {
      setLocation(loc);
      showStatus(`Location acquired: ${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}`);
    } else {
      showStatus("Could not acquire GPS location. Please check location permissions.");
    }
  };

  const handleToggleCamera = async () => {
    if (cameraActive) {
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
        setCameraStream(null);
      }
      setCameraActive(false);
      showStatus("Camera closed");
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: cameraFacing },
        });
        setCameraStream(stream);
        setCameraActive(true);
        showStatus("Camera preview active!");
      } catch (e: any) {
        showStatus("Camera permission denied or camera unavailable.");
      }
    }
  };

  const switchCameraFacing = async () => {
    const nextFacing = cameraFacing === "user" ? "environment" : "user";
    setCameraFacing(nextFacing);
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing },
      });
      setCameraStream(stream);
      showStatus(`Switched to ${nextFacing === "user" ? "Front Selfie" : "Back"} Camera`);
    } catch (e) {
      showStatus("Failed to switch camera source");
    }
  };

  const handleSelectStyle = (styleId: VisualizerStyle) => {
    if (onSelectVisualizerStyle) {
      onSelectVisualizerStyle(styleId);
      const selected = VISUALIZER_STYLES.find((s) => s.id === styleId);
      showStatus(`✨ Visualizer switched to "${selected?.name || styleId}"`);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-8 shadow-2xl text-white max-h-[92vh] overflow-y-auto"
        >
          {/* Top Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                <Smartphone size={20} />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                  Siya Device Control Hub
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    Live Hardware
                  </span>
                </h2>
                <p className="text-xs text-slate-400">Manage visualizer styles, torch, battery, haptics & camera</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-all cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Status Toast Message */}
          {statusMessage && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-500/20 to-blue-500/20 border border-violet-500/40 text-violet-200 text-xs font-medium flex items-center gap-2"
            >
              <Sparkles size={16} className="shrink-0 text-violet-400 animate-pulse" />
              <span>{statusMessage}</span>
            </motion.div>
          )}

          {/* ========================================================================= */}
          {/* FEATURED: AUTOMATIC THEME & SOLAR TIME SCHEDULER */}
          {/* ========================================================================= */}
          <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-slate-800/90 to-slate-800/50 border border-slate-700/80 shadow-lg">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <Clock size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    Automatic Theme Scheduler
                    <span
                      className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded-full border ${
                        themeState.effectiveTheme === "dark"
                          ? "bg-indigo-500/20 text-indigo-300 border-indigo-500/40"
                          : "bg-amber-500/20 text-amber-300 border-amber-500/40"
                      }`}
                    >
                      {themeState.effectiveTheme} mode active
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Switches light & dark mode dynamically based on local clock ({themeState.formattedLocalTime}) or system preferences
                  </p>
                </div>
              </div>
            </div>

            {/* Mode selection buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3.5">
              {/* Auto */}
              <button
                type="button"
                onClick={() => handleSetThemeMode("auto")}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  themeState.mode === "auto"
                    ? "bg-violet-600/30 border-violet-500 ring-1 ring-violet-500 text-white"
                    : "bg-slate-900/60 border-slate-700/60 hover:bg-slate-900/90 text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Clock size={15} className={themeState.mode === "auto" ? "text-violet-400" : "text-slate-400"} />
                  {themeState.mode === "auto" && <Check size={13} className="text-violet-400" />}
                </div>
                <div className="text-xs font-bold">Auto Schedule</div>
                <div className="text-[9px] text-slate-400">Solar Day/Night</div>
              </button>

              {/* System */}
              <button
                type="button"
                onClick={() => handleSetThemeMode("system")}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  themeState.mode === "system"
                    ? "bg-blue-600/30 border-blue-500 ring-1 ring-blue-500 text-white"
                    : "bg-slate-900/60 border-slate-700/60 hover:bg-slate-900/90 text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Laptop size={15} className={themeState.mode === "system" ? "text-blue-400" : "text-slate-400"} />
                  {themeState.mode === "system" && <Check size={13} className="text-blue-400" />}
                </div>
                <div className="text-xs font-bold">System OS</div>
                <div className="text-[9px] text-slate-400">Sync with Device</div>
              </button>

              {/* Light */}
              <button
                type="button"
                onClick={() => handleSetThemeMode("light")}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  themeState.mode === "light"
                    ? "bg-amber-600/30 border-amber-500 ring-1 ring-amber-500 text-white"
                    : "bg-slate-900/60 border-slate-700/60 hover:bg-slate-900/90 text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Sun size={15} className={themeState.mode === "light" ? "text-amber-400" : "text-slate-400"} />
                  {themeState.mode === "light" && <Check size={13} className="text-amber-400" />}
                </div>
                <div className="text-xs font-bold">Daylight</div>
                <div className="text-[9px] text-slate-400">Always Light</div>
              </button>

              {/* Dark */}
              <button
                type="button"
                onClick={() => handleSetThemeMode("dark")}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  themeState.mode === "dark"
                    ? "bg-indigo-600/30 border-indigo-500 ring-1 ring-indigo-500 text-white"
                    : "bg-slate-900/60 border-slate-700/60 hover:bg-slate-900/90 text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Moon size={15} className={themeState.mode === "dark" ? "text-indigo-400" : "text-slate-400"} />
                  {themeState.mode === "dark" && <Check size={13} className="text-indigo-400" />}
                </div>
                <div className="text-xs font-bold">Dark Space</div>
                <div className="text-[9px] text-slate-400">Always Dark</div>
              </button>
            </div>

            {/* Schedule time configuration bar */}
            <div className="p-3 bg-slate-900/70 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-[11px]">{themeState.nextTransitionText}</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 bg-slate-950/80 px-2 py-1 rounded-lg border border-slate-800">
                  <Sunrise size={13} className="text-amber-400" />
                  <input
                    type="time"
                    value={hubDayStart}
                    onChange={(e) => setHubDayStart(e.target.value)}
                    className="bg-transparent text-white text-[11px] font-mono outline-none w-16"
                  />
                </div>
                <div className="flex items-center gap-1.5 bg-slate-950/80 px-2 py-1 rounded-lg border border-slate-800">
                  <Sunset size={13} className="text-indigo-400" />
                  <input
                    type="time"
                    value={hubNightStart}
                    onChange={(e) => setHubNightStart(e.target.value)}
                    className="bg-transparent text-white text-[11px] font-mono outline-none w-16"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveHubSchedule}
                  className="px-2.5 py-1 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                >
                  Save Times
                </button>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* FEATURED: CENTER ANIMATION & VISUALIZER STYLE SWITCHER MENU */}
          {/* ========================================================================= */}
          <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-slate-800/90 to-slate-800/50 border border-slate-700/80 shadow-lg">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-violet-500/20 text-violet-400 border border-violet-500/30">
                  <Palette size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    Center Animation Style
                    <span className="text-[10px] font-normal uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
                      5 Styles Available
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Switch between dynamic holographic visualizer themes for Siya
                  </p>
                </div>
              </div>
            </div>

            {/* Visualizer Style Cards Menu Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {VISUALIZER_STYLES.map((styleOpt) => {
                const isActive = currentVisualizerStyle === styleOpt.id;
                return (
                  <button
                    key={styleOpt.id}
                    type="button"
                    onClick={() => handleSelectStyle(styleOpt.id)}
                    className={`relative text-left p-3 rounded-xl transition-all cursor-pointer border flex flex-col justify-between overflow-hidden group ${
                      isActive
                        ? "bg-slate-900/95 border-violet-500/80 shadow-[0_0_20px_rgba(139,92,246,0.25)] ring-1 ring-violet-500/50"
                        : "bg-slate-900/60 hover:bg-slate-900/90 border-slate-700/60 hover:border-slate-600"
                    }`}
                  >
                    {/* Top Accent Color Bar */}
                    <div
                      className={`absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r ${styleOpt.gradient} ${
                        isActive ? "opacity-100" : "opacity-40 group-hover:opacity-80"
                      } transition-opacity`}
                    />

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{styleOpt.icon}</span>
                          <span className="text-xs font-bold text-white group-hover:text-violet-300 transition-colors">
                            {styleOpt.name}
                          </span>
                        </div>
                        <span
                          className={`text-[9px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded ${
                            isActive
                              ? "bg-violet-500/20 text-violet-300 border border-violet-500/40"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {styleOpt.badge}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-300 font-medium line-clamp-1 mb-1">
                        {styleOpt.tagline}
                      </p>
                      <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                        {styleOpt.description}
                      </p>
                    </div>

                    {/* Bottom Status / Selection Indicator */}
                    <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px]">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Layers size={12} className="text-slate-400" />
                        Theme Engine
                      </span>
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 font-bold text-violet-400">
                          <CheckCircle2 size={13} className="text-violet-400" />
                          <span>Active Style</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 group-hover:text-slate-200 font-medium">
                          Click to Apply →
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ========================================================================= */}
          {/* HARDWARE CONTROL CARDS GRID */}
          {/* ========================================================================= */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* 1. Flashlight / Torch Card */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2 rounded-xl ${torchOn ? "bg-amber-500/20 text-amber-400" : "bg-slate-700 text-slate-400"}`}>
                    <Zap size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">Torch / Flashlight</h3>
                    <p className="text-[11px] text-slate-400">{torchOn ? "Active & beaming" : "Hardware off"}</p>
                  </div>
                </div>
                <button
                  onClick={handleToggleTorch}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all shadow-md cursor-pointer ${
                    torchOn
                      ? "bg-amber-500 text-slate-950 shadow-amber-500/30 hover:bg-amber-400"
                      : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                  }`}
                >
                  {torchOn ? "TURN OFF" : "TURN ON"}
                </button>
              </div>
              <div className="text-[11px] text-slate-400 bg-slate-900/60 rounded-xl px-3 py-1.5 flex items-center justify-between">
                <span>Status:</span>
                <span className={`font-bold ${torchOn ? "text-amber-400" : "text-slate-500"}`}>
                  {torchOn ? "ON ●" : "OFF ○"}
                </span>
              </div>
            </div>

            {/* 2. Battery Status Card */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                    {battery?.charging ? <BatteryCharging size={18} /> : <Battery size={18} />}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">Battery Health</h3>
                    <p className="text-[11px] text-slate-400">
                      {battery ? `${battery.level}% ${battery.charging ? "(Charging)" : ""}` : "Fetching battery info..."}
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Battery Progress Bar */}
              <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden mb-2">
                <div
                  className={`h-full transition-all duration-500 ${
                    (battery?.level || 100) < 20
                      ? "bg-red-500"
                      : (battery?.level || 100) < 50
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                  }`}
                  style={{ width: `${battery?.level || 100}%` }}
                />
              </div>

              <div className="text-[11px] text-slate-400 bg-slate-900/60 rounded-xl px-3 py-1.5 flex items-center justify-between">
                <span>Power Source:</span>
                <span className="font-semibold text-slate-300">
                  {battery?.charging ? "AC / USB Charger" : "Battery Discharging"}
                </span>
              </div>
            </div>

            {/* 3. Screen Brightness / Backlight Overlay */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex flex-col justify-between">
              <div className="flex items-center gap-2.5 mb-2">
                <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
                  <Sliders size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Screen Backlight</h3>
                  <p className="text-[11px] text-slate-400">Brightness: {brightness}%</p>
                </div>
              </div>

              <input
                type="range"
                min="10"
                max="100"
                value={brightness}
                onChange={(e) => handleBrightnessChange(Number(e.target.value))}
                className="w-full accent-blue-500 my-2 cursor-pointer"
              />

              <div className="flex gap-2">
                <button
                  onClick={() => handleBrightnessChange(25)}
                  className="flex-1 py-1 text-[10px] font-semibold bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-300 cursor-pointer"
                >
                  Night 25%
                </button>
                <button
                  onClick={() => handleBrightnessChange(60)}
                  className="flex-1 py-1 text-[10px] font-semibold bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-300 cursor-pointer"
                >
                  Medium 60%
                </button>
                <button
                  onClick={() => handleBrightnessChange(100)}
                  className="flex-1 py-1 text-[10px] font-semibold bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-300 cursor-pointer"
                >
                  Max 100%
                </button>
              </div>
            </div>

            {/* 4. Haptic Vibration & Sound */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400">
                    <Bell size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">Vibration & Audio</h3>
                    <p className="text-[11px] text-slate-400">Test haptic motor and alert audio</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-2">
                <button
                  onClick={() => handleVibrate([200, 100, 200])}
                  className="py-1.5 px-2 bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 rounded-xl text-xs font-medium text-purple-200 cursor-pointer"
                >
                  📳 Pulse Buzz
                </button>
                <button
                  onClick={() => deviceService.playTestBeep()}
                  className="py-1.5 px-2 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 rounded-xl text-xs font-medium text-indigo-200 cursor-pointer"
                >
                  🔔 Audio Beep
                </button>
              </div>
            </div>

            {/* 5. Fullscreen Mode */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400">
                  {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Fullscreen Display</h3>
                  <p className="text-[11px] text-slate-400">{isFullscreen ? "Fullscreen ON" : "Standard mode"}</p>
                </div>
              </div>
              <button
                onClick={handleToggleFullscreen}
                className="px-3.5 py-1.5 rounded-full bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white shadow-md shadow-cyan-600/20 transition-all cursor-pointer"
              >
                {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              </button>
            </div>

            {/* 6. GPS Location */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">GPS Coordinates</h3>
                    <p className="text-[11px] text-slate-400">
                      {location ? `${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)}` : "Not checked"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleFetchLocation}
                  disabled={loadingLocation}
                  className="px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white transition-all disabled:opacity-50 cursor-pointer"
                >
                  {loadingLocation ? "Locating..." : "Get Location"}
                </button>
              </div>
            </div>

            {/* 7. Camera Live Preview Card */}
            <div className="sm:col-span-2 p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-violet-500/20 text-violet-400">
                    <Camera size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">Device Camera Feed</h3>
                    <p className="text-[11px] text-slate-400">Live preview & camera hardware test</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {cameraActive && (
                    <button
                      onClick={switchCameraFacing}
                      className="px-3 py-1.5 rounded-full bg-slate-700 hover:bg-slate-600 text-xs text-slate-200 font-medium cursor-pointer"
                    >
                      Switch Camera ({cameraFacing === "user" ? "Front" : "Back"})
                    </button>
                  )}
                  <button
                    onClick={handleToggleCamera}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      cameraActive ? "bg-red-600 hover:bg-red-500 text-white" : "bg-violet-600 hover:bg-violet-500 text-white"
                    }`}
                  >
                    {cameraActive ? "Close Camera" : "Open Camera"}
                  </button>
                </div>
              </div>

              {cameraActive && cameraStream && (
                <div className="relative w-full h-48 bg-black rounded-xl overflow-hidden border border-slate-700 mt-2 flex items-center justify-center">
                  <video
                    ref={(node) => {
                      if (node && cameraStream) {
                        node.srcObject = cameraStream;
                        node.play().catch(() => {});
                      }
                    }}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-red-600/80 backdrop-blur-md text-[10px] font-bold text-white flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    LIVE CAMERA FEED
                  </div>
                </div>
              )}
            </div>

            {/* 8. Quick Device Countdown Alarm Timer */}
            <div className="sm:col-span-2 p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                  <Clock size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Device Timer & Alarm</h3>
                  <p className="text-[11px] text-slate-400">
                    {timerSeconds !== null ? `Timer running: ${timerSeconds}s remaining` : "Set a quick voice timer"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={timerInput}
                  onChange={(e) => setTimerInput(e.target.value)}
                  className="w-16 px-2 py-1 bg-slate-900 border border-slate-700 rounded-xl text-center text-xs text-white font-mono"
                  placeholder="sec"
                />
                <button
                  onClick={() => {
                    const secs = parseInt(timerInput, 10);
                    if (!isNaN(secs) && secs > 0) {
                      setTimerSeconds(secs);
                      showStatus(`Timer set for ${secs} seconds`);
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-amber-600 hover:bg-amber-500 text-xs font-bold text-slate-950 shadow-md transition-all cursor-pointer"
                >
                  Start Timer
                </button>
              </div>
            </div>

          </div>

          {/* Device System Specs */}
          <div className="mt-6 pt-4 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px]">
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
              <span className="text-slate-500 block text-[10px]">PLATFORM</span>
              <span className="font-mono text-slate-300 font-semibold">{deviceInfo.platform}</span>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
              <span className="text-slate-500 block text-[10px]">NETWORK</span>
              <span className="font-mono text-emerald-400 font-semibold">{deviceInfo.connectionType.toUpperCase()}</span>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
              <span className="text-slate-500 block text-[10px]">RESOLUTION</span>
              <span className="font-mono text-slate-300 font-semibold">{deviceInfo.screenWidth} x {deviceInfo.screenHeight}</span>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
              <span className="text-slate-500 block text-[10px]">DEVICE TYPE</span>
              <span className="font-mono text-blue-400 font-semibold">{deviceInfo.isMobile ? "Handheld Device" : "Desktop System"}</span>
            </div>
          </div>

          {/* Voice Hints Box */}
          <div className="mt-4 p-3 bg-blue-950/30 border border-blue-900/40 rounded-2xl text-[11px] text-blue-200/90 flex items-start gap-2">
            <Sparkles size={16} className="text-blue-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-white block mb-0.5">Voice Commands with Siya:</span>
              <span>Speak directly: </span>
              <span className="font-mono text-blue-300">"Siya, torch on karo"</span>,{" "}
              <span className="font-mono text-blue-300">"Torch band karo"</span>,{" "}
              <span className="font-mono text-blue-300">"Battery kitni hai?"</span>,{" "}
              <span className="font-mono text-blue-300">"Change visualizer to neon"</span>, or{" "}
              <span className="font-mono text-blue-300">"Switch animation to vortex"</span>.
            </div>
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
}
