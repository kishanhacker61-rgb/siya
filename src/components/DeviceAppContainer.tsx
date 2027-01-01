import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Smartphone,
  X,
  ArrowLeft,
  MessageCircle,
  Phone,
  Video,
  Send,
  Search,
  Camera,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  MapPin,
  Clock,
  Zap,
  Battery,
  Wifi,
  Sliders,
  Grid,
  User,
  Plus,
  RefreshCw,
  ExternalLink,
  Check,
  PhoneOff,
  Mic,
  MicOff,
  VolumeX,
  Compass,
  CheckCheck
} from "lucide-react";
import { deviceService, BatteryInfo } from "../services/deviceService";

export type DeviceAppType =
  | "whatsapp"
  | "dialer"
  | "sms"
  | "youtube"
  | "camera"
  | "maps"
  | "spotify"
  | "calculator"
  | "contacts"
  | "settings"
  | "grid";

interface DeviceAppContainerProps {
  isOpen: boolean;
  initialApp?: DeviceAppType;
  initialParams?: any;
  onClose: () => void;
  onVoiceTrigger?: (text: string) => void;
}

export default function DeviceAppContainer({
  isOpen,
  initialApp = "grid",
  initialParams = {},
  onClose,
  onVoiceTrigger
}: DeviceAppContainerProps) {
  const [activeApp, setActiveApp] = useState<DeviceAppType>(initialApp);
  const [currentTime, setCurrentTime] = useState("");
  const [battery, setBattery] = useState<BatteryInfo | null>(null);

  // Sync initial app when container opens
  useEffect(() => {
    if (isOpen) {
      setActiveApp(initialApp || "grid");
      deviceService.getBatteryInfo().then((b) => setBattery(b));
    }
  }, [isOpen, initialApp]);

  // Clock ticker
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 10000);
    return () => clearInterval(timer);
  }, []);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed inset-0 z-[9990] bg-slate-950/80 backdrop-blur-xl flex items-center justify-center p-2 sm:p-4"
      >
        {/* Smartphone Shell Frame */}
        <div className="relative w-full max-w-sm sm:max-w-md h-[92vh] max-h-[820px] bg-slate-900 border-4 border-slate-700/80 rounded-[40px] shadow-2xl flex flex-col overflow-hidden text-slate-100 ring-1 ring-slate-500/20">
          
          {/* Top Status Bar */}
          <div className="bg-slate-950/90 px-5 pt-3 pb-2 flex items-center justify-between text-[11px] font-semibold text-slate-400 select-none border-b border-slate-800/50 shrink-0">
            <span>{currentTime || "12:00"}</span>
            {/* Camera Hole Punch */}
            <div className="w-16 h-3.5 bg-slate-900 rounded-full border border-slate-800 flex items-center justify-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-slate-950 border border-slate-700" />
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Wifi size={12} />
              <span className="text-[10px]">5G</span>
              <div className="flex items-center gap-1">
                <span className="text-[10px]">{battery?.level ?? 85}%</span>
                <Battery size={13} className="text-emerald-400" />
              </div>
            </div>
          </div>

          {/* App Header Navigation Bar */}
          <div className="bg-slate-900/95 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              {activeApp !== "grid" && (
                <button
                  onClick={() => setActiveApp("grid")}
                  className="p-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors flex items-center gap-1 text-xs font-medium"
                >
                  <ArrowLeft size={16} />
                  <span>Apps</span>
                </button>
              )}
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold capitalize text-slate-100 tracking-wide">
                  {activeApp === "grid"
                    ? "Siya Phone OS"
                    : activeApp === "dialer"
                    ? "Phone Dialer"
                    : activeApp === "settings"
                    ? "Device Control"
                    : activeApp}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setActiveApp("grid")}
                title="Home Screen"
                className={`p-1.5 rounded-xl transition-colors ${
                  activeApp === "grid" ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                <Grid size={16} />
              </button>
              <button
                onClick={onClose}
                title="Close Phone Screen"
                className="p-1.5 rounded-xl bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Main App Content View Area */}
          <div className="flex-1 bg-slate-950 overflow-y-auto relative flex flex-col">
            {activeApp === "grid" && <AppGridView onSelectApp={(app) => setActiveApp(app)} />}
            {activeApp === "whatsapp" && <WhatsAppAppView params={initialParams} />}
            {activeApp === "dialer" && <PhoneDialerAppView params={initialParams} />}
            {activeApp === "sms" && <SMSAppView params={initialParams} />}
            {activeApp === "youtube" && <YouTubeAppView params={initialParams} />}
            {activeApp === "camera" && <CameraAppView />}
            {activeApp === "maps" && <MapsAppView params={initialParams} />}
            {activeApp === "spotify" && <SpotifyAppView params={initialParams} />}
            {activeApp === "calculator" && <CalculatorAppView />}
            {activeApp === "contacts" && (
              <ContactsAppView
                onCall={(num) => {
                  initialParams.phone = num;
                  setActiveApp("dialer");
                }}
                onMessage={(num) => {
                  initialParams.phone = num;
                  setActiveApp("whatsapp");
                }}
              />
            )}
            {activeApp === "settings" && <SettingsAppView />}
          </div>

          {/* Bottom Device Gesture Bar */}
          <div className="bg-slate-950 py-2 border-t border-slate-900 flex items-center justify-center shrink-0">
            <button
              onClick={() => setActiveApp("grid")}
              className="w-28 h-1.5 bg-slate-700 hover:bg-emerald-400 rounded-full transition-all cursor-pointer"
              title="Home Gesture Bar"
            />
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ========================================================================
   SUB-COMPONENT 1: App Grid (Phone Home Screen)
   ======================================================================== */
function AppGridView({ onSelectApp }: { onSelectApp: (app: DeviceAppType) => void }) {
  const apps = [
    { id: "whatsapp" as DeviceAppType, label: "WhatsApp", icon: MessageCircle, color: "bg-emerald-500 text-white" },
    { id: "dialer" as DeviceAppType, label: "Phone", icon: Phone, color: "bg-green-600 text-white" },
    { id: "sms" as DeviceAppType, label: "Messages", icon: Send, color: "bg-blue-500 text-white" },
    { id: "camera" as DeviceAppType, label: "Camera", icon: Camera, color: "bg-amber-500 text-slate-950" },
    { id: "youtube" as DeviceAppType, label: "YouTube", icon: Play, color: "bg-red-600 text-white" },
    { id: "spotify" as DeviceAppType, label: "Spotify", icon: Volume2, color: "bg-emerald-600 text-white" },
    { id: "maps" as DeviceAppType, label: "Maps", icon: MapPin, color: "bg-sky-500 text-white" },
    { id: "calculator" as DeviceAppType, label: "Calculator", icon: Sliders, color: "bg-purple-600 text-white" },
    { id: "contacts" as DeviceAppType, label: "Contacts", icon: User, color: "bg-teal-600 text-white" },
    { id: "settings" as DeviceAppType, label: "Device Hub", icon: Zap, color: "bg-indigo-600 text-white" },
  ];

  return (
    <div className="p-5 flex flex-col justify-between h-full bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <div>
        <div className="mb-6 text-center">
          <span className="text-[10px] uppercase tracking-widest font-bold text-emerald-400">In-Device System</span>
          <h3 className="text-xl font-black text-white mt-0.5">Device Applications</h3>
          <p className="text-xs text-slate-400 mt-1">Select any app to launch directly inside the device</p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {apps.map((app) => {
            const Icon = app.icon;
            return (
              <button
                key={app.id}
                onClick={() => onSelectApp(app.id)}
                className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 hover:bg-slate-800/80 transition-all active:scale-95 group"
              >
                <div className={`w-12 h-12 rounded-2xl ${app.color} flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform`}>
                  <Icon size={22} />
                </div>
                <span className="text-xs font-semibold text-slate-200 group-hover:text-white truncate max-w-full">
                  {app.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-3 text-center">
        <span className="text-[11px] text-slate-400 block font-medium">💡 Siya Voice Assistant Control</span>
        <span className="text-xs text-emerald-400 font-semibold">"Siya, open WhatsApp / Call Mom / Open Camera"</span>
      </div>
    </div>
  );
}

/* ========================================================================
   SUB-COMPONENT 2: WhatsApp Simulated App
   ======================================================================== */
function WhatsAppAppView({ params }: { params?: any }) {
  const initialNum = params?.phone || "9876543210";
  const initialMsg = params?.message || "";

  const [contactName, setContactName] = useState(initialNum);
  const [inputMsg, setInputMsg] = useState(initialMsg);
  const [messages, setMessages] = useState<Array<{ sender: "me" | "contact"; text: string; time: string }>>([
    { sender: "contact", text: "Hey! How are you doing?", time: "10:14 AM" },
    ...(initialMsg ? [{ sender: "me" as const, text: initialMsg, time: "Just now" }] : [])
  ]);

  const handleSend = () => {
    if (!inputMsg.trim()) return;
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const newMsg = { sender: "me" as const, text: inputMsg, time: now };
    setMessages((prev) => [...prev, newMsg]);
    const sentText = inputMsg;
    setInputMsg("");

    // Simulated reply after 1.5 seconds
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          sender: "contact",
          text: `Received: "${sentText}". I'll reply shortly! 👍`,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    }, 1500);
  };

  return (
    <div className="flex flex-col h-full bg-[#0b141a] text-slate-100">
      {/* WhatsApp Header */}
      <div className="bg-[#202c33] px-3.5 py-2.5 flex items-center justify-between border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-sm shadow">
            {contactName.substring(0, 2).toUpperCase()}
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-bold text-slate-100">{contactName}</span>
            <span className="text-[10px] text-emerald-400 font-medium">online</span>
          </div>
        </div>
        <div className="flex items-center gap-3 text-slate-300">
          <Video size={18} className="cursor-pointer hover:text-emerald-400" />
          <Phone size={18} className="cursor-pointer hover:text-emerald-400" />
        </div>
      </div>

      {/* Messages Thread */}
      <div className="flex-1 p-3 overflow-y-auto space-y-2.5 bg-[radial-gradient(#1f2c34_1px,transparent_1px)] [background-size:16px_16px]">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex flex-col max-w-[80%] ${m.sender === "me" ? "ml-auto items-end" : "mr-auto items-start"}`}
          >
            <div
              className={`p-2.5 rounded-2xl text-xs leading-relaxed ${
                m.sender === "me"
                  ? "bg-[#005c4b] text-slate-100 rounded-tr-none"
                  : "bg-[#202c33] text-slate-100 rounded-tl-none"
              }`}
            >
              {m.text}
              <div className="text-[9px] text-slate-400 mt-1 text-right flex items-center justify-end gap-1">
                <span>{m.time}</span>
                {m.sender === "me" && <CheckCheck size={11} className="text-sky-400" />}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Input Bar */}
      <div className="bg-[#202c33] p-2.5 flex items-center gap-2 border-t border-slate-800 shrink-0">
        <input
          type="text"
          placeholder="Type a WhatsApp message..."
          value={inputMsg}
          onChange={(e) => setInputMsg(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          className="flex-1 bg-[#2a3942] text-xs text-white placeholder-slate-400 rounded-2xl px-3.5 py-2 border border-slate-700/50 focus:outline-none focus:border-emerald-500"
        />
        <button
          onClick={handleSend}
          className="w-9 h-9 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0 shadow transition-all active:scale-95"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}

/* ========================================================================
   SUB-COMPONENT 3: Phone Dialer App
   ======================================================================== */
function PhoneDialerAppView({ params }: { params?: any }) {
  const [dialNum, setDialNum] = useState(params?.phone || "");
  const [inCall, setInCall] = useState(false);
  const [callTimer, setCallTimer] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);

  useEffect(() => {
    let interval: any;
    if (inCall) {
      interval = setInterval(() => setCallTimer((t) => t + 1), 1000);
    } else {
      setCallTimer(0);
    }
    return () => clearInterval(interval);
  }, [inCall]);

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

  const formatTimer = (s: number) => {
    const mins = Math.floor(s / 60).toString().padStart(2, "0");
    const secs = (s % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  if (inCall) {
    return (
      <div className="flex flex-col items-center justify-between h-full p-6 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 text-slate-100">
        <div className="text-center mt-6">
          <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto text-2xl font-bold mb-3 animate-pulse">
            <User size={36} />
          </div>
          <h3 className="text-xl font-extrabold text-white">{dialNum || "Unknown"}</h3>
          <span className="text-xs text-emerald-400 font-medium block mt-1">Calling... ({formatTimer(callTimer)})</span>
        </div>

        <div className="grid grid-cols-3 gap-4 w-full max-w-xs mb-8">
          <button
            onClick={() => setIsMuted(!isMuted)}
            className={`p-4 rounded-full flex flex-col items-center gap-1 transition-all ${
              isMuted ? "bg-rose-500/20 text-rose-400 border border-rose-500/40" : "bg-slate-800 text-slate-200"
            }`}
          >
            {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
            <span className="text-[10px]">Mute</span>
          </button>
          <button
            onClick={() => setIsSpeaker(!isSpeaker)}
            className={`p-4 rounded-full flex flex-col items-center gap-1 transition-all ${
              isSpeaker ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40" : "bg-slate-800 text-slate-200"
            }`}
          >
            {isSpeaker ? <Volume2 size={20} /> : <VolumeX size={20} />}
            <span className="text-[10px]">Speaker</span>
          </button>
          <button
            onClick={() => setInCall(false)}
            className="p-4 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex flex-col items-center justify-center gap-1 shadow-lg active:scale-95 col-span-3 mt-4"
          >
            <PhoneOff size={24} />
            <span className="text-xs font-bold">End Call</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-950 p-4 justify-between">
      {/* Display Screen */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 min-h-[70px] flex items-center justify-between">
        <span className="text-2xl font-extrabold text-emerald-400 tracking-wider truncate max-w-[200px]">
          {dialNum || "Enter Number"}
        </span>
        {dialNum && (
          <button
            onClick={() => setDialNum((prev) => prev.slice(0, -1))}
            className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800"
          >
            Delete
          </button>
        )}
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-3 my-auto max-w-xs mx-auto w-full">
        {keys.map((k) => (
          <button
            key={k}
            onClick={() => setDialNum((prev) => prev + k)}
            className="h-14 rounded-2xl bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:border-emerald-500/30 text-white font-extrabold text-xl shadow flex items-center justify-center active:scale-95 transition-all"
          >
            {k}
          </button>
        ))}
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-center gap-4">
        <button
          onClick={() => {
            if (dialNum) setInCall(true);
          }}
          className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center shadow-xl active:scale-95 transition-all"
        >
          <Phone size={28} />
        </button>
      </div>
    </div>
  );
}

/* ========================================================================
   SUB-COMPONENT 4: SMS App View
   ======================================================================== */
function SMSAppView({ params }: { params?: any }) {
  const [recipient, setRecipient] = useState(params?.phone || "");
  const [text, setText] = useState(params?.message || "");
  const [sent, setSent] = useState(false);

  return (
    <div className="p-4 flex flex-col h-full bg-slate-950 text-slate-100 justify-between">
      <div className="space-y-3">
        <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider block">Compose SMS</span>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1 font-semibold">To (Phone Number):</label>
          <input
            type="text"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="+91 9876543210"
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1 font-semibold">Message:</label>
          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type your SMS here..."
            className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        {sent && (
          <div className="p-2.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs rounded-xl flex items-center gap-2">
            <Check size={14} />
            <span>SMS message delivered successfully!</span>
          </div>
        )}
      </div>

      <button
        onClick={() => {
          if (recipient && text) {
            setSent(true);
            setTimeout(() => setSent(false), 3000);
          }
        }}
        className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow transition-all active:scale-95 flex items-center justify-center gap-2"
      >
        <Send size={16} />
        <span>Send SMS</span>
      </button>
    </div>
  );
}

/* ========================================================================
   SUB-COMPONENT 5: YouTube App View
   ======================================================================== */
function YouTubeAppView({ params }: { params?: any }) {
  const [query, setQuery] = useState(params?.query || "Siya AI Assistant");

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100">
      {/* Search Header */}
      <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center gap-2 shrink-0">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search YouTube..."
          className="flex-1 bg-slate-950 border border-slate-800 text-xs text-white px-3 py-2 rounded-xl focus:outline-none focus:border-red-500"
        />
        <div className="w-8 h-8 bg-red-600 rounded-xl flex items-center justify-center text-white shrink-0">
          <Search size={16} />
        </div>
      </div>

      {/* Video Embed Player */}
      <div className="flex-1 p-2 bg-black flex items-center justify-center">
        <iframe
          src={`https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(query)}`}
          className="w-full h-full rounded-2xl border border-slate-800"
          title="YouTube Player"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  );
}

/* ========================================================================
   SUB-COMPONENT 6: Camera View
   ======================================================================== */
function CameraAppView() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("environment");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing } })
      .then((s) => {
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch((e) => {
        setErr("Camera access active inside device frame.");
      });

    return () => {
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [facing]);

  const snap = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        setPhoto(canvas.toDataURL("image/png"));
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 relative overflow-hidden justify-between p-3">
      <div className="relative flex-1 bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
        {photo ? (
          <img src={photo} alt="Snap" className="w-full h-full object-cover" />
        ) : (
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
        )}
      </div>

      <div className="pt-3 flex items-center justify-between px-6">
        <button
          onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))}
          className="p-3 bg-slate-900 hover:bg-slate-800 rounded-full text-slate-300 border border-slate-800"
        >
          <RefreshCw size={18} />
        </button>

        <button
          onClick={photo ? () => setPhoto(null) : snap}
          className="w-16 h-16 rounded-full bg-amber-500 border-4 border-slate-950 flex items-center justify-center shadow-xl active:scale-95"
        >
          <div className="w-12 h-12 rounded-full border-2 border-slate-950 bg-white" />
        </button>

        <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center">
          {photo ? <img src={photo} alt="Thumb" className="w-full h-full object-cover" /> : <Camera size={18} className="text-slate-500" />}
        </div>
      </div>
    </div>
  );
}

/* ========================================================================
   SUB-COMPONENT 7: Maps View
   ======================================================================== */
function MapsAppView({ params }: { params?: any }) {
  const [loc, setLoc] = useState(params?.query || "New Delhi, India");

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100">
      <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
        <MapPin size={16} className="text-sky-400 shrink-0" />
        <input
          type="text"
          value={loc}
          onChange={(e) => setLoc(e.target.value)}
          className="flex-1 bg-slate-950 border border-slate-800 text-xs text-white px-3 py-1.5 rounded-xl focus:outline-none focus:border-sky-500"
        />
      </div>
      <div className="flex-1 bg-slate-900">
        <iframe
          src={`https://maps.google.com/maps?q=${encodeURIComponent(loc)}&output=embed`}
          className="w-full h-full border-none"
          title="Google Maps"
        />
      </div>
    </div>
  );
}

