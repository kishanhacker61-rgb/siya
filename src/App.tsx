import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Mic,
  MicOff,
  Loader2,
  Volume2,
  VolumeX,
  Trash2,
  ExternalLink,
  Camera,
  X,
  RefreshCw,
  LogIn,
  LogOut,
  Sliders,
  Palette,
  Sun,
  Moon,
  Clock,
  Laptop,
  ChevronRight,
} from "lucide-react";
import { getAnyaResponse, getAnyaAudio, resetAnyaSession } from "./services/geminiService";
import { processCommand } from "./services/commandService";
import { LiveSessionManager } from "./services/liveService";
import { deviceService } from "./services/deviceService";
import { themeScheduler, ThemeMode, ThemeStateInfo } from "./services/themeService";
import DeviceControlHub from "./components/DeviceControlHub";
import DeviceAppContainer, { DeviceAppType } from "./components/DeviceAppContainer";
import Visualizer, { VisualizerStyle } from "./components/Visualizer";
import PermissionModal from "./components/PermissionModal";
import ErrorModal from "./components/ErrorModal";
import ThemeSchedulerModal from "./components/ThemeSchedulerModal";
import AuthView, { SiyaRibbonLogo } from "./components/AuthView";
import ChatDrawer from "./components/ChatDrawer";
import {
  AssistantLanguageId,
  AssistantVoiceId,
  LANGUAGE_STORAGE_KEY,
  VOICE_STORAGE_KEY,
  getLanguageOption,
} from "./config/assistantConfig";
import { playPCM, stopPCM } from "./utils/audioUtils";
import { auth, googleProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signInAnonymously, signOut, onAuthStateChanged, User, db, handleFirestoreError, OperationType } from "./services/firebaseService";
import { collection, addDoc, doc, setDoc, getDoc } from "firebase/firestore";
import { motion, AnimatePresence } from "motion/react";

type AppState = "idle" | "listening" | "processing" | "speaking";

