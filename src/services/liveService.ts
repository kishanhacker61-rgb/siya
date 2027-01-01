import { LiveServerMessage } from "@google/genai";
import { getAnyaResponse, getAnyaAudio } from "./geminiService";
import { processCommand } from "./commandService";
import { playPCM, stopPCM } from "../utils/audioUtils";
import { AssistantLanguageId, AssistantVoiceId, getLanguageOption } from "../config/assistantConfig";

function downsampleBuffer(buffer: Float32Array, inputSampleRate: number, outputSampleRate: number): Float32Array {
  if (inputSampleRate === outputSampleRate) {
    return buffer;
  }
  const sampleRateRatio = inputSampleRate / outputSampleRate;
  const newLength = Math.round(buffer.length / sampleRateRatio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * sampleRateRatio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
      accum += buffer[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

export class LiveSessionManager {
  private ws: WebSocket | null = null;
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  
  // Audio playback state
  private playbackContext: AudioContext | null = null;
  private nextPlayTime: number = 0;
  private isPlaying: boolean = false;
  private _isMuted: boolean = false;
  public get isMuted(): boolean {
    return this._isMuted;
  }
  public set isMuted(val: boolean) {
    this._isMuted = val;
    if (val) {
      this.stopPlayback();
      stopPCM();
    }
  }
  public language: AssistantLanguageId = "auto";
  public voiceName: AssistantVoiceId = "Kore";
  public initialHistory: { sender: "user" | "anya"; text: string }[] = [];
  
  // Fallback Continuous Speech Recognition Mode
  private recognition: any = null;
  private isUsingFallback: boolean = false;
  private isSessionRunning: boolean = false;
  private isProcessingVoice: boolean = false;

  public onStateChange: (state: "idle" | "listening" | "processing" | "speaking") => void = () => {};
  public onMessage: (sender: "user" | "anya", text: string) => void = () => {};
  public onSpeakStart: (text: string, durationSeconds: number) => void = () => {};
  public onSpeakEnd: (text: string) => void = () => {};
  public onCaptionStream: (text: string, isNewTurn: boolean) => void = () => {};
  public onCommand: (url: string) => void = () => {};
  public onAppCommand: (appType: any, params?: any) => void = () => {};
  public onDeviceAction: (actionType: string, query?: string) => void = () => {};
  public onError: (err: string) => void = () => {};

  private liveTurnText: string = "";
  private liveTurnHasStarted: boolean = false;
  private captionTimers: number[] = [];

  private clearCaptionTimers() {
    for (const id of this.captionTimers) {
      window.clearTimeout(id);
    }
    this.captionTimers = [];
  }

  private queueLiveCaptionChunk(chunk: string) {
    if (!chunk) return;
    const isNewTurn = !this.liveTurnHasStarted;
    this.liveTurnHasStarted = true;
    const delayMs = this.playbackContext
      ? Math.max(0, Math.min(2500, (this.nextPlayTime - this.playbackContext.currentTime - 0.12) * 1000))
      : 0;

    const timerId = window.setTimeout(() => {
      if (!this.isSessionRunning) return;
      this.liveTurnText += chunk;
      this.onCaptionStream(this.liveTurnText.trim(), isNewTurn);
    }, delayMs);
    this.captionTimers.push(timerId);
  }

  private flushLiveTurnMessage() {
    if (this.liveTurnText.trim()) {
      this.onMessage("anya", this.liveTurnText.trim());
    }
    this.liveTurnText = "";
    this.liveTurnHasStarted = false;
  }

  constructor() {}

  public setLanguage(language: AssistantLanguageId) {
    this.language = language;
    if (this.recognition) {
      this.recognition.lang = getLanguageOption(language).speechLang;
      if (this.isSessionRunning && this.isUsingFallback && !this.isProcessingVoice) {
        try {
          this.recognition.stop();
        } catch {
          // onend will restart with the new language
        }
      }
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ setLanguage: language }));
    }
  }

  public setVoice(voiceName: AssistantVoiceId) {
    this.voiceName = voiceName;
  }

  async start(
    history: { sender: "user" | "anya"; text: string }[] = [],
    options?: { language?: AssistantLanguageId; voiceName?: AssistantVoiceId }
  ) {
    this.initialHistory = [...history];
    if (options?.language) this.language = options.language;
    if (options?.voiceName) this.voiceName = options.voiceName;
    this.isSessionRunning = true;
    this.isUsingFallback = false;
    this.onStateChange("processing");

    // Check microphone permission first
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        } 
      });
    } catch (permErr: any) {
      console.error("Microphone access failed:", permErr);
      const isDenied = permErr?.name === "NotAllowedError" || permErr?.name === "PermissionDeniedError" || permErr?.message?.includes("Permission");
      if (isDenied) {
        this.onError("Microphone permission denied. Please allow microphone access.");
      } else {
        this.onError("Microphone hardware error: " + (permErr?.message || "Device unavailable"));
      }
      this.stop();
      return;
    }

    // Try starting WebSocket Live API session
    try {
      await this.startWebSocketLiveSession();
    } catch (wsErr) {
      console.warn("WebSocket Live Session initialization failed, activating Continuous Speech Recognition engine:", wsErr);
      this.startContinuousVoiceFallback();
    }
  }

  private async startWebSocketLiveSession(): Promise<void> {
    return new Promise(async (resolve, reject) => {
      let resolved = false;
      const connectTimeout = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          console.warn("WebSocket connection timed out; switching to Speech Recognition fallback.");
          this.startContinuousVoiceFallback();
          resolve();
        }
      }, 3500);

      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        this.audioContext = new AudioContextClass();
        this.playbackContext = new AudioContextClass();
        
        if (this.audioContext.state === "suspended") {
          await this.audioContext.resume();
        }
        if (this.playbackContext.state === "suspended") {
          await this.playbackContext.resume();
        }
        
        this.nextPlayTime = this.playbackContext.currentTime;

        if (!this.mediaStream) {
          clearTimeout(connectTimeout);
          reject(new Error("No media stream available"));
          return;
        }

        this.source = this.audioContext.createMediaStreamSource(this.mediaStream);
        this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);

        this.processor.onaudioprocess = (e) => {
          if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
          const inputData = e.inputBuffer.getChannelData(0);
          const inputSampleRate = this.audioContext?.sampleRate || 48000;
          
          const downsampledData = downsampleBuffer(inputData, inputSampleRate, 16000);
          
          const pcm16 = new Int16Array(downsampledData.length);
          for (let i = 0; i < downsampledData.length; i++) {
            let s = Math.max(-1, Math.min(1, downsampledData[i]));
            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
          }
          
          const buffer = new ArrayBuffer(pcm16.length * 2);
          const view = new DataView(buffer);
          for (let i = 0; i < pcm16.length; i++) {
            view.setInt16(i * 2, pcm16[i], true);
          }
          
          let binary = '';
          const bytes = new Uint8Array(buffer);
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64Data = btoa(binary);

          this.ws.send(JSON.stringify({ audio: base64Data }));
        };

        this.source.connect(this.processor);
        this.processor.connect(this.audioContext.destination);

        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const params = new URLSearchParams({
          voice: this.voiceName,
          lang: this.language,
        });
        const wsUrl = `${protocol}//${window.location.host}/api/live?${params.toString()}`;
        
        console.log("Attempting WebSocket Live connection to:", wsUrl);
        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          console.log("WebSocket transport connected to backend proxy");
        };

        this.ws.onmessage = async (event) => {
          try {
            const data = JSON.parse(event.data);
            
            if (data.connected) {
              if (!resolved) {
                resolved = true;
                clearTimeout(connectTimeout);
                resolve();
              }
              console.log("Gemini Live API connected and active");
              this.onStateChange("listening");
              if (this.initialHistory && this.initialHistory.length > 0) {
                this.ws?.send(JSON.stringify({ historyContext: this.initialHistory }));
              }
              return;
            }

            if (data.error) {
              console.warn("Live API returned error payload:", data.error);
              if (!resolved) {
                resolved = true;
                clearTimeout(connectTimeout);
              }
              this.startContinuousVoiceFallback();
              return;
            }

            const message: LiveServerMessage = data.message;
            if (!message) return;

            // Audio Output & Text
            const serverContent: any = message.serverContent;
            const parts = serverContent?.modelTurn?.parts;
            if (parts && parts.length > 0) {
              for (const part of parts) {
                if (part.inlineData?.data) {
                  this.onStateChange("speaking");
                  this.playAudioChunk(part.inlineData.data);
                }
                if (part.text) {
                  this.queueLiveCaptionChunk(part.text);
                }
              }
            }
            if (serverContent?.inputTranscription?.text) {
              this.onMessage("user", serverContent.inputTranscription.text);
            }
            if (serverContent?.outputTranscription?.text) {
              this.queueLiveCaptionChunk(serverContent.outputTranscription.text);
            }

            if (serverContent?.turnComplete) {
              const flushDelay = this.playbackContext
                ? Math.max(50, Math.min(2500, (this.nextPlayTime - this.playbackContext.currentTime) * 1000))
                : 50;
              const id = window.setTimeout(() => this.flushLiveTurnMessage(), flushDelay);
              this.captionTimers.push(id);
            }

            // Interruption
            if (message.serverContent?.interrupted) {
              this.clearCaptionTimers();
              this.flushLiveTurnMessage();
              this.stopPlayback();
              this.onStateChange("listening");
            }

            // Function Call handling
            const functionCalls = message.toolCall?.functionCalls;
            if (functionCalls && functionCalls.length > 0) {
              for (const call of functionCalls) {
                if (call.name === "executeBrowserAction") {
                  const args = call.args as any;
                  const deviceActionTypes = ["torch_on", "torch_off", "battery", "vibrate", "fullscreen", "location", "device_panel"];
                  if (deviceActionTypes.includes(args.actionType)) {
                    this.onDeviceAction(args.actionType, args.query);
                  } else if (["whatsapp", "call", "dialer", "sms", "youtube", "spotify", "maps", "camera", "calculator", "contacts", "settings"].includes(args.actionType)) {
                    const appTypeMap: Record<string, string> = {
                      whatsapp: "whatsapp",
                      call: "dialer",
                      dialer: "dialer",
                      sms: "sms",
                      youtube: "youtube",
                      spotify: "spotify",
                      maps: "maps",
                      camera: "camera",
                      calculator: "calculator",
                      contacts: "contacts",
                      settings: "settings",
                    };
                    const targetApp = appTypeMap[args.actionType] || "grid";
                    const cleanPhone = (args.target || '').replace(/[\s-]/g, "");
                    this.onAppCommand(targetApp, {
                      phone: cleanPhone || args.query,
                      message: args.query,
                      query: args.query
                    });
                  } else if (args.query) {
                    this.onAppCommand("grid", { appName: args.query });
                  }
                  
                  if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                    this.ws.send(JSON.stringify({
                      commandResponse: {
                        functionResponses: [{
                          name: call.name,
                          id: call.id,
                          response: { result: "Action executed successfully." }
                        }]
                      }
                    }));
                  }
                }
              }
            }
          } catch (e) {
            console.error("Error parsing WebSocket message:", e);
          }
        };

        this.ws.onclose = () => {
          console.log("Live WebSocket connection closed");
          if (this.isSessionRunning && !this.isUsingFallback) {
            this.startContinuousVoiceFallback();
          }
        };

        this.ws.onerror = (err) => {
          console.warn("WebSocket connection error occurred, switching to reliable speech fallback:", err);
          if (!resolved) {
            resolved = true;
            clearTimeout(connectTimeout);
          }
          if (this.isSessionRunning) {
            this.startContinuousVoiceFallback();
          }
        };
      } catch (err) {
        if (!resolved) {
          resolved = true;
          clearTimeout(connectTimeout);
        }
        reject(err);
      }
    });
  }

  // Robust, Hands-free Continuous Speech Recognition + Gemini Flash 3.7 + TTS Fallback
  private startContinuousVoiceFallback() {
    if (!this.isSessionRunning || this.isUsingFallback) return;
    this.isUsingFallback = true;
    console.log("Switching to Continuous Voice Recognition mode...");

    // Clean up WS if open
    if (this.ws) {
      try {
        this.ws.onclose = null;
        this.ws.onerror = null;
        this.ws.close();
      } catch {}
      this.ws = null;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Web Speech Recognition not supported in this browser.");
      this.onError("Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.");
      this.stop();
      return;
    }

    try {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = false;
      this.recognition.lang = getLanguageOption(this.language).speechLang;

      this.recognition.onstart = () => {
        if (!this.isProcessingVoice) {
          this.onStateChange("listening");
        }
      };

      this.recognition.onresult = async (event: any) => {
        if (this.isProcessingVoice || !this.isSessionRunning) return;
        
        const lastIndex = event.results.length - 1;
        const result = event.results[lastIndex];
        if (result && result[0]) {
          const transcript = result[0].transcript.trim();
          if (transcript) {
            await this.handleVoiceInput(transcript);
          }
        }
      };

      this.recognition.onerror = (e: any) => {
        console.warn("Speech recognition notice:", e?.error);
        if (e?.error === "not-allowed") {
          this.onError("Microphone permission denied.");
          this.stop();
        }
      };

      this.recognition.onend = () => {
        // Auto-restart recognition if session is active and not currently speaking
        if (this.isSessionRunning && this.isUsingFallback && !this.isProcessingVoice) {
          try {
            this.recognition.start();
          } catch {}
        }
      };

      this.recognition.start();
      this.onStateChange("listening");
    } catch (e) {
      console.error("Failed to start Speech Recognition:", e);
      this.onStateChange("listening");
    }
  }

  private async handleVoiceInput(transcript: string) {
    if (!transcript || this.isProcessingVoice) return;
    this.isProcessingVoice = true;

    // Pause recognition while Anya is processing & speaking
    try {
      this.recognition?.stop();
    } catch {}

    this.onMessage("user", transcript);
    this.initialHistory = [...this.initialHistory, { sender: "user", text: transcript }];
    this.onStateChange("processing");

    try {
      // 1. Check for command triggers
      const cmd = processCommand(transcript);
      let replyText = "";

      if (cmd.isBrowserAction) {
        if (cmd.deviceAction) {
          this.onDeviceAction(cmd.deviceAction);
          this.onStateChange("idle");
          this.isProcessingVoice = false;
          this.resumeListening();
          return;
        } else {
          replyText = cmd.action;
          this.initialHistory = [...this.initialHistory, { sender: "anya", text: replyText }];

          if (cmd.appType) {
            this.onAppCommand(cmd.appType, cmd.appParams);
          } else if (cmd.url) {
            this.onCommand(cmd.url);
          }
        }
      } else {
        // 2. Call Gemini brain with active language and up-to-date history
        replyText = await getAnyaResponse(transcript, this.initialHistory, {
          language: this.language,
          voiceName: this.voiceName,
        });
        this.initialHistory = [...this.initialHistory, { sender: "anya", text: replyText }];
      }

      // 3. Emit caption synced to audio start so text writes as Siya speaks
      if (!this.isMuted && replyText) {
        const audioBase64 = await getAnyaAudio(replyText, this.voiceName);
        if (audioBase64 && !this.isMuted) {
          let emitted = false;
          this.onStateChange("speaking");
          await playPCM(audioBase64, (durationSeconds) => {
            emitted = true;
            this.onMessage("anya", replyText);
            this.onSpeakStart(replyText, durationSeconds);
          });
          if (!emitted) {
            this.onMessage("anya", replyText);
          }
          this.onSpeakEnd(replyText);
        } else {
          this.onMessage("anya", replyText);
          this.onSpeakEnd(replyText);
        }
      } else if (replyText) {
        this.onMessage("anya", replyText);
        this.onSpeakEnd(replyText);
      }
    } catch (err) {
      console.error("Error processing voice conversation:", err);
    } finally {
      this.isProcessingVoice = false;
      this.resumeListening();
    }
  }

  private resumeListening() {
    if (!this.isSessionRunning) return;
    this.onStateChange("listening");
    if (this.isUsingFallback && this.recognition) {
      try {
        this.recognition.start();
      } catch {}
    }
  }

  private playAudioChunk(base64Data: string) {
    if (!this.playbackContext || this.isMuted) return;
    
    try {
      const cleanedBase64 = base64Data.replace(/[^A-Za-z0-9+/=]/g, "");
      const binaryString = atob(cleanedBase64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      const sampleCount = Math.floor(len / 2);
      if (sampleCount <= 0) return;

      const buffer = new Int16Array(sampleCount);
      const dataView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      for (let i = 0; i < sampleCount; i++) {
        buffer[i] = dataView.getInt16(i * 2, true);
      }
      
      const audioBuffer = this.playbackContext.createBuffer(1, buffer.length, 24000);
      const channelData = audioBuffer.getChannelData(0);
      for (let i = 0; i < buffer.length; i++) {
        channelData[i] = buffer[i] / 32768.0;
      }
      
      const source = this.playbackContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.playbackContext.destination);
      
      const currentTime = this.playbackContext.currentTime;
      if (this.nextPlayTime < currentTime) {
        this.nextPlayTime = currentTime;
      }
      
      source.start(this.nextPlayTime);
      this.nextPlayTime += audioBuffer.duration;
      this.isPlaying = true;
      
      source.onended = () => {
        if (this.playbackContext && this.playbackContext.currentTime >= this.nextPlayTime - 0.1) {
          this.isPlaying = false;
          this.onStateChange("listening");
        }
      };
    } catch (e) {
      console.error("Error playing audio chunk:", e);
    }
  }

  private stopPlayback() {
    if (this.playbackContext) {
      try {
        this.playbackContext.close();
      } catch (e) {
        console.error("Error closing playback context:", e);
      }
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.playbackContext = new AudioContextClass();
      this.nextPlayTime = this.playbackContext.currentTime;
      this.isPlaying = false;
    }
  }

  private closePlayback() {
    if (this.playbackContext) {
      try {
        this.playbackContext.close();
      } catch (e) {
        console.error("Error closing playback context on teardown:", e);
      }
      this.playbackContext = null;
      this.isPlaying = false;
    }
  }

  stop() {
    this.isSessionRunning = false;
    this.isProcessingVoice = false;
    this.clearCaptionTimers();
    this.liveTurnText = "";
    this.liveTurnHasStarted = false;

    if (this.recognition) {
      try {
        this.recognition.onstart = null;
        this.recognition.onresult = null;
        this.recognition.onerror = null;
        this.recognition.onend = null;
        this.recognition.stop();
      } catch {}
      this.recognition = null;
    }

    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(t => t.stop());
      this.mediaStream = null;
    }
    if (this.audioContext) {
      try {
        this.audioContext.close();
      } catch (e) {
        console.error("Error closing input audio context:", e);
      }
      this.audioContext = null;
    }
    this.closePlayback();
    
    if (this.ws) {
      try {
        this.ws.onclose = null;
        this.ws.onerror = null;
        if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
          this.ws.close();
        }
      } catch {}
      this.ws = null;
    }
    
    this.onStateChange("idle");
  }

  sendText(text: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ text }));
    } else {
      this.handleVoiceInput(text);
    }
  }
}
