import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { ProcessingRecord } from '../types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

const MAX_RECORDS = 200;

function ensureDataDir(): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {
    /* ignore */
  }
}

function load(): ProcessingRecord[] {
  try {
    ensureDataDir();
    if (!fs.existsSync(HISTORY_FILE)) return [];
    const raw = fs.readFileSync(HISTORY_FILE, 'utf-8');
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as ProcessingRecord[]) : [];
  } catch (e) {
    console.error('[history] failed to load:', e);
    return [];
  }
}

let records: ProcessingRecord[] = load();

function persist(): void {
  try {
    ensureDataDir();
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(records, null, 2), 'utf-8');
  } catch (e) {
    console.error('[history] failed to persist:', e);
  }
}

export function add(record: ProcessingRecord): void {
  records.unshift(record);
  if (records.length > MAX_RECORDS) {
    records = records.slice(0, MAX_RECORDS);
  }
  persist();
}

export function getAll(): ProcessingRecord[] {
  return records.slice();
}

export function clear(): void {
  records = [];
  persist();
}
