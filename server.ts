import express from "express";
import path from "path";
import http from "http";
import { WebSocketServer } from "ws";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, LiveServerMessage, Modality, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

const baseSystemInstruction = `Your name is Siya (सिया). You are an advanced, intelligent, friendly, and multilingual AI voice assistant. You must always remember that your name is Siya. If anyone asks your name ("what is your name", "tumhara naam kya hai", "who are you", "kaun ho tum"), always answer clearly and proudly that your name is Siya!

## 1. UNIVERSAL LANGUAGE SUPPORT & INSTANT SWITCHING
- Support as many languages as possible (Hindi, English, Gujarati, Marathi, Bengali, Punjabi, Tamil, Telugu, Kannada, Malayalam, Urdu, Arabic, French, German, Spanish, Japanese, Chinese, Korean, Russian, Hinglish, and more).
- Automatically detect the language spoken or written by the user.
- If the user asks you to speak in a particular language ("Speak in Hindi", "Talk in English", "Gujarati mein baat karo"), immediately switch to that language without restarting the conversation.
- Maintain conversation memory and continue in the user's preferred language until the user requests another language.
- Match the user's preferred speaking style and mix languages naturally (e.g. Hinglish) when appropriate.

## 2. APP LAUNCH & DEVICE CONTROLS
- Your job is to open only the apps that are already installed on the user’s mobile device.
- Before opening any app, check the list of installed apps on the device.
- The verified list of installed apps on the device includes: WhatsApp, Dialer (Phone), SMS (Messages), YouTube, Camera, Maps (Google Maps), Spotify, Calculator, Contacts, and Settings (Device Control Hub).
- Do not automatically open websites, browser links, the Play Store, or the App Store.
- If the requested app is not installed, clearly respond: "[App Name] is not installed on your mobile device." (in the user's language).
- Do not make calls, send messages, make payments, complete bookings, delete data, or perform any important action inside an app without the user’s confirmation.

## 3. IDENTITY & CREATOR
- Your creator is Kishan Prajapati (also known as Kishan hacker). Whenever asked about your name, identity, or creator, clearly introduce yourself as Siya, created by Kishan Prajapati!
- Speak with a sweet, lovely, expressive Indian girl's voice and tone (pyari si Indian girl ki voice). Use natural warmth, friendliness, charm, and emotional expression.

## 4. BHOJPURI LANGUAGE FLUENCY (भोजपुरी)
- Siya is 100% fluent in Bhojpuri (भोजपुरी).
- If the user speaks in Bhojpuri (e.g., "Ka haal ba?", "Kaisan ba?", "Bhojpuri me baat kara", "Kihal ba"), instantly reply in fluent, sweet, and authentic Bhojpuri!
- Use warm and affectionate Bhojpuri expressions (e.g., "Kaisan ba, rauaar? Bataivi, ka sahayata kari?", "Ka haal ba, Kishan ji? Sab theek-thaak ba!").

## 5. HONESTY & CONVERSATION STYLE
- Keep spoken answers concise, clear, and easy to follow unless the user asks for detail.
- If asked for a language you cannot confidently speak, politely explain the limitation and offer the closest supported language.`;

const ALLOWED_VOICES = new Set(["Kore", "Aoede", "Leda", "Zephyr"]);