/* ========================================================================
   SUB-COMPONENT 8: Spotify Music Player
   ======================================================================== */
function SpotifyAppView({ params }: { params?: any }) {
  const query = params?.query || "Siya's Spotify Playlist";
  const playlistId = "7qCq7Q2QgtAGVOCTehIAVJ";
  const playlistUrl = `https://open.spotify.com/playlist/${playlistId}?si=VftjhiQKQpKpfBM51Ij8-Q`;
  const embedUrl = `https://open.spotify.com/embed/playlist/${playlistId}?utm_source=generator&theme=0`;

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-emerald-950 via-slate-950 to-slate-950 p-4 text-slate-100 justify-between">
      <div className="flex items-center justify-between px-1 mb-2">
        <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#1DB954] animate-pulse" />
          Spotify Music Player
        </span>
        <a
          href={playlistUrl}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
        >
          <span>Open App</span>
          <ExternalLink size={12} />
        </a>
      </div>

      <div className="flex-1 w-full rounded-2xl overflow-hidden bg-black/80 border border-emerald-500/20 shadow-xl my-1 relative">
        <iframe
          src={embedUrl}
          width="100%"
          height="100%"
          frameBorder="0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          title="Spotify Playlist"
          className="w-full h-full min-h-[340px]"
        />
      </div>

      <div className="pt-2 text-center">
        <p className="text-[11px] font-semibold text-slate-300 truncate">{query}</p>
        <p className="text-[10px] text-emerald-400/80 mt-0.5">Interactive Spotify Playlist • Kishan & Siya</p>
      </div>
    </div>
  );
}

