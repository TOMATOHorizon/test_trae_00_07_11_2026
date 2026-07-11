import { create } from 'zustand';
import type { AppConfig, FeishuMessage, MessageWindow, Stats } from '@/lib/types';

interface StoreState {
  messages: FeishuMessage[];
  config: AppConfig | null;
  stats: Stats | null;
  window: MessageWindow | null;
  selectedSeq: number | null;
  wsConnected: boolean;
  // actions
  setMessages: (m: FeishuMessage[]) => void;
  addMessage: (m: FeishuMessage) => void;
  setConfig: (c: AppConfig | null) => void;
  setStats: (s: Stats | null) => void;
  setWindow: (start: number, end: number) => void;
  resetWindow: () => void;
  setSelectedSeq: (seq: number | null) => void;
  setWsConnected: (b: boolean) => void;
}

/** 默认窗口大小：最后 N 条 */
export const DEFAULT_WINDOW_SIZE = 10;

/**
 * 根据当前消息列表计算默认窗口（最后 N 条）。
 * 返回 null 表示消息不足。
 */
export function defaultWindow(
  messages: FeishuMessage[],
  size: number = DEFAULT_WINDOW_SIZE,
): MessageWindow | null {
  if (messages.length === 0) return null;
  if (messages.length === 1) {
    return { startSeq: messages[0].seq, endSeq: messages[0].seq };
  }
  const last = messages[messages.length - 1].seq;
  const startIdx = Math.max(0, messages.length - size);
  const start = messages[startIdx].seq;
  return { startSeq: start, endSeq: last };
}

/** 钳制窗口到 [minSeq, maxSeq] 范围 */
export function clampWindow(
  win: MessageWindow,
  minSeq: number,
  maxSeq: number,
): MessageWindow {
  let start = Math.max(minSeq, Math.min(win.startSeq, maxSeq));
  let end = Math.max(minSeq, Math.min(win.endSeq, maxSeq));
  if (start > end) [start, end] = [end, start];
  return { startSeq: start, endSeq: end };
}

export const useStore = create<StoreState>((set, get) => ({
  messages: [],
  config: null,
  stats: null,
  window: null,
  selectedSeq: null,
  wsConnected: false,
  setMessages: (m) => {
    set({ messages: m });
    // 自动设置默认窗口（若未设置或越界）
    const cur = get().window;
    if (m.length === 0) {
      if (cur !== null) set({ window: null });
      return;
    }
    const minSeq = m[0].seq;
    const maxSeq = m[m.length - 1].seq;
    if (!cur) {
      set({ window: defaultWindow(m) });
    } else {
      // 钳制现有窗口
      const clamped = clampWindow(cur, minSeq, maxSeq);
      if (clamped.startSeq !== cur.startSeq || clamped.endSeq !== cur.endSeq) {
        set({ window: clamped });
      }
    }
  },
  addMessage: (m) => {
    const cur = get().messages;
    // 去重：相同 seq 不重复追加
    if (cur.length > 0 && cur[cur.length - 1].seq >= m.seq) {
      const exists = cur.some((x) => x.seq === m.seq);
      if (exists) return;
      // seq 较小但不存在，插入并排序
      const next = [...cur, m].sort((a, b) => a.seq - b.seq);
      set({ messages: next });
      return;
    }
    set({ messages: [...cur, m] });
    // 若 window 未设置，建立默认窗口
    const w = get().window;
    if (!w) {
      set({ window: defaultWindow(get().messages) });
    }
  },
  setConfig: (c) => set({ config: c }),
  setStats: (s) => set({ stats: s }),
  setWindow: (start, end) => {
    const m = get().messages;
    if (m.length === 0) {
      set({ window: { startSeq: start, endSeq: end } });
      return;
    }
    const minSeq = m[0].seq;
    const maxSeq = m[m.length - 1].seq;
    set({ window: clampWindow({ startSeq: start, endSeq: end }, minSeq, maxSeq) });
  },
  resetWindow: () => {
    const m = get().messages;
    set({ window: defaultWindow(m) });
  },
  setSelectedSeq: (seq) => set({ selectedSeq: seq }),
  setWsConnected: (b) => set({ wsConnected: b }),
}));
