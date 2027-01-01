export type AssistantLanguageId =
  | "auto"
  | "bhojpuri"
  | "hindi"
  | "hinglish"
  | "english-in"
  | "gujarati"
  | "marathi"
  | "bengali"
  | "punjabi"
  | "tamil"
  | "telugu"
  | "kannada"
  | "malayalam"
  | "urdu"
  | "arabic"
  | "spanish"
  | "french"
  | "german"
  | "japanese"
  | "korean"
  | "russian";

export type AssistantVoiceId = "Kore" | "Aoede" | "Leda" | "Zephyr";

export interface LanguageOption {
  id: AssistantLanguageId;
  label: string;
  nativeLabel: string;
  speechLang: string;
  instruction: string;
}

export interface VoiceOption {
  id: AssistantVoiceId;
  label: string;
  subtitle: string;
}

export const ASSISTANT_LANGUAGES: LanguageOption[] = [
  {
    id: "auto",
    label: "Auto",
    nativeLabel: "Auto-detect",
    speechLang: "hi-IN",
    instruction: "Automatically detect the user's language (Hindi, Bhojpuri, Hinglish, English, Gujarati, Marathi, etc.) and reply naturally in the same language.",
  },
  {
    id: "bhojpuri",
    label: "Bhojpuri",
    nativeLabel: "भोजपुरी",
    speechLang: "hi-IN",
    instruction: "Respond in sweet, natural, authentic Bhojpuri (भोजपुरी) using warm expressions like 'Ka haal ba', 'rauaar', 'sab theek ba'. Keep app names and technical words clear.",
  },
  {
    id: "hindi",
    label: "Hindi",
    nativeLabel: "हिन्दी",
    speechLang: "hi-IN",
    instruction: "Respond in natural, warm, conversational Hindi (Devanagari script is welcome, easy to read and pronounce). Keep common English tech words natural.",
  },
  {
    id: "hinglish",
    label: "Hinglish",
    nativeLabel: "Hinglish",
    speechLang: "en-IN",
    instruction: "Respond in friendly, natural Hinglish (Roman Hindi mixed smoothly with everyday English).",
  },
  {
    id: "english-in",
    label: "English",
    nativeLabel: "English (India)",
    speechLang: "en-IN",
    instruction: "Respond in clear, warm, friendly natural English.",
  },
  {
    id: "gujarati",
    label: "Gujarati",
    nativeLabel: "ગુજરાતી",
    speechLang: "gu-IN",
    instruction: "Respond in warm, natural, fluent Gujarati.",
  },
  {
    id: "marathi",
    label: "Marathi",
    nativeLabel: "मराठी",
    speechLang: "mr-IN",
    instruction: "Respond in warm, natural, fluent Marathi.",
  },
  {
    id: "bengali",
    label: "Bengali",
    nativeLabel: "বাংলা",
    speechLang: "bn-IN",
    instruction: "Respond in warm, natural, fluent Bengali.",
  },
  {
    id: "punjabi",
    label: "Punjabi",
    nativeLabel: "ਪੰਜਾਬੀ",
    speechLang: "pa-IN",
    instruction: "Respond in warm, natural, fluent Punjabi.",
  },
  {
    id: "tamil",
    label: "Tamil",
    nativeLabel: "தமிழ்",
    speechLang: "ta-IN",
    instruction: "Respond in warm, natural, fluent Tamil.",
  },
  {
    id: "telugu",
    label: "Telugu",
    nativeLabel: "తెలుగు",
    speechLang: "te-IN",
    instruction: "Respond in warm, natural, fluent Telugu.",
  },
  {
    id: "kannada",
    label: "Kannada",
    nativeLabel: "ಕನ್ನಡ",
    speechLang: "kn-IN",
    instruction: "Respond in warm, natural, fluent Kannada.",
  },
  {
    id: "malayalam",
    label: "Malayalam",
    nativeLabel: "മലയാളം",
    speechLang: "ml-IN",
    instruction: "Respond in warm, natural, fluent Malayalam.",
  },
  {
    id: "urdu",
    label: "Urdu",
    nativeLabel: "اردو",
    speechLang: "ur-IN",
    instruction: "Respond in polite, warm, natural Urdu.",
  },
  {
    id: "arabic",
    label: "Arabic",
    nativeLabel: "العربية",
    speechLang: "ar-SA",
    instruction: "Respond in clear, polite, natural Arabic.",
  },
  {
    id: "spanish",
    label: "Spanish",
    nativeLabel: "Español",
    speechLang: "es-ES",
    instruction: "Respond in warm, natural Spanish.",
  },
  {
    id: "french",
    label: "French",
    nativeLabel: "Français",
    speechLang: "fr-FR",
    instruction: "Respond in warm, natural French.",
  },
  {
    id: "german",
    label: "German",
    nativeLabel: "Deutsch",
    speechLang: "de-DE",
    instruction: "Respond in warm, natural German.",
  },
  {
    id: "japanese",
    label: "Japanese",
    nativeLabel: "日本語",
    speechLang: "ja-JP",
    instruction: "Respond in polite, natural Japanese.",
  },
  {
    id: "korean",
    label: "Korean",
    nativeLabel: "한국어",
    speechLang: "ko-KR",
    instruction: "Respond in polite, natural Korean.",
  },
  {
    id: "russian",
    label: "Russian",
    nativeLabel: "Русский",
    speechLang: "ru-RU",
    instruction: "Respond in warm, natural Russian.",
  },
];

export const ASSISTANT_VOICES: VoiceOption[] = [
  { id: "Kore", label: "Kore", subtitle: "Sweet & warm (default)" },
  { id: "Aoede", label: "Aoede", subtitle: "Expressive & smooth" },
  { id: "Leda", label: "Leda", subtitle: "Youthful & gentle" },
  { id: "Zephyr", label: "Zephyr", subtitle: "Bright & cheerful" },
];

export const LANGUAGE_STORAGE_KEY = "siya_preferred_language";
export const VOICE_STORAGE_KEY = "siya_preferred_voice";

export function getLanguageOption(id: string | null | undefined): LanguageOption {
  return ASSISTANT_LANGUAGES.find((l) => l.id === id) || ASSISTANT_LANGUAGES[0];
}

export function getVoiceOption(id: string | null | undefined): VoiceOption {
  return ASSISTANT_VOICES.find((v) => v.id === id) || ASSISTANT_VOICES[0];
}

export const QUICK_PROMPT_SUGGESTIONS = [
  { label: "Ka haal ba?", prompt: "Ka haal ba, Siya?" },
  { label: "Hindi me baat karo", prompt: "Hindi mein baat karo" },
  { label: "Check battery", prompt: "Check battery" },
  { label: "Dark mode", prompt: "Dark mode on karo" },
];
