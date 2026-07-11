import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatDateTime, formatTime, truncate } from '@/lib/api';

export default function MetaPanel() {
  const messages = useStore((s) => s.messages);
  const window = useStore((s) => s.window);
  const selectedSeq = useStore((s) => s.selectedSeq);
  const navigate = useNavigate();

  const windowMessages = useMemo(() => {
    if (!window) return [];
    return messages.filter(
      (m) => m.seq >= window.startSeq && m.seq <= window.endSeq,
    );
  }, [messages, window]);

  const windowChars = windowMessages.reduce(
    (sum, m) => sum + m.content.length,
    0,
  );

  const timeSpan =
    windowMessages.length >= 2
      ? windowMessages[windowMessages.length - 1].receivedAt -
        windowMessages[0].receivedAt
      : 0;

  // 发送者聚合
  const senders = useMemo(() => {
    const map = new Map<
      string,
      { name: string; count: number; firstAt: number; lastAt: number }
    >();
    for (const m of windowMessages) {
      const cur = map.get(m.senderId);
      if (cur) {
        cur.count++;
        cur.firstAt = Math.min(cur.firstAt, m.receivedAt);
        cur.lastAt = Math.max(cur.lastAt, m.receivedAt);
      } else {
        map.set(m.senderId, {
          name: m.senderName,
          count: 1,
          firstAt: m.receivedAt,
          lastAt: m.receivedAt,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [windowMessages]);

  const selected = selectedSeq
    ? messages.find((m) => m.seq === selectedSeq) ?? null
    : null;

  return (
    <div className="flex flex-col gap-3 h-full overflow-y-auto pr-1">
      {/* 区块1：窗口统计 */}
      <section className="panel rounded-sm p-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-sans text-xs font-semibold tracking-wider text-ink-200">
            窗口统计
          </h3>
          <span className="font-mono text-[10px] text-ink-400 tracking-widest">
            STATS
          </span>
        </div>
        <dl className="grid grid-cols-3 gap-2 font-mono text-xs">
          <Stat label="消息" value={windowMessages.length} />
          <Stat label="字符" value={windowChars.toLocaleString()} />
          <Stat
            label="时间跨度"
            value={
              windowMessages.length >= 2 ? formatDuration(timeSpan) : '—'
            }
          />
        </dl>
      </section>

      {/* 区块2：发送者 */}
      <section className="panel rounded-sm p-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-sans text-xs font-semibold tracking-wider text-ink-200">
            窗口内发送者
          </h3>
          <span className="font-mono text-[10px] text-ink-400 tracking-widest">
            SENDERS · {senders.length}
          </span>
        </div>
        {senders.length === 0 ? (
          <div className="font-mono text-xs text-ink-500 py-2">无</div>
        ) : (
          <ul className="space-y-1.5">
            {senders.map((s) => (
              <li
                key={s.name}
                className="flex items-center gap-2 text-xs"
              >
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-phosphor-500/15 border border-phosphor-500/40 text-phosphor-400 font-mono text-[10px] flex items-center justify-center uppercase">
                  {s.name.slice(0, 1)}
                </span>
                <span className="font-sans text-ink-100 truncate flex-1">
                  {s.name}
                </span>
                <span className="font-mono text-phosphor-400">{s.count}</span>
                <span
                  className="font-mono text-[10px] text-ink-400"
                  title={`${formatTime(s.firstAt)} → ${formatTime(s.lastAt)}`}
                >
                  {formatTime(s.firstAt)}→{formatTime(s.lastAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 区块3：选中消息详情 */}
      <section className="panel rounded-sm p-3 flex-1 min-h-[140px]">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-sans text-xs font-semibold tracking-wider text-ink-200">
            选中消息详情
          </h3>
          {selected && (
            <span className="font-mono text-[10px] text-phosphor-400 tracking-widest">
              SEQ {String(selected.seq).padStart(3, '0')}
            </span>
          )}
        </div>
        {!selected ? (
          <div className="font-mono text-xs text-ink-500 py-4 text-center">
            点击任一消息查看详情
          </div>
        ) : (
          <div className="space-y-2 text-xs">
            <div className="font-sans text-ink-200 break-words whitespace-pre-wrap max-h-48 overflow-y-auto">
              {selected.content}
            </div>
            <div className="divider" />
            <dl className="space-y-1 font-mono text-[11px]">
              <Field k="msgId" v={selected.msgId} />
              <Field k="chatId" v={selected.chatId} />
              <Field k="chat" v={truncate(selected.chatName, 24)} />
              <Field
                k="time"
                v={formatDateTime(selected.receivedAt)}
              />
              <Field k="type" v={selected.messageType} />
            </dl>
          </div>
        )}
      </section>

      <button
        onClick={() => navigate('/pi-agent')}
        disabled={windowMessages.length === 0}
        className="btn-primary w-full"
      >
        转发至 Pi Agent <ArrowRight size={14} />
      </button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="panel-inset rounded-sm p-2">
      <dt className="font-mono text-[10px] text-ink-400 tracking-wider mb-1">
        {label}
      </dt>
      <dd className="font-mono text-sm text-phosphor-400">{value}</dd>
    </div>
  );
}

function Field({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-2">
      <span className="text-ink-400 w-14 flex-shrink-0">{k}</span>
      <span className="text-ink-200 break-all">{v}</span>
    </div>
  );
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m${s % 60}s`;
  const h = Math.floor(m / 60);
  return `${h}h${m % 60}m`;
}
