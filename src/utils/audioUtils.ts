let globalAudioCtx: AudioContext | null = null;
let activeSource: AudioBufferSourceNode | null = null;

export function stopPCM(): void {
  if (activeSource) {
    try {
      activeSource.onended = null;
      activeSource.stop();
      activeSource.disconnect();
    } catch {
      // source already ended
    }
    activeSource = null;
  }
}

export async function playPCM(
  base64Data: string,
  onStart?: (durationSeconds: number) => void
): Promise<void> {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) {
      console.warn("AudioContext not supported");
      return;
    }

    stopPCM();
    
    if (!globalAudioCtx) {
      globalAudioCtx = new AudioContextClass();
    }
    
    const audioCtx = globalAudioCtx;
    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
    }
    
    // Clean base64 string
    const cleanedBase64 = base64Data.replace(/[^A-Za-z0-9+/=]/g, "");
    const binaryString = atob(cleanedBase64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    const sampleCount = Math.floor(len / 2);
    if (sampleCount <= 0) return;

    const dataView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const buffer = new Int16Array(sampleCount);
    for (let i = 0; i < sampleCount; i++) {
      buffer[i] = dataView.getInt16(i * 2, true);
    }

    const audioBuffer = audioCtx.createBuffer(1, buffer.length, 24000);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < buffer.length; i++) {
      channelData[i] = buffer[i] / 32768.0;
    }
    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioCtx.destination);
    activeSource = source;
    source.start();
    onStart?.(audioBuffer.duration);
    
    return new Promise<void>(resolve => {
      source.onended = () => {
        if (activeSource === source) {
          activeSource = null;
        }
        resolve();
      };
    });
  } catch (error) {
    console.error("Error playing audio:", error);
  }
}
