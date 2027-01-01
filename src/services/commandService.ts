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

export function processCommand(command: string): {
  action: string;
  url?: string;
  isBrowserAction: boolean;
  deviceAction?: string;
  appType?: DeviceAppType;
  appParams?: any;
} {
  const lowerCmd = command.toLowerCase().trim();

  // 0. Theme & Dark/Light Mode Scheduler Commands
  if (/\b(dark mode|dark theme|night mode|kali theme|dark karo|enable dark)\b/i.test(lowerCmd)) {
    return {
      action: "Switched interface to Dark Mode 🌙",
      isBrowserAction: true,
      deviceAction: "set_theme_dark",
    };
  }
  if (/\b(light mode|light theme|day mode|safed theme|light karo|enable light)\b/i.test(lowerCmd)) {
    return {
      action: "Switched interface to Light Mode ☀️",
      isBrowserAction: true,
      deviceAction: "set_theme_light",
    };
  }
  if (/\b(auto theme|automatic theme|auto mode|theme scheduler|schedule theme|time theme|solar theme|auto dark light)\b/i.test(lowerCmd)) {
    return {
      action: "Activated Automatic Theme Scheduler based on local sunrise & sunset times ⏳",
      isBrowserAction: true,
      deviceAction: "set_theme_auto",
    };
  }
  if (/\b(system theme|system mode|os theme|match system|device theme)\b/i.test(lowerCmd)) {
    return {
      action: "Synced interface theme with your System / OS settings 💻",
      isBrowserAction: true,
      deviceAction: "set_theme_system",
    };
  }

  // Hardware / Visualizer Commands
  if (/\b(visualizer|visualiser|orb animation|center animation)\b/i.test(lowerCmd) || (/\bstyle\b/i.test(lowerCmd) && /\b(orb|reactor|vortex|matrix|equalizer)\b/i.test(lowerCmd))) {
    if (/\b(neon|quantum|cyber|plasma)\b/i.test(lowerCmd)) {
      return {
        action: "Switched visualizer style to Quantum Neon Reactor ⚡",
        isBrowserAction: true,
        deviceAction: "set_visualizer_quantum-neon",
      };
    }
    if (/\b(aurora|vortex|nebula|cosmic|galaxy)\b/i.test(lowerCmd)) {
      return {
        action: "Switched visualizer style to Aurora Nebula Vortex 🌌",
        isBrowserAction: true,
        deviceAction: "set_visualizer_aurora-vortex",
      };
    }
    if (/\b(matrix|particle|neural|mesh|3d)\b/i.test(lowerCmd)) {
      return {
        action: "Switched visualizer style to Neural Particle Matrix 🕸️",
        isBrowserAction: true,
        deviceAction: "set_visualizer_particle-matrix",
      };
    }
    if (/\b(sphere|orb|globe|plasma|wave|neon|3d|default)\b/i.test(lowerCmd)) {
      return {
        action: "Switched visualizer to 3D Neon Plasma Wave Sphere 🌐",
        isBrowserAction: true,
        deviceAction: "set_visualizer_crystal-orb",
      };
    }
    return {
      action: "Opening Device Control Hub to switch visualizer styles...",
      isBrowserAction: true,
      deviceAction: "device_panel",
    };
  }

  if (/\b(torch|flashlight|light)\s*(on|chalu|jalao|turn on|open|enable)\b/i.test(lowerCmd)) {
    return {
      action: "Torch / Flashlight turned ON!",
      isBrowserAction: true,
      deviceAction: "torch_on"
    };
  }
  if (/\b(torch|flashlight|light)\s*(off|band|bujhao|turn off|close|disable)\b/i.test(lowerCmd)) {
    return {
      action: "Torch / Flashlight turned OFF!",
      isBrowserAction: true,
      deviceAction: "torch_off"
    };
  }
  if (/\b(vibrate|vibration|haptic)\b/i.test(lowerCmd)) {
    return {
      action: "Vibrating device...",
      isBrowserAction: true,
      deviceAction: "vibrate"
    };
  }
  if (/\b(battery|charge|charging|kitni battery)\b/i.test(lowerCmd)) {
    return {
      action: "Checking device battery status...",
      isBrowserAction: true,
      deviceAction: "battery"
    };
  }
  if (/\b(fullscreen|full screen|screen badi karo)\b/i.test(lowerCmd)) {
    return {
      action: "Toggling Fullscreen Mode...",
      isBrowserAction: true,
      deviceAction: "fullscreen"
    };
  }
  if (/\b(camera|photo|selfie)\s*(kholo|open|chalu|start|preview)?\b/i.test(lowerCmd) && (lowerCmd.includes("camera") || lowerCmd.includes("photo") || lowerCmd.includes("selfie")) && !lowerCmd.includes("whatsapp")) {
    return {
      action: "Okay, opening Camera.",
      isBrowserAction: true,
      appType: "camera"
    };
  }
  if (/\b(location|my location|gps|kahan hu)\b/i.test(lowerCmd) && !lowerCmd.includes("navigate") && !lowerCmd.includes("directions")) {
    return {
      action: "Fetching device location coordinates...",
      isBrowserAction: true,
      deviceAction: "location"
    };
  }

  // 1. WhatsApp Match & Open
  if (/\b(open whatsapp|whatsapp open|whatsapp kholo|whatsapp chalao|whatsapp app)\b/i.test(lowerCmd)) {
    return {
      action: "Okay, opening WhatsApp.",
      isBrowserAction: true,
      appType: "whatsapp"
    };
  }

  const waMatch = lowerCmd.match(/(?:whatsapp|message|msg).*?(\+?\d[\d\s-]{7,})\s+(?:saying|message|bhejo|sends|send|with|ko|bolna)\s+(.+)$/i) ||
                  lowerCmd.match(/(?:send|bhejo)\s+(?:whatsapp|message)\s+(?:to\s+)?(\+?\d[\d\s-]{7,})\s+(?:saying|message|txt|text|bolkar)\s+(.+)$/i) ||
                  lowerCmd.match(/^send\s+a\s+whatsapp\s+message\s+to\s+([\d\+\s]+)\s+saying\s+(.+)$/i);
                  
  if (waMatch) {
    let number = waMatch[1].replace(/[\s-]/g, "");
    if (number.length === 10 && /^\d+$/.test(number)) {
      number = "91" + number;
    }
    const message = waMatch[2].trim();
    return {
      action: `Okay, opening WhatsApp chat with ${number}. (Note: Message will be prepared for confirmation)`,
      isBrowserAction: true,
      appType: "whatsapp",
      appParams: { phone: number, message }
    };
  }
  
  const waSimpleMatch = lowerCmd.match(/(?:whatsapp|msg|send)\s+(?:to\s+)?(\+?\d[\d\s-]{7,})/i);
  if (waSimpleMatch && lowerCmd.includes("whatsapp")) {
    let number = waSimpleMatch[1].replace(/[\s-]/g, "");
    if (number.length === 10 && /^\d+$/.test(number)) {
      number = "91" + number;
    }
    return {
      action: `Okay, opening WhatsApp chat with ${waSimpleMatch[1]}.`,
      isBrowserAction: true,
      appType: "whatsapp",
      appParams: { phone: number }
    };
  }

  // 2. Direct Call/Dialer Match
  if (/\b(open dialer|phone kholo|dialer kholo|open phone|dialpad|phone app|call app|call log)\b/i.test(lowerCmd)) {
    return {
      action: "Okay, opening Phone Dialer.",
      isBrowserAction: true,
      appType: "dialer"
    };
  }
  const callNumMatch = lowerCmd.match(/(?:call|dial|phone|call\s+karo|call\s+lagao|phone\s+karo|phone\s+lagao)\s+(?:to\s+)?(\+?\d[\d\s-]{5,})/i) ||
                       lowerCmd.match(/(\+?\d[\d\s-]{5,})\s+(?:ko\s+)?(?:call|dial|phone)\s*(?:karo|lagao|do)?/i);
  if (callNumMatch) {
    const number = callNumMatch[1].replace(/[\s-]/g, "");
    return {
      action: `Okay, opening Phone Dialer for ${callNumMatch[1]}. (Confirmation required before call)`,
      isBrowserAction: true,
      appType: "dialer",
      appParams: { phone: number }
    };
  }

  // 3. SMS Match
  if (/\b(open sms|sms kholo|messages kholo|open messages)\b/i.test(lowerCmd)) {
    return {
      action: "Okay, opening Messages.",
      isBrowserAction: true,
      appType: "sms"
    };
  }

  // 4. YouTube
  if (/\b(open youtube|youtube open|youtube kholo|youtube chalao)\b/i.test(lowerCmd) && !lowerCmd.includes("play") && !lowerCmd.includes("search")) {
    return {
      action: "Okay, opening YouTube.",
      isBrowserAction: true,
      appType: "youtube"
    };
  }
  const ytMatch = lowerCmd.match(/^play\s+(.+?)\s+on\s+youtube$/i) ||
                  lowerCmd.match(/youtube\s+(?:pe\s+)?(?:play|chalao|search)\s+(.+)$/i) ||
                  lowerCmd.match(/(?:play|search)\s+(.+?)\s+on\s+youtube/i);
  if (ytMatch) {
    const query = ytMatch[1].trim();
    return {
      action: `Okay, opening YouTube for ${query}.`,
      isBrowserAction: true,
      appType: "youtube",
      appParams: { query }
    };
  }

  // 5. Spotify
  if (/\b(open spotify|spotify open|spotify kholo)\b/i.test(lowerCmd) && !lowerCmd.includes("play") && !lowerCmd.includes("search")) {
    return {
      action: "Okay, opening Spotify.",
      isBrowserAction: true,
      appType: "spotify"
    };
  }
  const spotifyMatch = lowerCmd.match(/^play\s+(.+?)\s+on\s+spotify$/i) ||
                       lowerCmd.match(/^search\s+(.+?)\s+on\s+spotify$/i) ||
                       lowerCmd.match(/spotify\s+(?:pe\s+)?(?:play|search)\s+(.+)$/i) ||
                       lowerCmd.match(/(?:play|search)\s+(.+?)\s+on\s+spotify/i);
  if (spotifyMatch) {
    const query = spotifyMatch[1].trim();
    return {
      action: `Okay, opening Spotify for ${query}.`,
      isBrowserAction: true,
      appType: "spotify",
      appParams: { query }
    };
  }

  // 6. Google Maps / Navigation
  if (/\b(open maps|maps open|maps kholo|google maps kholo)\b/i.test(lowerCmd)) {
    return {
      action: "Okay, opening Google Maps.",
      isBrowserAction: true,
      appType: "maps"
    };
  }
  const mapMatch = lowerCmd.match(/(?:navigate\s+to|directions\s+to|maps\s+for|location\s+of|rasta\s+dikhao\s+to|map\s+pe\s+dikhao)\s+(.+)$/i);
  if (mapMatch) {
    const query = mapMatch[1].trim();
    return {
      action: `Okay, opening Google Maps for ${query}.`,
      isBrowserAction: true,
      appType: "maps",
      appParams: { query }
    };
  }

  // 7. Calculator
  if (/\b(open calculator|calculator kholo|calculator app|calc kholo|hisab kholo)\b/i.test(lowerCmd)) {
    return {
      action: "Okay, opening Calculator.",
      isBrowserAction: true,
      appType: "calculator"
    };
  }

  // 8. Contacts
  if (/\b(open contacts|contacts kholo|contacts app|number list|phonebook)\b/i.test(lowerCmd)) {
    return {
      action: "Okay, opening Contacts.",
      isBrowserAction: true,
      appType: "contacts"
    };
  }

  // 9. Settings / Device Panel
  if (/\b(open device hub|open device control|device hub|settings kholo|device settings)\b/i.test(lowerCmd)) {
    return {
      action: "Okay, opening Settings.",
      isBrowserAction: true,
      appType: "settings"
    };
  }

  // 10. General App open check against installed list
  const generalOpenMatch = lowerCmd.match(/^(?:open\s+app|open\s+website|open)\s+(.+)$/i) ||
                           lowerCmd.match(/^(.+?)\s+(?:kholo|chalao|open\s+karo)$/i);
  if (generalOpenMatch) {
    let appName = generalOpenMatch[1].trim();
    if (appName.endsWith(" app")) {
      appName = appName.substring(0, appName.length - 4).trim();
    }

    const lowerAppName = appName.toLowerCase();
    const installedAppsMap: Record<string, DeviceAppType> = {
      whatsapp: "whatsapp",
      dialer: "dialer",
      phone: "dialer",
      call: "dialer",
      sms: "sms",
      messages: "sms",
      youtube: "youtube",
      camera: "camera",
      photo: "camera",
      maps: "maps",
      "google maps": "maps",
      spotify: "spotify",
      calculator: "calculator",
      calc: "calculator",
      contacts: "contacts",
      phonebook: "contacts",
      settings: "settings",
      "device hub": "settings",
    };

    if (installedAppsMap[lowerAppName]) {
      const matchedType = installedAppsMap[lowerAppName];
      const capitalizedName = appName.charAt(0).toUpperCase() + appName.slice(1);
      return {
        action: `Okay, opening ${capitalizedName}.`,
        isBrowserAction: true,
        appType: matchedType
      };
    } else {
      // Uninstalled app rule: "This app is not installed on your mobile device."
      const capitalizedName = appName.charAt(0).toUpperCase() + appName.slice(1);
      return {
        action: `${capitalizedName} is not installed on your mobile device.`,
        isBrowserAction: true
      };
    }
  }

  return { action: "", isBrowserAction: false };
}
