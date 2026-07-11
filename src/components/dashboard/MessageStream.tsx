import { forwardRef, useEffect, useRef } from 'react';
import type { FeishuMessage } from '@/lib/types';
import { cn } from '@/lib/utils';
import { formatTime } from '@/lib/api';
import MessageCard from './MessageCard';

interface Props {
  messages: FeishuMessage[];
  window: { startSeq: number; endSeq: number } | null;
  selectedSeq: number | null;
  onSelect: (seq: number) => void;
}

const MessageStream = forwardRef<HTMLDivElement, Props>(function MessageStream(
  { messages, window, selectedSeq, onSelect },
  scrollRef,
) {
  const lastMsgTime =
    messages.length > 0 ? messages[messages.length - 1].receivedAt : null;
  const stickToBottomRef = useRef(true);

  // 自动滚到底部（如果用户未手动滚动）
  useEffect(() => {
    if (!stickToBottomRef.current) return;
    const el = scrollRef as React.RefObject<HTMLDivElement>;
    if (el?.current) {
      el.current.scrollTop = el.current.scrollHeight;
    }
  }, [messages, scrollRef]);

  const handleScroll = (): void => {
    const el = (scrollRef as React.RefObject<HTMLDivElement>).current;
    if (!el) return;
    const nearBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    stickToBottomRef.current = nearBottom;
  };

  // 滚动到选中项
  useEffect(() => {
    if (selectedSeq == null) return;
    const container = (scrollRef as React.RefObject<HTMLDivElement>).current;
    if (!container) return;
    const sel = container.querySelector(
      `[data-seq="${selectedSeq}"]`,
    ) as HTMLElement | null;
    sel?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [selectedSeq, scrollRef]);

  return (
    <div className="panel rounded-sm flex flex-col h-full overflow-hidden">
      {/* 扫描状态条 */}
      <div className="px-3 py-2 border-b border-ink-700/40 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-phosphor-500 animate-pulse-dot" />
        <span className="font-mono text-[10px] tracking-widest text-phosphor-400">
          接收中 · RECEIVING
        </span>
        <span className="ml-auto font-mono text-[10px] text-ink-400">
          {lastMsgTime != null ? `LATEST ${formatTime(lastMsgTime)}` : 'NO SIGNAL'}
        </span>
      </div>

      {/* 消息列表 */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-2 space-y-2 scanline"
      >
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <div className="font-mono text-xs text-ink-400 tracking-widest mb-2">
                WAITING FOR SIGNAL...
              </div>
              <div className="font-sans text-xs text-ink-500">
                等待飞书消息注入
              </div>
            </div>
          </div>
        ) : (
          messages.map((m) => {
            const inWindow =
              window !== null &&
              m.seq >= window.startSeq &&
              m.seq <= window.endSeq;
            const isWindowStart = window !== null && m.seq === window.startSeq;
            const isWindowEnd = window !== null && m.seq === window.endSeq;
            return (
              <div key={m.id} data-seq={m.seq} className="animate-fade-in-down">
                {isWindowStart && <WindowBoundary kind="start" seq={m.seq} />}
                <MessageCard
                  message={m}
                  inWindow={inWindow}
                  selected={selectedSeq === m.seq}
                  onSelect={onSelect}
                />
                {isWindowEnd && <WindowBoundary kind="end" seq={m.seq} />}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
});

function WindowBoundary({
  kind,
  seq,
}: {
  kind: 'start' | 'end';
  seq: number;
}): JSX.Element {
  const isStart = kind === 'start';
  return (
    <div
      className={cn(
        'my-2 flex items-center gap-2',
        isStart ? 'justify-start' : 'justify-end',
      )}
    >
      <div
        className={cn(
          'h-px flex-1 max-w-[40%]',
          isStart
            ? 'bg-gradient-to-r from-phosphor-500 to-transparent'
            : 'bg-gradient-to-l from-phosphor-500 to-transparent',
        )}
      />
      <span className="font-mono text-[10px] tracking-widest text-phosphor-400 border border-phosphor-500/40 px-1.5 py-0.5 rounded-sm bg-phosphor-500/5">
        {isStart ? 'WINDOW START' : 'WINDOW END'} · SEQ {String(seq).padStart(3, '0')}
      </span>
      <div
        className={cn(
          'h-px flex-1 max-w-[40%]',
          isStart
            ? 'bg-gradient-to-r from-transparent to-phosphor-500/30'
            : 'bg-gradient-to-l from-transparent to-phosphor-500/30',
        )}
      />
    </div>
  );
}

export default MessageStream;
