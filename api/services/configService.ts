interface AppConfig {
  apiKey: string | null;
  baseUrl: string;
  hotkey: string;
}

const config: AppConfig = {
  apiKey: null,
  baseUrl: 'https://api.xiaomimimo.com/v1',
  hotkey: 'Ctrl+Shift+A',
};

export const configService = {
  getConfig(): Omit<AppConfig, 'apiKey'> & { hasApiKey: boolean } {
    return {
      hasApiKey: !!config.apiKey,
      baseUrl: config.baseUrl,
      hotkey: config.hotkey,
    };
  },

  setApiKey(apiKey: string): void {
    config.apiKey = apiKey;
  },

  getApiKey(): string | null {
    return config.apiKey;
  },

  setBaseUrl(baseUrl: string): void {
    config.baseUrl = baseUrl;
  },

  setHotkey(hotkey: string): void {
    config.hotkey = hotkey;
  },

  clearApiKey(): void {
    config.apiKey = null;
  },
};
