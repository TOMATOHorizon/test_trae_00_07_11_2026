import { useCallback, useMemo } from 'react';
import { useStore } from '@/store/useStore';

interface Props {
  minSeq: number;
  maxSeq: number;
}

export default function WindowSelector({ minSeq, maxSeq }: Props) {
  const win = useStore((s) => s.window);
  const setWindow = useStore((s) => s.setWindow);
  const messages = useStore((s) => s.messages);

  const start = win?.startSeq ?? minSeq;
  const end = win?.endSeq ?? maxSeq;
  const range = Math.max(1, maxSeq - minSeq);

  const windowMessages = useMemo(() => {
    if (!win) return [];
    return messages.filter((m) => m.seq >= start && m.seq <= end);
  }, [messages, win, start, end]);

  const windowChars = windowMessages.reduce(
    (sum, m) => sum + m.content.length,
    0,
  );

  const onStartChange = useCallback(
    (v: number) => {
      setWindow(Math.min(v, end), Math.max(v, end));
    },
    [end, setWindow],
  );

  const onEndChange = useCallback(
    (v: number) => {
      setWindow(Math.min(v, start), Math.max(v, start));
    },
    [start, setWindow],
  );

  const selectLastN = (n: number): void => {
    if (messages.length === 0) return;
    const last = messages[messages.length - 1].seq;
    const startIdx = Math.max(0, messages.length - n);
    setWindow(messages[startIdx].seq, last);
  };

  const selectAll = (): void => {
    if (messages.length === 0) return;
    setWindow(minSeq, maxSeq);
  };

  const clearWindow = (): void => {
    if (messages.length === 0) return;
    setWindow(maxSeq, maxSeq);
  };

  const startPct = ((start - minSeq) / range) * 100;
  const endPct = ((end - minSeq) / range) * 100;

  if (messages.length < 2) {
    return (
      <div className="panel rounded-sm px-4 py-3 flex items-center justify-center">
        <span className="font-mono text-xs text-ink-400 tracking-wider">
          等待更多信号... 至少需要 2 条消息以圈选窗口
        </span>
      </div>
    );
  }

  return (
    <div className="panel rounded-sm px-4 py-3 space-y-2">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="font-sans text-xs font-semibold tracking-wider text-ink-200">
            信息窗口圈选器
          </span>
          <span className="font-mono text-[10px] text-ink-400 tracking-widest">
            WINDOW SELECTOR
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => selectLastN(10)} className="btn-ghost px-2 py-1 text-[11px]">
            最近 10 条
          </button>
          <button onClick={() => selectLastN(30)} className="btn-ghost px-2 py-1 text-[11px]">
            最近 30 条
          </button>
          <button onClick={selectAll} className="btn-ghost px-2 py-1 text-[11px]">
            全选
          </button>
          <button onClick={clearWindow} className="btn-ghost px-2 py-1 text-[11px]">
            清空窗口
          </button>
        </div>
      </div>

      <div className="relative h-8 select-none">
        <div className="absolute inset-x-0 top-3 h-1 bg-ink-700/60 rounded-full" />
        <div
          className="absolute top-3 h-1 rounded-full bg-gradient-to-r from-phosphor-500/40 via-phosphor-500 to-phosphor-500/40 animate-scan pointer-events-none"
          style={{
            left: `${startPct}%`,
            width: `${Math.max(0, endPct - startPct)}%`,
          }}
        />
        <input
          type="range"
          min={minSeq}
          max={maxSeq}
          value={start}
          onChange={(e) => onStartChange(Number(e.target.value))}
          className="window-range"
          aria-label="start"
        />
        <input
          type="range"
          min={minSeq}
          max={maxSeq}
          value={end}
          onChange={(e) => onEndChange(Number(e.target.value))}
          className="window-range"
          aria-label="end"
        />
      </div>

      <div className="flex items-center gap-4 font-mono text-xs flex-wrap">
        <span className="text-ink-300">
          SEQ{' '}
          <span className="text-phosphor-400">{String(start).padStart(3, '0')}</span>
          {' — '}
          <span className="text-phosphor-400">{String(end).padStart(3, '0')}</span>
        </span>
        <span className="text-ink-400">·</span>
        <span className="text-ink-300">
          消息 <span className="text-phosphor-400">{windowMessages.length}</span>
        </span>
        <span className="text-ink-400">·</span>
        <span className="text-ink-300">
          字符 <span className="text-phosphor-400">{windowChars.toLocaleString()}</span>
        </span>
        <span className="ml-auto text-ink-500 text-[10px]">
          总范围 {minSeq}–{maxSeq}
        </span>
      </div>
    </div>
  );
}