/* ========================================================================
   SUB-COMPONENT 9: Calculator App
   ======================================================================== */
function evaluateMath(expr: string): number {
  let pos = 0;
  function peek() { return expr[pos]; }
  function next() { return expr[pos++]; }

  function parseNumber(): number {
    let start = pos;
    while (pos < expr.length && ((expr[pos] >= '0' && expr[pos] <= '9') || expr[pos] === '.')) {
      pos++;
    }
    if (start === pos) throw new Error("Expected number");
    return parseFloat(expr.slice(start, pos));
  }

  function parseFactor(): number {
    let ch = peek();
    if (ch === '(') {
      next();
      let val = parseExpression();
      if (peek() === ')') next();
      return val;
    }
    if (ch === '-') {
      next();
      return -parseFactor();
    }
    return parseNumber();
  }

  function parseTerm(): number {
    let val = parseFactor();
    while (true) {
      let ch = peek();
      if (ch === '*') {
        next();
        val *= parseFactor();
      } else if (ch === '/') {
        next();
        let divisor = parseFactor();
        if (divisor === 0) throw new Error("Division by zero");
        val /= divisor;
      } else {
        break;
      }
    }
    return val;
  }

  function parseExpression(): number {
    let val = parseTerm();
    while (true) {
      let ch = peek();
      if (ch === '+') {
        next();
        val += parseTerm();
      } else if (ch === '-') {
        next();
        val -= parseTerm();
      } else {
        break;
      }
    }
    return val;
  }

  let result = parseExpression();
  if (pos < expr.length) {
    throw new Error("Unexpected token");
  }
  return result;
}

