import { AssistantLanguageId, AssistantVoiceId } from "../config/assistantConfig";

export function resetSiyaSession() {
  // History is managed by client state and passed on each request.
}
export const resetAnyaSession = resetSiyaSession;
export const resetSyaSession = resetSiyaSession;

export interface ChatRequestOptions {
  language?: AssistantLanguageId;
  voiceName?: AssistantVoiceId;
}

export async function getSiyaResponse(
  prompt: string,
  history: { sender: "user" | "anya"; text: string }[] = [],
  options: ChatRequestOptions = {}
): Promise<string> {
  try {
    const response = await fetch("/api/anya/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt,
        history,
        language: options.language || "auto",
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.text || "I am right here with you. Could you please say that again?";
  } catch (error) {
    console.error("Siya chat proxy error:", error);
    if (options.language === "bhojpuri") {
      return "Maaf kari, abhi thoda network me dikkat aa gail ba. Ek minute baad phir se boliye na!";
    }
    if (options.language === "hindi") {
      return "माफ़ कीजिए, अभी मुझे जवाब देने में थोड़ी दिक्कत हो रही है। कृपया एक बार फिर कोशिश कीजिए।";
    }
    return "Sorry, I had a quick hiccup reaching my voice service. Please try again in a moment!";
  }
}
export const getAnyaResponse = getSiyaResponse;
export const getSyaResponse = getSiyaResponse;

export async function getSiyaAudio(
  text: string,
  voiceName: AssistantVoiceId = "Kore"
): Promise<string | null> {
  try {
    const response = await fetch("/api/anya/tts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text, voiceName }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.audio || null;
  } catch (error) {
    console.error("Siya TTS proxy error:", error);
    return null;
  }
}
export const getAnyaAudio = getSiyaAudio;
export const getSyaAudio = getSiyaAudio;
