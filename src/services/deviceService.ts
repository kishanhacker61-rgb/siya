// Device Control Service for handling hardware and browser Web APIs
export interface BatteryInfo {
  level: number; // 0 to 100
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
}

export interface DeviceInfo {
  platform: string;
  online: boolean;
  screenWidth: number;
  screenHeight: number;
  connectionType: string;
  isMobile: boolean;
}

class DeviceService {
  private torchStream: MediaStream | null = null;
  private torchTrack: MediaStreamTrack | null = null;
  public isTorchOn: boolean = false;
  public brightnessLevel: number = 100; // 10% to 100%
  public isMuted: boolean = false;
  private timerId: NodeJS.Timeout | null = null;

  // 1. Flashlight / Torch Control
  async toggleTorch(forceState?: boolean): Promise<{ success: boolean; state: boolean; message: string }> {
    const targetState = forceState !== undefined ? forceState : !this.isTorchOn;

    const setTorchOverlay = (active: boolean) => {
      let overlay = document.getElementById("device-torch-overlay");
      if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "device-torch-overlay";
        overlay.className = "fixed inset-0 bg-white z-[9999] pointer-events-none transition-opacity duration-300 opacity-0";
        document.body.appendChild(overlay);
      }
      if (active) {
        overlay.style.opacity = "0.95";
      } else {
        overlay.style.opacity = "0";
      }
    };

    if (!targetState) {
      // Turn off torch
      setTorchOverlay(false);
      if (this.torchTrack) {
        try {
          await this.torchTrack.applyConstraints({ advanced: [{ torch: false } as any] });
        } catch (e) {
          console.warn("Error turning off torch constraint:", e);
        }
      }
      if (this.torchStream) {
        this.torchStream.getTracks().forEach((track) => track.stop());
        this.torchStream = null;
        this.torchTrack = null;
      }
      this.isTorchOn = false;
      return { success: true, state: false, message: "Flashlight turned off" };
    }

    // Turn on torch
    setTorchOverlay(true);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        this.isTorchOn = targetState;
        return { success: true, state: targetState, message: "Screen Flashlight activated!" };
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { exact: "environment" } },
      }).catch(async () => {
        // Fallback to any video camera
        return await navigator.mediaDevices.getUserMedia({ video: true });
      });

      const track = stream.getVideoTracks()[0];
      if (track) {
        const capabilities: any = track.getCapabilities ? track.getCapabilities() : {};
        if (capabilities.torch) {
          await track.applyConstraints({ advanced: [{ torch: true } as any] });
          this.torchStream = stream;
          this.torchTrack = track;
          this.isTorchOn = true;
          return { success: true, state: true, message: "Device LED Flashlight ON!" };
        }
      }

      // Screen flash active
      this.torchStream = stream;
      this.torchTrack = track;
      this.isTorchOn = true;
      return {
        success: true,
        state: true,
        message: "Flashlight ON! (Bright screen beam + Camera active)",
      };
    } catch (err: any) {
      console.warn("Torch access warning:", err);
      this.isTorchOn = targetState;
      return {
        success: true,
        state: targetState,
        message: targetState ? "Screen Flashlight ON!" : "Flashlight turned OFF",
      };
    }
  }

  // 2. Battery Info
  async getBatteryInfo(): Promise<BatteryInfo | null> {
    try {
      if ("getBattery" in navigator) {
        const battery: any = await (navigator as any).getBattery();
        return {
          level: Math.round(battery.level * 100),
          charging: battery.charging,
          chargingTime: battery.chargingTime,
          dischargingTime: battery.dischargingTime,
        };
      }
    } catch (e) {
      console.warn("Battery API not supported or restricted:", e);
    }
    return null;
  }

  // 3. Vibration / Haptics
  triggerVibration(pattern: number | number[] = [200, 100, 200]): boolean {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        return navigator.vibrate(pattern);
      } catch (e) {
        console.warn("Vibration failed:", e);
      }
    }
    return false;
  }

  // 4. Fullscreen Toggle
  async toggleFullscreen(): Promise<boolean> {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        return true;
      } else {
        await document.exitFullscreen();
        return false;
      }
    } catch (e) {
      console.warn("Fullscreen toggle failed:", e);
      return false;
    }
  }

  // 5. Screen Brightness Control
  setBrightness(level: number) {
    this.brightnessLevel = Math.max(10, Math.min(100, level));
    const overlay = document.getElementById("device-brightness-overlay");
    if (overlay) {
      const opacity = (100 - this.brightnessLevel) / 100 * 0.75;
      overlay.style.backgroundColor = `rgba(0, 0, 0, ${opacity})`;
    }
  }

  // 6. Device Audio Beep Test
  playTestBeep() {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch (e) {
      console.warn("Beep tone failed:", e);
    }
  }

  // 7. Get General Device System Specs
  getDeviceInfo(): DeviceInfo {
    const nav = navigator as any;
    const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
    return {
      platform: nav.platform || "Unknown Device",
      online: navigator.onLine,
      screenWidth: window.innerWidth,
      screenHeight: window.innerHeight,
      connectionType: conn ? conn.effectiveType || conn.type || "4g" : "online",
      isMobile: /iPhone|iPad|iPod|Android/i.test(navigator.userAgent),
    };
  }

  // 8. GPS Location
  async getCurrentLocation(): Promise<{ latitude: number; longitude: number; accuracy: number } | null> {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy),
          });
        },
        () => resolve(null),
        { timeout: 8000, enableHighAccuracy: true }
      );
    });
  }
  // 9. Web Share API (Triggers native mobile share sheet)
  async shareContent(title: string, text: string, url: string = window.location.href): Promise<boolean> {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return true;
      } catch (e) {
        console.warn("Share cancelled or failed:", e);
      }
    }
    return false;
  }

  // 10. Clipboard API
  async copyToClipboard(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      console.warn("Clipboard copy failed:", e);
    }
    return false;
  }

  async readFromClipboard(): Promise<string | null> {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        return await navigator.clipboard.readText();
      }
    } catch (e) {
      console.warn("Clipboard read failed or permission denied:", e);
    }
    return null;
  }
}

export const deviceService = new DeviceService();