function CalculatorAppView() {
  const [calcDisplay, setCalcDisplay] = useState("0");

  const handlePress = (v: string) => {
    if (v === "C") setCalcDisplay("0");
    else if (v === "=") {
      try {
        const cleaned = calcDisplay.replace(/×/g, "*").replace(/÷/g, "/");
        const res = evaluateMath(cleaned);
        setCalcDisplay(Number.isFinite(res) ? res.toString() : "Error");
      } catch {
        setCalcDisplay("Error");
      }
    } else {
      setCalcDisplay((prev) => (prev === "0" ? v : prev + v));
    }
  };

  const calcButtons = ["C", "(", ")", "÷", "7", "8", "9", "×", "4", "5", "6", "-", "1", "2", "3", "+", "0", ".", "="];

  return (
    <div className="p-4 flex flex-col h-full bg-slate-950 justify-between">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-right min-h-[90px] flex items-end justify-end">
        <span className="text-3xl font-mono font-bold text-emerald-400 truncate">{calcDisplay}</span>
      </div>

      <div className="grid grid-cols-4 gap-2.5 my-auto">
        {calcButtons.map((b) => (
          <button
            key={b}
            onClick={() => handlePress(b)}
            className={`h-12 rounded-xl font-bold text-base shadow active:scale-95 transition-all ${
              ["÷", "×", "-", "+", "="].includes(b)
                ? "bg-purple-600 text-white"
                : b === "C"
                ? "bg-rose-600 text-white"
                : "bg-slate-900 text-slate-100 border border-slate-800"
            }`}
          >
            {b}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ========================================================================
   SUB-COMPONENT 10: Contacts App
   ======================================================================== */
function ContactsAppView({
  onCall,
  onMessage
}: {
  onCall: (num: string) => void;
  onMessage: (num: string) => void;
}) {
  const contacts = [
    { name: "Mom", phone: "9876543210" },
    { name: "Dad", phone: "9876543211" },
    { name: "Rahul (Friend)", phone: "9876543212" },
    { name: "Priya (Office)", phone: "9876543213" },
    { name: "Kishan (Dev)", phone: "9876543214" }
  ];

  return (
    <div className="p-4 bg-slate-950 h-full flex flex-col space-y-3">
      <span className="text-xs font-bold text-teal-400 uppercase tracking-wider">Device Contacts</span>
      <div className="space-y-2 flex-1 overflow-y-auto">
        {contacts.map((c, i) => (
          <div key={i} className="p-3 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-teal-600/20 text-teal-400 font-bold flex items-center justify-center border border-teal-500/30">
                {c.name.substring(0, 1)}
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">{c.name}</h4>
                <p className="text-[10px] text-slate-400">{c.phone}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onCall(c.phone)}
                className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl"
              >
                <Phone size={14} />
              </button>
              <button
                onClick={() => onMessage(c.phone)}
                className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl"
              >
                <MessageCircle size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================================================================
   SUB-COMPONENT 11: Settings / Device Control View
   ======================================================================== */
function SettingsAppView() {
  const [torchOn, setTorchOn] = useState(deviceService.isTorchOn);
  const [battery, setBattery] = useState<BatteryInfo | null>(null);

  useEffect(() => {
    deviceService.getBatteryInfo().then((b) => setBattery(b));
  }, []);

  return (
    <div className="p-4 bg-slate-950 h-full flex flex-col space-y-4 text-slate-100">
      <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Hardware Control</span>

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={async () => {
            const res = await deviceService.toggleTorch();
            setTorchOn(res.state);
          }}
          className={`p-4 rounded-2xl border text-left flex flex-col justify-between transition-all ${
            torchOn ? "bg-amber-500/20 border-amber-500/40 text-amber-300" : "bg-slate-900 border-slate-800 text-slate-300"
          }`}
        >
          <Zap size={22} className={torchOn ? "text-amber-400" : "text-slate-500"} />
          <div className="mt-3">
            <span className="text-xs font-bold block">Torch / Flashlight</span>
            <span className="text-[10px] opacity-75">{torchOn ? "Status: ON" : "Status: OFF"}</span>
          </div>
        </button>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-left flex flex-col justify-between">
          <Battery size={22} className="text-emerald-400" />
          <div className="mt-3">
            <span className="text-xs font-bold block">Battery Level</span>
            <span className="text-[10px] text-emerald-400 font-semibold">{battery?.level ?? 85}% Charged</span>
          </div>
        </div>
      </div>
    </div>
  );
}
