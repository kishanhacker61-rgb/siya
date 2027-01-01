export type ThemeMode = "auto" | "system" | "light" | "dark";
export type EffectiveTheme = "light" | "dark";

export interface ThemeScheduleConfig {
  mode: ThemeMode;
  dayStartTime: string; // e.g. "06:00" (24-hour format HH:mm)
  nightStartTime: string; // e.g. "18:30" (24-hour format HH:mm)
}

export interface ThemeStateInfo {
  mode: ThemeMode;
  effectiveTheme: EffectiveTheme;
  dayStartTime: string;
  nightStartTime: string;
  systemPrefersDark: boolean;
  isDaytime: boolean;
  nextTransitionText: string;
  formattedLocalTime: string;
}

const STORAGE_KEY_MODE = "anya_theme_mode";
const STORAGE_KEY_DAY_START = "anya_theme_day_start";
const STORAGE_KEY_NIGHT_START = "anya_theme_night_start";

const DEFAULT_DAY_START = "06:30";
const DEFAULT_NIGHT_START = "18:30";

class ThemeSchedulerService {
  private mode: ThemeMode = "dark";
  private dayStartTime: string = DEFAULT_DAY_START;
  private nightStartTime: string = DEFAULT_NIGHT_START;
  private listeners: Set<(state: ThemeStateInfo) => void> = new Set();
  private timerId: number | null = null;
  private mediaQueryList: MediaQueryList | null = null;

  constructor() {
    this.loadFromStorage();
    this.initSystemListener();
    this.startSchedulerTicker();
    this.applyToDOM();
  }

  private loadFromStorage() {
    if (typeof window === "undefined") return;
    const savedMode = localStorage.getItem(STORAGE_KEY_MODE) as ThemeMode;
    if (savedMode && ["auto", "system", "light", "dark"].includes(savedMode)) {
      this.mode = savedMode;
    } else {
      this.mode = "dark";
    }

    const savedDay = localStorage.getItem(STORAGE_KEY_DAY_START);
    if (savedDay && /^([01]\d|2[0-3]):([0-5]\d)$/.test(savedDay)) {
      this.dayStartTime = savedDay;
    }

    const savedNight = localStorage.getItem(STORAGE_KEY_NIGHT_START);
    if (savedNight && /^([01]\d|2[0-3]):([0-5]\d)$/.test(savedNight)) {
      this.nightStartTime = savedNight;
    }
  }

  private initSystemListener() {
    if (typeof window === "undefined" || !window.matchMedia) return;
    this.mediaQueryList = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => {
      if (this.mode === "system") {
        this.applyToDOM();
        this.notifyListeners();
      }
    };

    if (this.mediaQueryList.addEventListener) {
      this.mediaQueryList.addEventListener("change", handler);
    } else if ((this.mediaQueryList as any).addListener) {
      (this.mediaQueryList as any).addListener(handler);
    }
  }

  private startSchedulerTicker() {
    if (typeof window === "undefined") return;
    // Check every 10 seconds for smooth transitions
    this.timerId = window.setInterval(() => {
      this.applyToDOM();
      this.notifyListeners();
    }, 10000);
  }