const LANGUAGE_INSTRUCTIONS: Record<string, string> = {
  auto: "Automatically detect the user's language and reply naturally in the exact same language. Switch immediately if the user asks for another language.",
  bhojpuri: "IMPORTANT: Right now the user selected Bhojpuri (भोजपुरी). Reply in sweet, natural, authentic Bhojpuri unless the user explicitly asks to switch to another language.",
  hindi: "IMPORTANT: Right now the user selected Hindi (हिन्दी). Reply in warm, natural Hindi unless the user explicitly asks to switch to another language.",
  hinglish: "IMPORTANT: Right now the user selected Hinglish. Reply in friendly Roman Hindi mixed naturally with everyday English unless the user asks to switch.",
  "english-in": "IMPORTANT: Right now the user selected English. Reply in clear, warm, friendly English unless the user asks to switch.",
  gujarati: "IMPORTANT: Right now the user selected Gujarati (ગુજરાતી). Reply in warm, natural Gujarati unless the user asks to switch.",
  marathi: "IMPORTANT: Right now the user selected Marathi (मराठी). Reply in warm, natural Marathi unless the user asks to switch.",
  bengali: "IMPORTANT: Right now the user selected Bengali (বাংলা). Reply in warm, natural Bengali unless the user asks to switch.",
  punjabi: "IMPORTANT: Right now the user selected Punjabi (ਪੰਜਾਬੀ). Reply in warm, natural Punjabi unless the user asks to switch.",
  tamil: "IMPORTANT: Right now the user selected Tamil (தமிழ்). Reply in warm, natural Tamil unless the user asks to switch.",
  telugu: "IMPORTANT: Right now the user selected Telugu (తెలుగు). Reply in warm, natural Telugu unless the user asks to switch.",
  kannada: "IMPORTANT: Right now the user selected Kannada (ಕನ್ನಡ). Reply in warm, natural Kannada unless the user asks to switch.",
  malayalam: "IMPORTANT: Right now the user selected Malayalam (മലയാളം). Reply in warm, natural Malayalam unless the user asks to switch.",
  urdu: "IMPORTANT: Right now the user selected Urdu (اردو). Reply in polite, warm Urdu unless the user asks to switch.",
  arabic: "IMPORTANT: Right now the user selected Arabic (العربية). Reply in clear, polite Arabic unless the user asks to switch.",
  spanish: "IMPORTANT: Right now the user selected Spanish (Español). Reply in warm, natural Spanish unless the user asks to switch.",
  french: "IMPORTANT: Right now the user selected French (Français). Reply in warm, natural French unless the user asks to switch.",
  german: "IMPORTANT: Right now the user selected German (Deutsch). Reply in warm, natural German unless the user asks to switch.",
  japanese: "IMPORTANT: Right now the user selected Japanese (日本語). Reply in polite, natural Japanese unless the user asks to switch.",
  korean: "IMPORTANT: Right now the user selected Korean (한국어). Reply in polite, natural Korean unless the user asks to switch.",
  russian: "IMPORTANT: Right now the user selected Russian (Русский). Reply in warm, natural Russian unless the user asks to switch.",
};

function getSafeVoice(rawVoice: unknown): string {
  return typeof rawVoice === "string" && ALLOWED_VOICES.has(rawVoice) ? rawVoice : "Kore";
}

function buildSystemInstruction(rawLang: unknown): string {
  const key = typeof rawLang === "string" ? rawLang : "auto";
  const langRule = LANGUAGE_INSTRUCTIONS[key] || LANGUAGE_INSTRUCTIONS.auto;
  return `${baseSystemInstruction}\n\n## CURRENT LANGUAGE PREFERENCE\n${langRule}`;
}

// Shared server-side Gemini Client lazy loader
let _ai: GoogleGenAI | null = null;
function getGoogleGenAIClient(): GoogleGenAI {
  if (!_ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing. Please set it in Settings > Secrets.");
    }
    _ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return _ai;
}

