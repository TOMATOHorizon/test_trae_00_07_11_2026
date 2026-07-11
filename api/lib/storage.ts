import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import type { FeishuMessage, IngestibleMessage } from '../types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const MESSAGES_FILE = path.join(DATA_DIR, 'messages.json');

const messages = new Map<number, FeishuMessage>();
let seqCounter = 0;
let saveTimer: NodeJS.Timeout | null = null;

function ensureDataDir(): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {
    /* ignore */
  }
}

function load(): void {
  try {
    ensureDataDir();
    if (!fs.existsSync(MESSAGES_FILE)) return;
    const raw = fs.readFileSync(MESSAGES_FILE, 'utf-8');
    const arr = JSON.parse(raw) as FeishuMessage[];
    if (Array.isArray(arr)) {
      for (const m of arr) {
        messages.set(m.seq, m);
        if (m.seq > seqCounter) seqCounter = m.seq;
      }
    }
    console.log(`[storage] loaded ${messages.size} messages, seqCounter=${seqCounter}`);
  } catch (e) {
    console.error('[storage] failed to load messages:', e);
  }
}

function scheduleSave(): void {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    persist();
  }, 300);
}

function persist(): void {
  try {
    ensureDataDir();
    const arr = Array.from(messages.values());
    fs.writeFileSync(MESSAGES_FILE, JSON.stringify(arr, null, 2), 'utf-8');
  } catch (e) {
    console.error('[storage] failed to persist messages:', e);
  }
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function add(message: IngestibleMessage): FeishuMessage {
  seqCounter += 1;
  const full: FeishuMessage = {
    ...message,
    id: generateId(),
    seq: seqCounter,
    receivedAt: Date.now(),
  };
  messages.set(full.seq, full);
  scheduleSave();
  return full;
}

export function getBySeq(seq: number): FeishuMessage | undefined {
  return messages.get(seq);
}

export function getRange(start: number, end: number): FeishuMessage[] {
  const result: FeishuMessage[] = [];
  for (const m of messages.values()) {
    if (m.seq >= start && m.seq <= end) result.push(m);
  }
  return result.sort((a, b) => a.seq - b.seq);
}

export function getAll(limit?: number): FeishuMessage[] {
  const arr = Array.from(messages.values()).sort((a, b) => a.seq - b.seq);
  if (limit && limit > 0) {
    return arr.slice(-limit);
  }
  return arr;
}

export function getCount(): number {
  return messages.size;
}

export function getSendersInWindow(start: number, end: number) {
  const map = new Map<
    string,
    { name: string; count: number; firstAt: number; lastAt: number }
  >();
  const range = getRange(start, end);
  for (const m of range) {
    const existing = map.get(m.senderId);
    if (existing) {
      existing.count += 1;
      if (m.receivedAt < existing.firstAt) existing.firstAt = m.receivedAt;
      if (m.receivedAt > existing.lastAt) existing.lastAt = m.receivedAt;
    } else {
      map.set(m.senderId, {
        name: m.senderName,
        count: 1,
        firstAt: m.receivedAt,
        lastAt: m.receivedAt,
      });
    }
  }
  return Array.from(map.values());
}

// initialize on module load
load();