interface ChatMessage {
  id: string;
  sender: "user" | "anya";
  text: string;
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function App() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("anya_chat_history");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.length > 0) return parsed;
      } catch (e) {
        console.error("Failed to parse chat history", e);
      }
    }
    const hour = new Date().getHours();
    const timeGreeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    return [{
      id: "welcome-1",
      sender: "anya",
      text: `${timeGreeting}! I am Siya, your AI conversation companion. How can I help you today?`
    }];
  });
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isGuestMode, setIsGuestMode] = useState<boolean>(() => {
    return localStorage.getItem("siya_guest_session") === "true";
  });
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    // Safely check redirect result without causing unhandled promise assertion errors
    const checkRedirect = async () => {
      try {
        await getRedirectResult(auth);
      } catch (err: any) {
        // Suppress benign internal promise pending errors or no-redirect errors
        console.debug("Redirect result check complete or skipped:", err?.message || err);
      }
    };
    checkRedirect();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (isMounted) {
        if (user) {
          setCurrentUser(user);
          setShowAuthModal(false);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const handleGuestLogin = async () => {
    try {
      await signInAnonymously(auth);
    } catch (anonErr: any) {
      console.debug("Anonymous auth disabled or restricted in Firebase Console, using local guest session:", anonErr?.message || anonErr);
      const guestUser: any = {
        uid: "guest_" + Math.random().toString(36).substring(2, 9),
        displayName: "Guest User",
        email: "guest@example.com",
        isAnonymous: true,
      };
      setCurrentUser(guestUser);
    }
  };

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e: any) {
      console.debug("Popup sign-in was blocked or cancelled:", e?.code || e?.message || e);
      if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: any) {
          console.debug("Redirect sign-in failed:", redirectErr?.message || redirectErr);
        }
      }
      // Fallback to guest sign-in
      await handleGuestLogin();
    }
  };

  const handleLogout = async () => {
    try {
      if (auth.currentUser) {
        await signOut(auth);
      }
    } catch (e: any) {
      console.error("Logout failed", e);
    } finally {
      setCurrentUser(null);
      setIsGuestMode(false);
      localStorage.removeItem("siya_guest_session");
      setShowAuthModal(true);
    }
  };

  const saveMessageToFirestore = async (sender: "user" | "anya", text: string, msgId: string) => {
    if (!currentUser || !auth.currentUser) return;
    try {
      await addDoc(collection(db, "chats"), {
        id: msgId,
        userId: currentUser.uid,
        text,
        sender: sender === "anya" ? "assistant" : "user",
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.warn("Firestore message save skipped or failed:", error);
    }
  };

  const syncChatHistoryToFirestore = useCallback(async (currentMessages: ChatMessage[]) => {
    if (!currentUser || currentUser.isAnonymous || !currentUser.uid) return;
    const userDocRef = doc(db, "users", currentUser.uid);
    try {
      await setDoc(userDocRef, {
        uid: currentUser.uid,
        email: currentUser.email || "",
        displayName: currentUser.displayName || "",
        chatHistory: currentMessages,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (error) {
      console.debug("Firestore chat history sync skipped or offline:", error);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || currentUser.isAnonymous) return;

    // Fetch remote chat history on mount/login for cross-device persistence
    const fetchRemoteHistory = async () => {
      try {
        const userDocRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userDocRef);
        if (userSnap.exists()) {
          const data = userSnap.data();
          if (data.chatHistory && Array.isArray(data.chatHistory) && data.chatHistory.length > 0) {
            if (messages.length === 0) {
              setMessages(data.chatHistory);
            }
          }
        }
      } catch (error) {
        console.debug("Could not fetch remote chat history:", error);
      }
    };
    fetchRemoteHistory();

    // Periodic sync interval (every 30 seconds) to sync chat history to Firestore profile
    const intervalId = setInterval(() => {
      if (messagesRef.current.length > 0) {
        syncChatHistoryToFirestore(messagesRef.current);
      }
    }, 30000);

    return () => clearInterval(intervalId);
  }, [currentUser, syncChatHistoryToFirestore]);

  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
    localStorage.setItem("anya_chat_history", JSON.stringify(messages));
  }, [messages]);

  const [isMuted, setIsMuted] = useState(false);

  const [selectedLanguage, setSelectedLanguage] = useState<AssistantLanguageId>(() => {
    try {
      return (localStorage.getItem(LANGUAGE_STORAGE_KEY) as AssistantLanguageId) || "auto";
    } catch {
      return "auto";
    }
  });

  const [selectedVoice, setSelectedVoice] = useState<AssistantVoiceId>(() => {
    try {
      return (localStorage.getItem(VOICE_STORAGE_KEY) as AssistantVoiceId) || "Kore";
    } catch {
      return "Kore";
    }
  });

  const [showChatDrawer, setShowChatDrawer] = useState(false);
  const [liveCaption, setLiveCaption] = useState<string>("");
  const captionRafRef = useRef<number | null>(null);

  const stopCaptionReveal = useCallback(() => {
    if (captionRafRef.current !== null) {
      cancelAnimationFrame(captionRafRef.current);
      captionRafRef.current = null;
    }
  }, []);

  const revealCaption = useCallback((fullText: string, durationSeconds: number) => {
    stopCaptionReveal();
    const tokens = fullText.match(/\S+\s*/g) || [];
    if (tokens.length === 0) {
      setLiveCaption(fullText);
      return;
    }
    const totalMs = Math.max(400, durationSeconds * 1000 * 0.94);
    const startTime = performance.now();
    setLiveCaption(tokens[0]);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / totalMs);
      const count = Math.max(1, Math.ceil(progress * tokens.length));
      setLiveCaption(tokens.slice(0, count).join(""));
      if (progress < 1) {
        captionRafRef.current = requestAnimationFrame(step);
      } else {
        setLiveCaption(fullText);
        captionRafRef.current = null;
      }
    };

    captionRafRef.current = requestAnimationFrame(step);
  }, [stopCaptionReveal]);

  useEffect(() => {
    return () => stopCaptionReveal();
  }, [stopCaptionReveal]);

  useEffect(() => {
    if (liveSessionRef.current) {
      liveSessionRef.current.isMuted = isMuted;
    }
    if (isMuted) {
      stopPCM();
      stopCaptionReveal();
    }
  }, [isMuted, stopCaptionReveal]);

  const handleSelectLanguage = useCallback((lang: AssistantLanguageId) => {
    setSelectedLanguage(lang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // ignore storage failure
    }
    if (liveSessionRef.current) {
      liveSessionRef.current.setLanguage(lang);
    }
  }, []);

  const handleSelectVoice = useCallback((voice: AssistantVoiceId) => {
    setSelectedVoice(voice);
    try {
      localStorage.setItem(VOICE_STORAGE_KEY, voice);
    } catch {
      // ignore storage failure
    }
    if (liveSessionRef.current) {
      liveSessionRef.current.setVoice(voice);
    }
  }, []);

  const handleSpeakMessage = useCallback(async (text: string) => {
    if (!text.trim() || isMuted) return;
    setAppState("speaking");
    const audioBase64 = await getAnyaAudio(text, selectedVoice);
    if (audioBase64) {
      await playPCM(audioBase64, (duration) => {
        revealCaption(text, duration);
      });
      stopCaptionReveal();
      setLiveCaption(text);
    }
    setAppState("idle");
  }, [isMuted, selectedVoice, revealCaption, stopCaptionReveal]);

  const handlePreviewVoice = useCallback(async (voice: AssistantVoiceId) => {
    if (isMuted) return;
    const sample =
      selectedLanguage === "bhojpuri"
        ? "Namaste! Ham Siya bani, ka haal ba?"
        : selectedLanguage === "hindi"
        ? "नमस्ते! मैं सिया हूँ, आपकी आवाज़ सहायक।"
        : "Hi! I am Siya, ready to talk whenever you are.";
    setAppState("speaking");
    const audioBase64 = await getAnyaAudio(sample, voice);
    if (audioBase64) {
      await playPCM(audioBase64, (duration) => {
        revealCaption(sample, duration);
      });
      stopCaptionReveal();
      setLiveCaption(sample);
    }
    setAppState("idle");
  }, [isMuted, selectedLanguage, revealCaption, stopCaptionReveal]);

  const handleClearChat = useCallback(() => {
    stopPCM();
    stopCaptionReveal();
    setLiveCaption("");
    const hour = new Date().getHours();
    const timeGreeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    const fresh: ChatMessage[] = [{
      id: "welcome-" + Date.now(),
      sender: "anya",
      text: `${timeGreeting}! I am Siya, your multilingual AI assistant. How can I help you today?`
    }];
    setMessages(fresh);
    try {
      localStorage.setItem("anya_chat_history", JSON.stringify(fresh));
    } catch {
      // ignore storage failure
    }
    if (currentUser && !currentUser.isAnonymous) {
      syncChatHistoryToFirestore(fresh);
    }
    resetAnyaSession();
  }, [currentUser, syncChatHistoryToFirestore]);

  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [showDeviceHub, setShowDeviceHub] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [themeState, setThemeState] = useState<ThemeStateInfo>(themeScheduler.getStateInfo());

  useEffect(() => {
    const unsub = themeScheduler.subscribe((state) => {
      setThemeState(state);
    });
    return unsub;
  }, []);

  const [visualizerStyle, setVisualizerStyle] = useState<VisualizerStyle>(() => {
    try {
      const saved = localStorage.getItem("anya_visualizer_style");
      if (saved === "sound-wave") {
        localStorage.removeItem("anya_visualizer_style");
      }
    } catch {
      // ignore
    }
    return "crystal-orb";
  });

  const handleSelectVisualizerStyle = useCallback((style: VisualizerStyle) => {
    setVisualizerStyle(style);
    localStorage.setItem("anya_visualizer_style", style);
  }, []);

  // In-App Device Container States
  const [deviceAppContainerOpen, setDeviceAppContainerOpen] = useState(false);
  const [activeDeviceApp, setActiveDeviceApp] = useState<DeviceAppType>("grid");
  const [activeDeviceAppParams, setActiveDeviceAppParams] = useState<any>({});

  // Direct Live Camera States
  const [showDirectCamera, setShowDirectCamera] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState<"environment" | "user">("environment");
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const directVideoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  const startDirectCamera = useCallback(async (facing: "environment" | "user" = "environment") => {
    setCameraError(null);
    setShowDirectCamera(true);
    try {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing === "environment" ? { ideal: "environment" } : "user" }
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }

      cameraStreamRef.current = stream;
      if (directVideoRef.current) {
        directVideoRef.current.srcObject = stream;
      }
    } catch (e: any) {
      console.error("Camera access failed", e);
      if (e?.name === "NotAllowedError" || e?.name === "PermissionDeniedError" || e?.message?.includes("Permission")) {
        setCameraError("Camera permission denied. Allow camera access in browser or open in a new tab.");
      } else if (e?.name === "NotFoundError" || e?.name === "DevicesNotFoundError") {
        setCameraError("No camera device found on this device.");
      } else {
        setCameraError(e?.message || "Could not access camera.");
      }
    }
  }, []);

  const openInAppDevice = useCallback((appType: DeviceAppType, params?: any) => {
    let targetUrl = "";
    if (appType === "whatsapp") {
      const phone = params?.phone ? params.phone.replace(/[^0-9]/g, "") : "";
      const msg = params?.message ? encodeURIComponent(params.message) : "";
      targetUrl = phone ? `https://wa.me/${phone}${msg ? `?text=${msg}` : ""}` : "https://web.whatsapp.com";
    } else if (appType === "youtube") {
      const query = params?.query ? encodeURIComponent(params.query) : "";
      targetUrl = query ? `https://www.youtube.com/results?search_query=${query}` : "https://www.youtube.com";
    } else if (appType === "maps") {
      const query = params?.query ? encodeURIComponent(params.query) : "";
      targetUrl = query ? `https://www.google.com/maps/search/?api=1&query=${query}` : "https://maps.google.com";
    } else if (appType === "spotify") {
      const query = params?.query ? encodeURIComponent(params.query) : "";
      targetUrl = query ? `https://open.spotify.com/search/${query}` : "https://open.spotify.com";
    } else if (appType === "dialer") {
      const phone = params?.phone || params?.query || "";
      targetUrl = phone ? `tel:${phone}` : "tel:";
    } else if (appType === "sms") {
      const phone = params?.phone || "";
      const msg = params?.message ? encodeURIComponent(params.message) : "";
      targetUrl = phone ? `sms:${phone}${msg ? `?body=${msg}` : ""}` : "sms:";
    } else if (appType === "calculator") {
      targetUrl = "https://www.google.com/search?q=calculator";
    } else if (appType === "contacts") {
      targetUrl = "https://contacts.google.com";
    } else if (appType === "camera") {
      startDirectCamera("environment");
      return;
    } else if (appType === "settings") {
      setShowDeviceHub(true);
      return;
    } else {
      const q = params?.appName || params?.query || "";
      targetUrl = q ? `https://www.google.com/search?q=${encodeURIComponent(q)}` : "https://www.google.com";
    }

    if (targetUrl) {
      window.open(targetUrl, "_blank");
    }
  }, [startDirectCamera]);

  const stopDirectCamera = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
    setShowDirectCamera(false);
    setCapturedPhoto(null);
    setCameraError(null);
  }, []);

  const takePhoto = useCallback(() => {
    if (!directVideoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = directVideoRef.current.videoWidth || 640;
    canvas.height = directVideoRef.current.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(directVideoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg");
      setCapturedPhoto(dataUrl);
    }
  }, []);

  const handleDeviceAction = useCallback(async (actionType: string, query?: string) => {
    if (actionType === "torch_on") {
      const res = await deviceService.toggleTorch(true);
      setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "anya", text: res.message }]);
    } else if (actionType === "torch_off") {
      const res = await deviceService.toggleTorch(false);
      setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "anya", text: res.message }]);
    } else if (actionType === "vibrate") {
      deviceService.triggerVibration([200, 100, 200]);
      setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "anya", text: "Vibrating your device now." }]);
    } else if (actionType === "battery") {
      const bat = await deviceService.getBatteryInfo();
      const txt = bat
        ? `Battery Health: ${bat.level}% ${bat.charging ? "(Charging)" : "(Discharging)"}`
        : "Battery level checked! Device is running smooth.";
      setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "anya", text: txt }]);
    } else if (actionType === "fullscreen") {
      const isFull = await deviceService.toggleFullscreen();
      setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "anya", text: isFull ? "Entered Fullscreen mode!" : "Exited Fullscreen mode." }]);
    } else if (actionType === "location") {
      const loc = await deviceService.getCurrentLocation();
      const txt = loc
        ? `Device GPS Location: Lat ${loc.latitude.toFixed(4)}, Long ${loc.longitude.toFixed(4)} (Accuracy ~${loc.accuracy}m)`
        : "GPS Location checked!";
      setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "anya", text: txt }]);
    } else if (actionType === "camera") {
      startDirectCamera("environment");
      setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "anya", text: "Opening direct live camera stream..." }]);
    } else if (actionType === "device_panel") {
      setShowDeviceHub(true);
      setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "anya", text: "Opening Device Control Hub..." }]);
    } else if (actionType === "set_theme_dark") {
      themeScheduler.setMode("dark");
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), sender: "anya", text: "Switched interface to Dark Mode 🌙" },
      ]);
    } else if (actionType === "set_theme_light") {
      themeScheduler.setMode("light");
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), sender: "anya", text: "Switched interface to Light Mode ☀️" },
      ]);
    } else if (actionType === "set_theme_auto") {
      themeScheduler.setMode("auto");
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), sender: "anya", text: "Automatic Theme Scheduler enabled (Solar Time: Day=Light, Night=Dark) ⏳" },
      ]);
    } else if (actionType === "set_theme_system") {
      themeScheduler.setMode("system");
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), sender: "anya", text: "Interface theme synced with your System OS appearance 💻" },
      ]);
    } else if (actionType.startsWith("set_visualizer_")) {
      const styleId = actionType.replace("set_visualizer_", "") as VisualizerStyle;
      handleSelectVisualizerStyle(styleId);
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), sender: "anya", text: `Switched center visualizer animation to ${styleId} theme!` },
      ]);
    }
  }, [startDirectCamera, handleSelectVisualizerStyle]);

  const liveSessionRef = useRef<LiveSessionManager | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, appState]);

  const openUrlInApp = useCallback((url: string) => {
    if (!url) return;
    try {
      if (window.top && window.top !== window.self) {
        window.top.location.href = url;
      } else {
        window.location.href = url;
      }
    } catch {
      try {
        window.location.href = url;
      } catch {
        try {
          window.open(url, "_self");
        } catch {
          const link = document.createElement("a");
          link.href = url;
          link.target = "_self";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
      }
    }
  }, []);

  const triggerLinkAction = useCallback((url: string) => {
    if (!url) return;
    openUrlInApp(url);
  }, [openUrlInApp]);

  const handleTextCommand = useCallback(async (finalTranscript: string) => {
    if (!finalTranscript.trim()) {
      setAppState("idle");
      return;
    }

    setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "user", text: finalTranscript }]);
    
    // If live session is active, send text through it
    if (isSessionActive && liveSessionRef.current) {
      liveSessionRef.current.sendText(finalTranscript);
      return;
    }

    setAppState("processing");
    stopCaptionReveal();
    setLiveCaption("");

    // 1. Check for browser / device commands
    const commandResult = processCommand(finalTranscript);

    let responseText = "";

    const speakAndReveal = async (text: string) => {
      if (!isMuted) {
        const audioBase64 = await getAnyaAudio(text, selectedVoice);
        if (audioBase64) {
          let emitted = false;
          setAppState("speaking");
          await playPCM(audioBase64, (duration) => {
            emitted = true;
            setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "anya", text }]);
            revealCaption(text, duration);
          });
          stopCaptionReveal();
          if (!emitted) {
            setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "anya", text }]);
          }
          setLiveCaption(text);
          return;
        }
      }
      setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "anya", text }]);
      setLiveCaption(text);
    };

    if (commandResult.isBrowserAction) {
      if (commandResult.deviceAction) {
        handleDeviceAction(commandResult.deviceAction);
        setAppState("idle");
      } else {
        responseText = commandResult.action;
        
        // Launch app inside device container!
        if (commandResult.appType) {
          openInAppDevice(commandResult.appType, commandResult.appParams);
        } else if (commandResult.url) {
          triggerLinkAction(commandResult.url);
        }

        await speakAndReveal(responseText);
        setAppState("idle");
      }
    } else {
      // 2. General Chit-Chat via Gemini
      responseText = await getAnyaResponse(finalTranscript, messagesRef.current, {
        language: selectedLanguage,
        voiceName: selectedVoice,
      });
      await speakAndReveal(responseText);
      setAppState("idle");
    }
  }, [isMuted, isSessionActive, selectedLanguage, selectedVoice, handleDeviceAction, openInAppDevice, triggerLinkAction, revealCaption, stopCaptionReveal]);

  useEffect(() => {
    return () => {
      if (liveSessionRef.current) {
        liveSessionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = async () => {
    if (isSessionActive) {
      setIsSessionActive(false);
      if (liveSessionRef.current) {
        liveSessionRef.current.stop();
        liveSessionRef.current = null;
      }
      setAppState("idle");
      resetAnyaSession();
    } else {
      try {
        setIsSessionActive(true);
        resetAnyaSession();
        
        const session = new LiveSessionManager();
        session.isMuted = isMuted;
        liveSessionRef.current = session;
        
        session.onStateChange = (state) => {
          setAppState(state);
        };
        
        session.onMessage = (sender, text) => {
          setMessages((prev) => [...prev, { id: Date.now().toString() + "-" + sender, sender, text }]);
          if (sender === "user") {
            stopCaptionReveal();
            setLiveCaption("");
          }
        };

        session.onSpeakStart = (text, durationSeconds) => {
          revealCaption(text, durationSeconds);
        };

        session.onSpeakEnd = (text) => {
          stopCaptionReveal();
          setLiveCaption(text);
        };

        session.onCaptionStream = (text) => {
          stopCaptionReveal();
          setLiveCaption(text);
        };
        
        session.onCommand = (url) => {
          setTimeout(() => {
            triggerLinkAction(url);
          }, 1000);
        };

        session.onAppCommand = (appType, params) => {
          openInAppDevice(appType, params);
        };

        session.onDeviceAction = (actionType, query) => {
          handleDeviceAction(actionType, query);
        };

        session.onError = (err) => {
          setSessionError(err);
          setIsSessionActive(false);
          setAppState("idle");
        };

        await session.start(messagesRef.current, {
          language: selectedLanguage,
          voiceName: selectedVoice,
        });
      } catch (e: any) {
        console.error("Failed to start session", e);
        if (e?.name === "NotAllowedError" || e?.message?.includes("Permission denied") || e?.message?.includes("permission denied")) {
          setShowPermissionModal(true);
        } else {
          setSessionError(e?.message || String(e));
        }
        setIsSessionActive(false);
        setAppState("idle");
      }
    }
  };

  const isDark = themeState.effectiveTheme === "dark";

  return (
    <div
      className={`h-[100dvh] w-screen transition-colors duration-500 flex flex-col items-center justify-between font-sans relative overflow-hidden m-0 p-0 ${
        isDark
          ? "bg-black text-slate-100"
          : "bg-slate-50 text-slate-800"
      }`}
    >
      {showPermissionModal && (
        <PermissionModal 
          onClose={() => setShowPermissionModal(false)} 
        />
      )}

      {sessionError && (
        <ErrorModal 
          message={sessionError}
          onClose={() => setSessionError(null)}
        />
      )}

      {/* Screen Brightness / Backlight Overlay */}
      <div id="device-brightness-overlay" className="fixed inset-0 pointer-events-none z-40 transition-colors duration-300" />

      {/* Header */}
      <header className="absolute top-0 left-0 w-full flex justify-between items-center z-20 shrink-0 px-4 py-3.5 sm:px-6 sm:py-4 md:px-10 md:py-5">
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <SiyaRibbonLogo className="w-8 h-8 shrink-0" />
          <h1 className="text-xl font-semibold tracking-wide whitespace-nowrap shrink-0">
            Siya
          </h1>
        </div>

        {/* Unboxed Time Greeting on wide screens */}
        {(() => {
          const hour = new Date().getHours();
          const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
          const name = currentUser?.displayName || currentUser?.email?.split("@")[0] || (isGuestMode ? "Guest" : "Friend");
          return (
            <p className={`hidden lg:block text-sm font-medium whitespace-nowrap ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              {greeting}, {name}
              <span aria-hidden="true" className="mx-2 opacity-50">·</span>
              <span>{getLanguageOption(selectedLanguage).label}</span>
            </p>
          );
        })()}

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            title={isMuted ? "Unmute Siya's voice" : "Mute Siya's voice"}
            aria-label={isMuted ? "Unmute Siya's voice" : "Mute Siya's voice"}
            aria-pressed={isMuted}
            className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border backdrop-blur-md transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-500 ${
              isMuted
                ? "border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300"
                : "border-slate-200 dark:border-white/10 bg-white/80 dark:bg-slate-900/75 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </header>

      {/* Siya Login & Registration View (Mobile & PC) */}
      {((!currentUser && !isGuestMode) || showAuthModal) && (
        <AuthView
          onSuccess={(u) => {
            setCurrentUser(u);
            setShowAuthModal(false);
          }}
          onGuestLogin={() => {
            handleGuestLogin();
            setIsGuestMode(true);
            localStorage.setItem("siya_guest_session", "true");
            setShowAuthModal(false);
          }}
          onClose={currentUser || isGuestMode ? () => setShowAuthModal(false) : undefined}
        />
      )}

      {/* Main Content - Visualizer & Chat */}
      <main className="absolute inset-0 flex flex-row items-center justify-between w-full h-full z-10 overflow-hidden pt-20 pb-28 px-4 md:px-12 pointer-events-none">
        
        {/* Left Column: Siya Status */}
        <div className="flex w-[20%] h-full flex-col justify-center gap-3 z-10">
          <div className="h-6">
            <AnimatePresence>
              {appState === "processing" && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex items-center gap-2 text-blue-400 text-sm md:text-base italic font-serif font-medium"
                >
                  <Loader2 size={16} className="animate-spin" />
                  Replying...
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Center Visualizer (Fixed Full Screen Background) */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
          <Visualizer
            state={appState}
            style={visualizerStyle}
            onSelectStyle={handleSelectVisualizerStyle}
          />
        </div>

        {/* Right Column: User Status */}
        <div className="flex w-[20%] h-full flex-col justify-center items-end gap-3 z-10 text-right">
          <div className="h-6 flex justify-end">
            <AnimatePresence>
              {appState === "listening" && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex items-center gap-2 text-indigo-400 text-sm md:text-base italic font-medium"
                >
                  <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                  Listening...
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

      </main>


      {/* Controls: Live Caption + Voice-First Assistant Trigger */}
      <footer className="absolute bottom-0 left-0 w-full flex flex-col items-center justify-center pb-5 md:pb-7 z-20 shrink-0 gap-3 px-4 pointer-events-none">
        {/* Live Caption Subtitle (reveals along with speech) */}
        {(() => {
          const lastSiyaMsg = [...messages].reverse().find((m) => m.sender === "anya");
          const lastUserMsg = [...messages].reverse().find((m) => m.sender === "user");
          const captionText =
            appState === "processing"
              ? "Thinking..."
              : liveCaption || (appState === "speaking" ? "" : lastSiyaMsg?.text || "");

          if (!captionText) return null;

          const isActive = appState === "speaking" || appState === "processing";
          const isThinking = appState === "processing";

          return (
            <button
              type="button"
              data-active={isActive ? "true" : "false"}
              onClick={() => setShowChatDrawer(true)}
              className={`caption-pill-glow pointer-events-auto relative max-w-2xl w-full text-center px-6 py-3 rounded-2xl backdrop-blur-xl transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                isDark
                  ? "bg-slate-950/65 hover:bg-slate-900/78 text-slate-50"
                  : "bg-white/82 hover:bg-white/95 text-slate-900"
              }`}
              title="Open full conversation"
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-0 inset-x-10 h-px ${
                  isDark
                    ? "bg-gradient-to-r from-transparent via-cyan-200/55 to-transparent"
                    : "bg-gradient-to-r from-transparent via-cyan-400/45 to-transparent"
                }`}
              />
              {lastUserMsg && appState !== "listening" && (
                <p
                  className={`relative z-10 text-[11px] font-medium tracking-[0.02em] truncate mb-1 ${
                    isDark ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  You: {lastUserMsg.text}
                </p>
              )}
              <p
                className={`relative z-10 text-[15px] sm:text-[17px] leading-[1.45] tracking-[0.015em] text-balance line-clamp-2 ${
                  isThinking
                    ? isDark
                      ? "font-normal italic text-cyan-200/85"
                      : "font-normal italic text-cyan-700"
                    : isDark
                    ? "font-semibold text-slate-50"
                    : "font-semibold text-slate-900"
                }`}
              >
                {captionText}
              </p>
            </button>
          );
        })()}

        <div className="flex items-center gap-3">
          <button
            onClick={toggleListening}
            className="group relative flex items-center justify-between gap-3 sm:gap-4 pl-1.5 sm:pl-2 pr-4 sm:pr-5 py-1.5 rounded-full pointer-events-auto transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] select-none backdrop-blur-2xl bg-gradient-to-r from-slate-900/90 via-slate-800/85 to-slate-900/90 border border-cyan-400/40 shadow-[0_6px_25px_rgba(0,0,0,0.45),0_0_20px_rgba(56,189,248,0.2),inset_0_1px_1.5px_rgba(255,255,255,0.5),inset_0_-1px_3px_rgba(0,0,0,0.4)] overflow-hidden whitespace-nowrap shrink-0 cursor-pointer"
          >
            {/* Top specular highlight streak */}
            <div className="absolute top-0 inset-x-6 h-[1px] bg-gradient-to-r from-transparent via-cyan-100/80 to-amber-200/70 pointer-events-none" />

            {/* Left Cyan Caustic Glow */}
            <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-cyan-400/25 via-blue-500/10 to-transparent rounded-l-full pointer-events-none" />

            {/* Right Warm Golden/Amber Flare */}
            <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-amber-400/20 via-amber-500/10 to-transparent rounded-r-full pointer-events-none" />

            {/* Left: Compact Glass Bubble with Microphone */}
            <div className="relative flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-b from-white/35 via-cyan-400/20 to-blue-600/35 border border-white/50 shadow-[inset_0_1.5px_3px_rgba(255,255,255,0.85),inset_0_-2px_4px_rgba(0,180,255,0.45)] shrink-0 z-10">
              {isSessionActive ? (
                <MicOff className="w-4 h-4 text-rose-300" />
              ) : (
                <Mic className="w-4 h-4 text-white" />
              )}
            </div>

            {/* Center: Label Typography */}
            <span className="relative z-10 text-xs sm:text-sm font-semibold tracking-wide text-white font-sans px-0.5">
              {isSessionActive ? "End Voice Session" : "Start Voice Session"}
            </span>

            {/* Right: Chevron Arrow */}
            <div className="relative z-10 flex items-center justify-center shrink-0">
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-white/90 stroke-[2.2] transition-transform duration-200 group-hover:translate-x-0.5" />
            </div>
          </button>
        </div>

        <p className={`text-[11px] tracking-wide select-none ${isDark ? "text-slate-500" : "text-slate-500"}`}>
          Created by <span className="font-semibold text-cyan-600 dark:text-cyan-400">Kishan Prajapati</span>
        </p>
      </footer>

      {/* Conversation History & Text Input Drawer */}
      <ChatDrawer
        isOpen={showChatDrawer}
        onClose={() => setShowChatDrawer(false)}
        messages={messages}
        isProcessing={appState === "processing"}
        onSendMessage={handleTextCommand}
        onClearChat={handleClearChat}
        onSpeakMessage={handleSpeakMessage}
        activeLanguageLabel={getLanguageOption(selectedLanguage).label}
      />

      {/* Theme & Time Scheduler Modal */}
      <ThemeSchedulerModal
        isOpen={showThemeModal}
        onClose={() => setShowThemeModal(false)}
      />

      {/* Device Control Hub Modal */}
      <DeviceControlHub
        isOpen={showDeviceHub}
        onClose={() => setShowDeviceHub(false)}
        currentVisualizerStyle={visualizerStyle}
        onSelectVisualizerStyle={handleSelectVisualizerStyle}
      />

      {/* In-App Smartphone App Container */}
      <DeviceAppContainer
        isOpen={deviceAppContainerOpen}
        initialApp={activeDeviceApp}
        initialParams={activeDeviceAppParams}
        onClose={() => setDeviceAppContainerOpen(false)}
      />

      {/* Direct Live Camera Overlay Modal */}
      {showDirectCamera && (
        <div className="fixed inset-0 bg-black/95 z-[9999] flex flex-col items-center justify-between p-4 sm:p-6 animate-fadeIn">
          <div className="w-full max-w-lg flex items-center justify-between z-10 text-white">
            <span className="text-sm font-bold flex items-center gap-2 tracking-wide">
              <Camera size={18} className="text-emerald-400" /> Live Device Camera
            </span>
            <button
              onClick={stopDirectCamera}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-full transition-all shadow-md"
            >
              <X size={20} />
            </button>
          </div>

          <div className="relative w-full max-w-md aspect-[3/4] bg-slate-950 rounded-3xl overflow-hidden border border-slate-800/80 flex flex-col items-center justify-center my-auto shadow-2xl p-4 text-center">
            {cameraError ? (
              <div className="flex flex-col items-center justify-center gap-4 text-slate-200 px-4">
                <div className="w-14 h-14 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30">
                  <Camera size={28} />
                </div>
                <div>
                  <h4 className="text-base font-bold text-white mb-1">Camera Permission Notice</h4>
                  <p className="text-xs text-slate-400 max-w-xs">{cameraError}</p>
                </div>
                <div className="flex flex-col gap-2.5 w-full max-w-xs mt-2">
                  <button
                    onClick={() => startDirectCamera(cameraFacingMode)}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl transition-all shadow"
                  >
                    Try Again
                  </button>
                  <button
                    onClick={() => window.open(window.location.href, "_blank")}
                    className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl border border-slate-700 transition-all flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink size={14} /> Open in New Tab for Camera
                  </button>
                  <label className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 font-semibold text-xs rounded-xl border border-emerald-500/30 transition-all cursor-pointer flex items-center justify-center gap-1.5">
                    <span>📷 Take/Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (evt) => {
                            setCapturedPhoto(evt.target?.result as string);
                            setCameraError(null);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            ) : capturedPhoto ? (
              <img src={capturedPhoto} alt="Captured" className="w-full h-full object-cover" />
            ) : (
              <video
                ref={directVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            )}
          </div>

          <div className="w-full max-w-md flex items-center justify-around py-4">
            {capturedPhoto ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setCapturedPhoto(null)}
                  className="px-5 py-2.5 bg-slate-800 text-white font-semibold text-sm rounded-xl hover:bg-slate-700 transition-all"
                >
                  Retake Photo
                </button>
                <a
                  href={capturedPhoto}
                  download="photo.jpg"
                  className="px-5 py-2.5 bg-emerald-600 text-white font-semibold text-sm rounded-xl hover:bg-emerald-500 transition-all shadow-lg"
                >
                  Save Photo
                </a>
              </div>
            ) : (
              <div className="flex items-center gap-8">
                <button
                  onClick={() => {
                    const nextFacing = cameraFacingMode === "environment" ? "user" : "environment";
                    setCameraFacingMode(nextFacing);
                    startDirectCamera(nextFacing);
                  }}
                  className="p-3 bg-slate-800 text-white rounded-full hover:bg-slate-700 transition-all shadow-md"
                  title="Flip Camera"
                >
                  <RefreshCw size={20} />
                </button>
                <button
                  onClick={takePhoto}
                  className="w-16 h-16 rounded-full bg-white border-4 border-emerald-500 shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
                  title="Take Photo"
                >
                  <div className="w-12 h-12 rounded-full bg-emerald-500" />
                </button>
                <div className="w-10" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