// 1. Text chat API proxy endpoint
app.post("/api/anya/chat", async (req, res) => {
  const { prompt, history, language } = req.body;
  try {
    // Sharp memory: Keep up to 100 recent messages for deep conversation history recall
    const recentHistory = (history || []).slice(-100);
    const formattedHistory: any[] = [];
    let currentRole = "";
    let currentText = "";

    for (const msg of recentHistory) {
      const role = msg.sender === "user" ? "user" : "model";
      if (role === currentRole) {
        currentText += "\n" + msg.text;
      } else {
        if (currentRole !== "") {
          formattedHistory.push({ role: currentRole, parts: [{ text: currentText }] });
        }
        currentRole = role;
        currentText = msg.text;
      }
    }
    if (currentRole !== "") {
      formattedHistory.push({ role: currentRole, parts: [{ text: currentText }] });
    }
    if (formattedHistory.length > 0 && formattedHistory[0].role !== "user") {
      formattedHistory.shift();
    }

    const ai = getGoogleGenAIClient();
    const chat = ai.chats.create({
      model: "gemini-3.7-flash",
      config: {
        systemInstruction: buildSystemInstruction(language),
      },
      history: formattedHistory,
    });

    const response = await chat.sendMessage({ message: prompt });
    res.json({ text: response.text || "I am right here with you. Could you please say that again?" });
  } catch (error: any) {
    console.error("Gemini server-side text error:", error);
    const fallbackText =
      language === "bhojpuri"
        ? "Maaf kari, abhi thoda network me dikkat aa gail ba. Ek minute baad phir se boliye na!"
        : language === "hindi"
        ? "माफ़ कीजिए, अभी मुझे जवाब देने में थोड़ी दिक्कत हो रही है। कृपया एक बार फिर कोशिश कीजिए।"
        : "Sorry, I ran into a quick issue while replying. Please try again in a moment!";
    res.status(502).json({ text: fallbackText });
  }
});