  public getSystemPrefersDark(): boolean {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  private parseTimeToMinutes(timeStr: string): number {
    const [h, m] = timeStr.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  public isCurrentlyDaytime(): boolean {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const dayStartMinutes = this.parseTimeToMinutes(this.dayStartTime);
    const nightStartMinutes = this.parseTimeToMinutes(this.nightStartTime);

    if (dayStartMinutes < nightStartMinutes) {
      // Normal daytime window (e.g. 06:30 to 18:30)
      return currentMinutes >= dayStartMinutes && currentMinutes < nightStartMinutes;
    } else {
      // Overnight daytime window (e.g. 18:30 to 06:30 invert)
      return currentMinutes >= dayStartMinutes || currentMinutes < nightStartMinutes;
    }
  }

  public getEffectiveTheme(): EffectiveTheme {
    if (this.mode === "dark") return "dark";
    if (this.mode === "light") return "light";
    if (this.mode === "system") {
      return this.getSystemPrefersDark() ? "dark" : "light";
    }
    // Auto mode -> day is light, night is dark
    return this.isCurrentlyDaytime() ? "light" : "dark";
  }

  private formatTime12H(timeStr: string): string {
    const [h, m] = timeStr.split(":").map(Number);
    const period = (h || 0) >= 12 ? "PM" : "AM";
    const hour12 = (h || 0) % 12 || 12;
    const minStr = (m || 0).toString().padStart(2, "0");
    return `${hour12}:${minStr} ${period}`;
  }

  public getNextTransitionText(): string {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const currentSecs = now.getSeconds();
    const isDay = this.isCurrentlyDaytime();

    if (this.mode === "dark") return "Manual Dark Mode lock active";
    if (this.mode === "light") return "Manual Light Mode lock active";
    if (this.mode === "system") {
      return `Synced with OS (${this.getSystemPrefersDark() ? "Dark" : "Light"})`;
    }

    // Auto schedule calculation
    const targetTimeStr = isDay ? this.nightStartTime : this.dayStartTime;
    const targetLabel = isDay ? "Dark" : "Light";
    const targetMinutes = this.parseTimeToMinutes(targetTimeStr);

    let diffMinutes = targetMinutes - currentMinutes;
    if (diffMinutes <= 0) {
      diffMinutes += 24 * 60; // next day
    }

    const hoursLeft = Math.floor(diffMinutes / 60);
    const minsLeft = diffMinutes % 60;
    const timeRemainingStr = hoursLeft > 0 ? `${hoursLeft}h ${minsLeft}m` : `${minsLeft}m`;

    return `Switches to ${targetLabel} at ${this.formatTime12H(targetTimeStr)} (in ${timeRemainingStr})`;
  }

  public getStateInfo(): ThemeStateInfo {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const period = hours >= 12 ? "PM" : "AM";
    const hour12 = hours % 12 || 12;
    const formattedLocalTime = `${hour12}:${minutes.toString().padStart(2, "0")} ${period}`;

    return {
      mode: this.mode,
      effectiveTheme: this.getEffectiveTheme(),
      dayStartTime: this.dayStartTime,
      nightStartTime: this.nightStartTime,
      systemPrefersDark: this.getSystemPrefersDark(),
      isDaytime: this.isCurrentlyDaytime(),
      nextTransitionText: this.getNextTransitionText(),
      formattedLocalTime,
    };
  }

  public setMode(newMode: ThemeMode) {
    this.mode = newMode;
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY_MODE, newMode);
    }
    this.applyToDOM();
    this.notifyListeners();
  }

  public setScheduleTimes(dayStart: string, nightStart: string) {
    if (/^([01]\d|2[0-3]):([0-5]\d)$/.test(dayStart)) {
      this.dayStartTime = dayStart;
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY_DAY_START, dayStart);
      }
    }
    if (/^([01]\d|2[0-3]):([0-5]\d)$/.test(nightStart)) {
      this.nightStartTime = nightStart;
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY_NIGHT_START, nightStart);
      }
    }
    this.applyToDOM();
    this.notifyListeners();
  }

  public applyToDOM() {
    if (typeof document === "undefined") return;
    const effective = this.getEffectiveTheme();
    const root = document.documentElement;

    if (effective === "dark") {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
      root.setAttribute("data-theme", "dark");
    } else {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
      root.setAttribute("data-theme", "light");
    }
  }

  public subscribe(listener: (state: ThemeStateInfo) => void): () => void {
    this.listeners.add(listener);
    listener(this.getStateInfo());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    const state = this.getStateInfo();
    this.listeners.forEach((fn) => {
      try {
        fn(state);
      } catch (err) {
        console.error("Theme listener error:", err);
      }
    });
  }
}

export const themeScheduler = new ThemeSchedulerService();
