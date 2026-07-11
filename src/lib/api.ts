import type {
  AppConfig,
  FeishuMessage,
  PiAgentChunk,
  ProcessingRecord,
  Stats,
} from './types';

/** 后端统一响应格式 */
interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

async function request<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  let body: ApiResponse<T> | null = null;
  try {
    body = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`HTTP ${res.status}: 响应解析失败`);
  }
  if (!body.ok || body.data === undefined) {
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return body.data;
}

export function getMessages(
  start?: number,
  end?: number,
  limit?: number,
): Promise<FeishuMessage[]> {
  const params = new URLSearchParams();
  if (start !== undefined) params.set('start', String(start));
  if (end !== undefined) params.set('end', String(end));
  if (limit !== undefined) params.set('limit', String(limit));
  const qs = params.toString();
  return request<FeishuMessage[]>(`/api/messages${qs ? `?${qs}` : ''}`);
}

export function getMessage(seq: number): Promise<FeishuMessage> {
  return request<FeishuMessage>(`/api/messages/${seq}`);
}

export function getStats(start?: number, end?: number): Promise<Stats> {
  const params = new URLSearchParams();
  if (start !== undefined) params.set('start', String(start));
  if (end !== undefined) params.set('end', String(end));
  const qs = params.toString();
  return request<Stats>(`/api/stats${qs ? `?${qs}` : ''}`);
}

export function getConfig(): Promise<AppConfig> {
  return request<AppConfig>('/api/config');
}

export function updateConfig(partial: Partial<AppConfig>): Promise<AppConfig> {
  return request<AppConfig>('/api/config', {
    method: 'PUT',
    body: JSON.stringify(partial),
  });
}

export function getHistory(): Promise<ProcessingRecord[]> {
  return request<ProcessingRecord[]>('/api/pi-agent/history');
}

export function toggleSimulate(): Promise<{
  simulate: boolean;
  running: boolean;
}> {
  return request('/api/simulate/toggle', { method: 'PUT' });
}

export function injectOne(): Promise<FeishuMessage> {
  return request<FeishuMessage>('/api/simulate/inject', { method: 'POST' });
}

/**
 * POST /api/pi-agent/process，SSE 流式响应。
 * 解析每行 `data: {type, content?, error?}\n\n`。
 */
export async function streamPiAgent(
  window: { startSeq: number; endSeq: number },
  instruction: string,
  onDelta: (chunk: string) => void,
  onDone: () => void,
  onError: (err: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch('/api/pi-agent/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ window, instruction }),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
    onError((e as Error).message || 'network error');
    return;
  }

  if (!res.ok || !res.body) {
    let msg = `HTTP ${res.status}`;
    try {
      const j = (await res.json()) as ApiResponse<unknown>;
      if (j.error) msg = j.error;
    } catch {
      /* ignore */
    }
    onError(msg);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let idx: number;
      while ((idx = buffer.indexOf('\n\n')) !== -1) {
        const raw = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        const line = raw.split('\n').find((l) => l.startsWith('data:'));
        if (!line) continue;
        const json = line.slice(5).trim();
        if (!json) continue;
        let chunk: PiAgentChunk;
        try {
          chunk = JSON.parse(json) as PiAgentChunk;
        } catch {
          continue;
        }
        if (chunk.type === 'delta') {
          if (chunk.content) onDelta(chunk.content);
        } else if (chunk.type === 'done') {
          onDone();
          return;
        } else if (chunk.type === 'error') {
          onError(chunk.error || 'unknown error');
          return;
        }
      }
    }
    // 流提前结束未收到 done
    onDone();
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
    onError((e as Error).message || 'stream error');
  }
}

/** ============ 工具函数 ============ */

export function formatTime(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatDateTime(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${mo}-${da} ${hh}:${mm}`;
}

/** 相对时间，如 "3s 前" / "2m 前" / "1h 前" */
export function formatRelative(ts: number, now: number = Date.now()): string {
  const diff = Math.max(0, now - ts);
  const s = Math.floor(diff / 1000);
  if (s < 5) return '刚刚';
  if (s < 60) return `${s}s 前`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m 前`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h 前`;
  const d = Math.floor(h / 24);
  return `${d}d 前`;
}

export function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n) + '…';
}