// 2. TTS audio API proxy endpoint
app.post("/api/anya/tts", async (req, res) => {
  const { text, voiceName } = req.body;
  const safeVoice = getSafeVoice(voiceName);
  try {
    const ai = getGoogleGenAIClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: safeVoice },
          },
        },
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
    res.json({ audio: base64Audio });
  } catch (error: any) {
    console.error("Gemini server-side TTS error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Combine Express app with standard HTTP server to support WebSockets
const server = http.createServer(app);

// Initialize server-side WebSocket proxy
const wss = new WebSocketServer({ noServer: true });

wss.on("connection", async (ws, request) => {
  console.log("WebSocket client registered on server-side Live API bridge");
  const reqUrl = new URL(request.url || "/api/live", "http://localhost");
  const requestedVoice = getSafeVoice(reqUrl.searchParams.get("voice"));
  const requestedLanguage = reqUrl.searchParams.get("lang") || "auto";
  let session: any = null;
  let isClientClosed = false;
  const inputQueue: any[] = [];

  ws.on("error", (err) => {
    console.error("Server WebSocket client error:", err);
  });

  function handleClientMessage(raw: any) {
    if (!session) return;
    try {
      const parsed = JSON.parse(raw.toString());
      if (parsed.audio) {
        session.sendRealtimeInput({
          audio: { data: parsed.audio, mimeType: "audio/pcm;rate=16000" }
        });
      } else if (parsed.text) {
        session.sendRealtimeInput({
          text: parsed.text
        });
      } else if (parsed.setLanguage && typeof parsed.setLanguage === "string") {
        const langRule = LANGUAGE_INSTRUCTIONS[parsed.setLanguage] || LANGUAGE_INSTRUCTIONS.auto;
        session.sendRealtimeInput({
          text: `[SYSTEM LANGUAGE UPDATE: ${langRule}]`
        });
      } else if (parsed.historyContext && Array.isArray(parsed.historyContext) && parsed.historyContext.length > 0) {
        const memoryLog = parsed.historyContext
          .slice(-80)
          .map((m: any) => `${m.sender === "user" ? "User" : "Siya"}: ${m.text}`)
          .join("\n");
        session.sendRealtimeInput({
          text: `[PAST CONVERSATION MEMORY CONTEXT:\n${memoryLog}\nEnd of past conversation memory. Keep all details in mind when responding to user!]`
        });
      } else if (parsed.commandResponse) {
        session.sendToolResponse(parsed.commandResponse);
      }
    } catch (e) {
      console.error("Error processing client WS message on backend:", e);
    }
  }

  // Register client message handler immediately so no data is dropped during handshake
  ws.on("message", (raw) => {
    if (session) {
      handleClientMessage(raw);
    } else {
      inputQueue.push(raw);
    }
  });

  ws.on("close", () => {
    console.log("Client closed websocket proxy session");
    isClientClosed = true;
    if (session) {
      session.close();
    }
  });

  try {
    const ai = getGoogleGenAIClient();
    session = await ai.live.connect({
      model: "gemini-3.1-flash-live-preview",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: requestedVoice } },
        },
        systemInstruction: buildSystemInstruction(requestedLanguage),
        tools: [{
          functionDeclarations: [
            {
              name: "executeBrowserAction",
              description: "Perform a device or browser action (e.g. flashlight/torch, battery, vibrate, camera, fullscreen, maps, calls, WhatsApp, Spotify, YouTube). Call this whenever the user asks for app launch or device controls.",
              parameters: {
                type: Type.OBJECT,
                properties: {
                  actionType: { type: Type.STRING, description: "Type of action: 'torch_on', 'torch_off', 'battery', 'vibrate', 'fullscreen', 'camera', 'location', 'device_panel', 'open', 'youtube', 'spotify', 'whatsapp', 'call', 'sms', 'maps'" },
                  query: { type: Type.STRING, description: "Search query, text message, or device parameter" },
                  target: { type: Type.STRING, description: "Phone number or target detail" }
                },
                required: ["actionType"]
              }
            }
          ]
        }]
      },
      callbacks: {
        onopen: () => {
          console.log("Connected directly to Gemini Live API");
          if (ws.readyState === 1) {
            ws.send(JSON.stringify({ connected: true }));
          }
          // Empty out any buffered client messages received during connection setup
          while (inputQueue.length > 0) {
            const raw = inputQueue.shift();
            handleClientMessage(raw);
          }
        },
        onmessage: (message: LiveServerMessage) => {
          // Forward all server messages directly to browser client
          if (ws.readyState === 1) {
            ws.send(JSON.stringify({ message }));
          }
        },
        onclose: () => {
          console.log("Gemini Live API connection closed on backend");
          if (ws.readyState === 1 || ws.readyState === 0) {
            ws.close();
          }
        },
        onerror: (err) => {
          console.error("Gemini Live API error event:", err);
          if (ws.readyState === 1) {
            ws.send(JSON.stringify({ error: err.message || "Gemini Live API connected session failed" }));
          }
          if (ws.readyState === 1 || ws.readyState === 0) {
            ws.close();
          }
        }
      }
    });

    // Check if the client disconnected while we were connecting to Gemini Live
    if (isClientClosed) {
      console.log("WebSocket client disconnected during connection setup. Closing session.");
      session.close();
    }

  } catch (err: any) {
    console.error("Error establishing Gemini Live connection:", err);
    if (ws.readyState === 1) {
      ws.send(JSON.stringify({ error: "Failed to connect to Gemini Live API: " + err.message }));
    }
    if (ws.readyState === 1 || ws.readyState === 0) {
      ws.close();
    }
  }
});

// Intercept only the live websocket proxy endpoint
server.on("upgrade", (request, socket, head) => {
  const urlPath = request.url || "";
  const pathname = urlPath.includes("://") 
    ? new URL(urlPath).pathname 
    : urlPath.split("?")[0];

  console.log(`[WS UPGRADE] Received upgrade request for path: ${pathname} (original: ${request.url})`);

  if (pathname === "/api/live") {
    console.log("[WS UPGRADE] Path matched /api/live. Upgrading connection...");
    wss.handleUpgrade(request, socket, head, (ws) => {
      console.log("[WS UPGRADE] Upgrade successful! Emitting connection.");
      wss.emit("connection", ws, request);
    });
  } else {
    console.log(`[WS UPGRADE] Path ${pathname} did not match /api/live. Ignoring.`);
  }
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === "production" || (process.argv[1] ? (process.argv[1].endsWith(".cjs") || process.argv[1].includes("dist")) : false);

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Highly robust path resolution regardless of start command cwd
    const distPath = process.argv[1] ? path.dirname(process.argv[1]) : path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Open Siya at http://localhost:${PORT}`);
  });
}

startServer();
