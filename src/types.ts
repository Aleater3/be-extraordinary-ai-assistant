export enum FeatureType {
  CHAT = 'CHAT',
  VIDEO_ANALYSIS = 'VIDEO_ANALYSIS',
  AUDIO_TRANSCRIPTION = 'AUDIO_TRANSCRIPTION',
  TTS = 'TTS',
  VEO = 'VEO',
  LIVE = 'LIVE',
  SEARCH = 'SEARCH',
}

export interface Feature {
  id: FeatureType;
  title: string;
  description: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  parts: { text: string }[];
}

// Keep window.aistudio declaration in a global scope if needed
declare global {
  // Fix: Define AIStudio interface to resolve declaration conflict.
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
  interface Window {
    // Fix: Made 'aistudio' optional to resolve the declaration conflict, as it is not always present on the window object.
    aistudio?: AIStudio;
    webkitAudioContext: typeof AudioContext
  }
}