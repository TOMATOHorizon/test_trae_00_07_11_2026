import { useEffect, useRef } from 'react';
import type { FeishuMessage } from '@/lib/types';
import { cn } from '@/lib/utils';
import { formatRelative, truncate } from '@/lib/api';

interface Props {
  messages: FeishuMessage[];
  window: { startSeq: number; endSeq: number } | null;
  selectedSeq: number | null;
  onSelect: (seq: number) => void;
}

export default function SignalColumn({
  messages,
  window,
  selectedSeq,
  onSelect,
}: Props) {
  const selectedRef = useRef<HTMLDivElement | null>(null);

  // 选中项滚到可见区
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedSeq]);

  return (
    <div className="panel rounded-sm flex flex-col h-full overflow-hidden">
      <div className="px-3 py-2 border-b border-ink-700/40 flex items-center justify-between">
        <h2 className="font-sans text-xs font-semibold tracking-wider text-ink-200">
          信号存储列
        </h2>
        <span className="font-mono text-[10px] text-ink-400 tracking-widest">
          STORAGE COLUMN · {messages.length}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="p-4 text-xs text-ink-400 font-mono">无信号</div>
        ) : (
          messages.map((m) => {
            const inWindow =
              window !== null &&
              m.seq >= window.startSeq &&
              m.seq <= window.endSeq;
            const selected = selectedSeq === m.seq;
            return (
              <div
                key={m.id}
                ref={selected ? selectedRef : null}
                onClick={() => onSelect(m.seq)}
                className={cn(
                  'px-3 py-2 border-b border-ink-800/40 cursor-pointer transition-colors',
                  'hover:bg-ink-800/40',
                  inWindow && 'bg-phosphor-500/10 border-l-2 border-l-phosphor-500',
                  selected && 'bg-phosphor-500/15',
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'font-mono text-xs',
                      inWindow ? 'text-phosphor-400' : 'text-ink-400',
                    )}
                  >
                    #{String(m.seq).padStart(3, '0')}
                  </span>
                  <span className="font-sans text-xs font-medium text-ink-100 truncate flex-1">
                    {m.senderName}
                  </span>
                  <span className="font-mono text-[10px] text-ink-400">
                    {formatRelative(m.receivedAt)}
                  </span>
                </div>
                <div className="font-sans text-xs text-ink-400 mt-0.5 truncate">
                  {truncate(m.content.replace(/\s+/g, ' '), 24)}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
