import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { AppConfig } from '../types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

const DEFAULT_CONFIG: AppConfig = {
  feishu: {
    appId: '',
    appSecret: '',
    verificationToken: '',
    encryptKey: '',
  },
  piAgent: {
    endpoint: '',
    apiKey: '',
    model: 'pi-coding-agent',
  },
  simulate: false,
};

function ensureDataDir(): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {
    /* ignore */
  }
}

function mergeConfig(base: AppConfig, partial: Partial<AppConfig>): AppConfig {
  return {
    feishu: { ...base.feishu, ...(partial.feishu || {}) },
    piAgent: { ...base.piAgent, ...(partial.piAgent || {}) },
    simulate:
      typeof partial.simulate === 'boolean' ? partial.simulate : base.simulate,
  };
}

function loadConfig(): AppConfig {
  try {
    ensureDataDir();
    if (!fs.existsSync(CONFIG_FILE)) return structuredClone(DEFAULT_CONFIG);
    const raw = fs.readFileSync(CONFIG_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AppConfig>;
    return mergeConfig(structuredClone(DEFAULT_CONFIG), parsed);
  } catch (e) {
    console.error('[config] failed to load config:', e);
    return structuredClone(DEFAULT_CONFIG);
  }
}

let current: AppConfig = loadConfig();

function persist(): void {
  try {
    ensureDataDir();
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(current, null, 2), 'utf-8');
  } catch (e) {
    console.error('[config] failed to persist config:', e);
  }
}

export function get(): AppConfig {
  return structuredClone(current);
}

export function update(partial: Partial<AppConfig>): AppConfig {
  current = mergeConfig(current, partial);
  persist();
  return get();
}
