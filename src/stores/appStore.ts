import { create } from 'zustand';

interface AppState {
  hasApiKey: boolean;
  showApiKeyModal: boolean;
  showAssistant: boolean;
  showSettings: boolean;
  hotkey: string;
  baseUrl: string;

  setHasApiKey: (v: boolean) => void;
  setShowApiKeyModal: (v: boolean) => void;
  setShowAssistant: (v: boolean) => void;
  setShowSettings: (v: boolean) => void;
  setHotkey: (v: string) => void;
  setBaseUrl: (v: string) => void;
  toggleAssistant: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  hasApiKey: false,
  showApiKeyModal: true,
  showAssistant: false,
  showSettings: false,
  hotkey: 'Ctrl+Shift+A',
  baseUrl: 'https://api.xiaomimimo.com/v1',

  setHasApiKey: (v) => set({ hasApiKey: v }),
  setShowApiKeyModal: (v) => set({ showApiKeyModal: v }),
  setShowAssistant: (v) => set({ showAssistant: v }),
  setShowSettings: (v) => set({ showSettings: v }),
  setHotkey: (v) => set({ hotkey: v }),
  setBaseUrl: (v) => set({ baseUrl: v }),
  toggleAssistant: () => set({ showAssistant: !get().showAssistant }),
}));
